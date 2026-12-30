import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Image as ImageIcon, Loader2, Upload, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { readImageFile } from '../../lib/image';

/* -------------------------------------------------------------------------- */
/*  Upload picker for logos, covers, and other images                         */
/* -------------------------------------------------------------------------- */

export interface ImagePickerProps {
  id: string;
  /** Current value: a remote https:// URL, a compressed data URL, or empty. */
  value: string;
  onChange: (value: string) => void;
  /** Longest edge used when compressing an upload. */
  maxDimension?: number;
  /** Classes for the thumbnail box, e.g. "h-16 w-16". */
  previewClassName?: string;
  uploadLabel?: string;
  hint?: string;
  className?: string;
  disabled?: boolean;
}

export function ImagePicker({
  id,
  value,
  onChange,
  maxDimension = 1024,
  previewClassName = 'h-16 w-16',
  uploadLabel = 'Upload image',
  hint = 'PNG, JPG, WEBP, or SVG · up to 2 MB · resized automatically',
  className,
  disabled = false,
}: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const trimmed = value.trim();
  const hasValue = Boolean(trimmed);

  useEffect(() => {
    setFailed(false);
  }, [trimmed]);

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const dataUrl = await readImageFile(file, { maxDimension });
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while reading that file.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const showImage = hasValue && !failed;

  return (
    <div className={cn('rounded-xl border border-slate-200 bg-slate-50/70 p-3', className)}>
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={cn(
            'grid shrink-0 place-items-center overflow-hidden border border-slate-200 bg-white text-slate-300',
            previewClassName,
          )}
          style={{ borderRadius: 'calc(var(--app-radius-control) + 2px)' }}
          aria-hidden="true"
        >
          {showImage ? (
            <img src={trimmed} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
          ) : (
            <ImageIcon className="h-5 w-5" />
          )}
        </span>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              id={id}
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={disabled || busy}
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => inputRef.current?.click()}
              disabled={disabled || busy}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              {busy ? 'Processing…' : hasValue ? 'Replace image' : uploadLabel}
            </button>
            {hasValue ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  onChange('');
                  setError(null);
                }}
                disabled={disabled || busy}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Remove
              </button>
            ) : null}
            {hasValue ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700" role="status">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Image ready — saved with the form
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{hint}</p>
        </div>
      </div>

      {error ? (
        <p className="field-error mt-2" role="alert">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
