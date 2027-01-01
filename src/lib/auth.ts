import { create } from 'zustand';
import type { User, UserRole } from '../types';
import { useDB } from './store';
import { isValidEmail } from './utils';

/**
 * Lightweight client-side accounts for the Karira demo.
 *
 * Passwords are salted hashes ("scheme:salt:hex") — SHA-256 via WebCrypto when
 * the page runs in a secure context (https / localhost), with an FNV-1a
 * fallback so sign-in still works on plain http. The session is the signed-in
 * user id kept in its own localStorage key (not part of the synced workspace).
 */

const SESSION_KEY = 'karira-session-v1';

export const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Member',
  hrd: 'HRD',
  admin: 'Admin',
};

/* ----------------------------- Hashing ----------------------------- */

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** 32-bit FNV-1a, doubled with a second seed — used when WebCrypto is unavailable. */
function fnv1a(material: string, seed: number): string {
  let hash = seed >>> 0;
  for (let i = 0; i < material.length; i += 1) {
    hash ^= material.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function fallbackHash(material: string): string {
  return fnv1a(material, 0x811c9dc5) + fnv1a(material, 0x9e3779b9);
}

function randomSalt(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function supportsWebCrypto(): boolean {
  return typeof crypto !== 'undefined' && typeof crypto.subtle?.digest === 'function';
}

/** Hash a password with a fresh salt → "sha256:<salt>:<hex>" (or "fnv:…"). */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const material = `${salt}:${password}`;
  if (supportsWebCrypto()) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(material));
    return `sha256:${salt}:${toHex(digest)}`;
  }
  return `fnv:${salt}:${fallbackHash(material)}`;
}

/** Verify a password against a stored "scheme:salt:hex" value. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length < 3) return false;
  const [scheme, salt, ...rest] = parts;
  const expected = rest.join(':');
  if (!scheme || !salt || !expected) return false;

  if (scheme === 'sha256') {
    if (!supportsWebCrypto()) return false;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`));
    return toHex(digest) === expected;
  }
  if (scheme === 'fnv') {
    return fallbackHash(`${salt}:${password}`) === expected;
  }
  return false;
}

export async function hashNewPassword(password: string): Promise<string> {
  return hashPassword(password, randomSalt());
}

/* ----------------------------- Session ----------------------------- */

function readSession(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function writeSession(userId: string | null): void {
  try {
    if (userId) window.localStorage.setItem(SESSION_KEY, userId);
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable — session just won't persist */
  }
}

export interface AuthResult {
  /** null = success, otherwise a user-facing error message. */
  error: string | null;
  /** The signed-in/created account on success. */
  user?: User;
}

interface AuthState {
  currentUserId: string | null;
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(input: { name: string; email: string; password: string }): Promise<AuthResult>;
  signOut(): void;
}

export const useAuth = create<AuthState>()((set) => ({
  currentUserId: readSession(),

  async signIn(email, password) {
    const emailValue = email.trim().toLowerCase();
    if (!emailValue) return { error: 'Enter your email address.' };
    if (!password) return { error: 'Enter your password.' };

    const user = useDB.getState().users.find((u) => u.email.trim().toLowerCase() === emailValue);
    if (!user) return { error: 'No account found with that email address.' };
    if (!(await verifyPassword(password, user.passwordHash))) {
      return { error: 'That password is incorrect. Try again.' };
    }

    writeSession(user.id);
    set({ currentUserId: user.id });
    return { error: null, user };
  },

  async signUp({ name, email, password }) {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 2) return { error: 'Enter your full name.' };
    if (!isValidEmail(trimmedEmail)) return { error: 'Enter a valid email address.' };
    if (password.length < 6) return { error: 'Use at least 6 characters for your password.' };

    const exists = useDB.getState().users.some((u) => u.email.trim().toLowerCase() === trimmedEmail);
    if (exists) return { error: 'An account with that email already exists — try signing in.' };

    const passwordHash = await hashNewPassword(password);
    const result = useDB.getState().registerUser({ name: trimmedName, email: trimmedEmail, passwordHash });
    if (!result.ok || !result.user) return { error: result.error ?? 'Could not create the account.' };

    writeSession(result.user.id);
    set({ currentUserId: result.user.id });
    return { error: null, user: result.user };
  },

  signOut() {
    writeSession(null);
    set({ currentUserId: null });
  },
}));

/** The signed-in user, or null when the session is missing/invalid. */
export function useCurrentUser(): User | null {
  const id = useAuth((s) => s.currentUserId);
  return useDB((s) => (id ? (s.users.find((u) => u.id === id) ?? null) : null));
}

export function isStaff(user: User | null | undefined): boolean {
  return user?.role === 'admin' || user?.role === 'hrd';
}

export function isAdmin(user: User | null | undefined): boolean {
  return user?.role === 'admin';
}

/** Non-interactive sign-in helper (used by tests and seeded sessions). */
export function signInWith(userId: string): void {
  writeSession(userId);
  useAuth.setState({ currentUserId: userId });
}
