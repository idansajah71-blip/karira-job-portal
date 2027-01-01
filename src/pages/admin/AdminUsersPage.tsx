import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { KeyRound, Search, ShieldCheck, Trash2, Users2 } from 'lucide-react';
import { useDB } from '../../lib/store';
import { ROLE_LABELS, hashNewPassword, useCurrentUser } from '../../lib/auth';
import { useDocumentTitle } from '../../lib/hooks';
import { cn, formatDate } from '../../lib/utils';
import { Field, describedBy } from '../../components/ui/Form';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { AdminPageHeader } from '../../components/ui/Misc';
import { UserAvatar } from '../../components/UserMenu';
import { useToast } from '../../components/ui/Toast';
import type { User, UserRole } from '../../types';

const ROLE_BADGES: Record<UserRole, string> = {
  admin: 'badge badge-brand',
  hrd: 'badge badge-warning',
  user: 'badge badge-neutral',
};

const ROLE_SELECT_OPTIONS: UserRole[] = ['user', 'hrd', 'admin'];

export function AdminUsersPage() {
  useDocumentTitle('People & access · Admin studio');
  const toast = useToast();
  const users = useDB((s) => s.users);
  const setUserRole = useDB((s) => s.setUserRole);
  const deleteUser = useDB((s) => s.deleteUser);
  const me = useCurrentUser();

  const [query, setQuery] = useState('');
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, query]);

  const counts = useMemo(() => {
    const c = { admin: 0, hrd: 0, user: 0 };
    users.forEach((u) => {
      c[u.role] += 1;
    });
    return c;
  }, [users]);

  const changeRole = (user: User, role: UserRole) => {
    const result = setUserRole(user.id, role);
    if (!result.ok) {
      toast.error('Role not changed', result.error ?? 'Something went wrong.');
      return;
    }
    if (user.role === role) return;
    toast.success('Role updated', `${user.name} is now ${ROLE_LABELS[role]}.`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.name;
    const result = deleteUser(deleteTarget.id);
    setDeleteTarget(null);
    if (!result.ok) {
      toast.error('Account not deleted', result.error ?? 'Something went wrong.');
      return;
    }
    toast.success('Account deleted', `${name} no longer has access to Karira.`);
  };

  return (
    <>
      <AdminPageHeader
        title="People & access"
        description="Everyone with a Karira account. Promote members to HRD or admin, reset a password, or remove access."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {([
          ['Members', counts.user],
          ['HRD', counts.hrd],
          ['Admins', counts.admin],
        ] as const).map(([label, count]) => (
          <div key={label} className="card flex items-center gap-3 p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500">
              <Users2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xl font-bold tabular-nums text-slate-950">{count}</p>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-slate-900">{users.length}</span> {users.length === 1 ? 'account' : 'accounts'} total
          </p>
          <label className="relative block sm:w-72">
            <span className="sr-only">Search accounts</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or email…"
              className="input pl-9"
              autoComplete="off"
            />
          </label>
        </div>

        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-500">
            No accounts match “<span className="font-semibold text-slate-700">{query}</span>”.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((user) => {
              const isMe = me?.id === user.id;
              const locked = user.isCore;
              return (
                <li key={user.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <UserAvatar user={user} className="h-10 w-10 text-[13px]" />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-slate-950">
                        <span className="truncate">{user.name}</span>
                        {isMe ? <span className="badge badge-neutral">You</span> : null}
                        {locked ? (
                          <span className="badge badge-brand inline-flex items-center gap-1">
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                            Core admin
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {user.email}
                        <span aria-hidden="true"> · </span>
                        Joined {formatDate(user.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pl-13 sm:shrink-0 sm:pl-0">
                    {locked ? (
                      <span className={cn(ROLE_BADGES[user.role])} aria-label="Role is locked">
                        {ROLE_LABELS[user.role]}
                      </span>
                    ) : (
                      <label className="flex items-center gap-2">
                        <span className="sr-only">Role for {user.name}</span>
                        <select
                          value={user.role}
                          onChange={(event) => changeRole(user, event.target.value as UserRole)}
                          className="select h-9 min-w-[7.5rem] py-1 text-sm"
                          aria-label={`Role for ${user.name}`}
                        >
                          {ROLE_SELECT_OPTIONS.map((role) => (
                            <option key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setResetTarget(user)}
                      aria-label={`Reset password for ${user.name}`}
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset password
                    </button>

                    {locked ? null : (
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm text-slate-400 hover:text-rose-600"
                        onClick={() => setDeleteTarget(user)}
                        aria-label={`Delete ${user.name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3 text-xs leading-relaxed text-slate-500 sm:px-5">
          HRD accounts can post jobs and review applications. Admins additionally manage content, appearance, and data. The core
          admin account’s role can never be changed or removed.
        </div>
      </div>

      {resetTarget ? (
        <ResetPasswordModal key={resetTarget.id} user={resetTarget} onClose={() => setResetTarget(null)} />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete ${deleteTarget.name}’s account?` : 'Delete account?'}
        description={
          <p>
            They will immediately lose access to Karira and any draft jobs or private notes tied to their session. This cannot be
            undone.
          </p>
        }
        confirmLabel="Delete account"
        cancelLabel="Keep account"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Reset password modal                                                      */
/* -------------------------------------------------------------------------- */

function ResetPasswordModal({ user, onClose }: { user: User; onClose: () => void }) {
  const toast = useToast();
  const setUserPassword = useDB((s) => s.setUserPassword);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [attempted, setAttempted] = useState(false);

  const errors: Record<string, string> = {};
  if (attempted) {
    if (password.length < 6) errors.password = 'Use at least 6 characters.';
    if (confirm !== password) errors.confirm = 'Passwords do not match.';
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    if (password.length < 6 || confirm !== password) return;
    const passwordHash = await hashNewPassword(password);
    const result = setUserPassword(user.id, passwordHash);
    if (!result.ok) {
      toast.error('Password not reset', result.error ?? 'Something went wrong.');
      return;
    }
    toast.success('Password reset', `${user.name} can now sign in with the new password.`);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Reset password for ${user.name}`}
      description="Set a temporary password — share it with them and ask them to change it after signing in."
      footer={
        <>
          <button type="button" className="btn btn-secondary sm:min-w-[96px]" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="reset-password-form" className="btn btn-primary sm:min-w-[140px]">
            Reset password
          </button>
        </>
      }
    >
      <form id="reset-password-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label="New password" htmlFor="reset-password" required error={errors.password} hint="At least 6 characters.">
          <input
            id="reset-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input"
            placeholder="Enter a new password"
            autoComplete="new-password"
            required
            autoFocus
            aria-required="true"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={describedBy('reset-password', errors.password, 'At least 6 characters.')}
          />
        </Field>
        <Field label="Confirm new password" htmlFor="reset-password-confirm" required error={errors.confirm}>
          <input
            id="reset-password-confirm"
            type="password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className="input"
            placeholder="Repeat the new password"
            autoComplete="new-password"
            required
            aria-required="true"
            aria-invalid={errors.confirm ? true : undefined}
            aria-describedby={describedBy('reset-password-confirm', errors.confirm)}
          />
        </Field>
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
          The new password replaces the old one immediately. Any existing session on another device stays signed in until they
          sign out.
        </p>
      </form>
    </Modal>
  );
}
