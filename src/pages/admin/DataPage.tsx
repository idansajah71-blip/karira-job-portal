import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Cloud,
  DatabaseBackup,
  Download,
  FileJson,
  HardDrive,
  KeyRound,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { buildExportJSON, useDB } from '../../lib/store';
import { copyToClipboard, useDocumentTitle } from '../../lib/hooks';
import { STORAGE_KEY } from '../../lib/seed';
import { parseImportText, validateImportObject, type ImportResult } from '../../lib/validation';
import { formatCloudTime, fetchCloudMeta, getSyncKey, loadFromCloud, saveToCloud, setSyncKey, type CloudMeta } from '../../lib/sync';
import type { DatabaseSnapshot, ExportEnvelope } from '../../types';
import { formatNumber, safeDate } from '../../lib/utils';
import { ConfirmDialog } from '../../components/ui/Modal';
import { AdminPageHeader } from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface PendingImport {
  snapshot: DatabaseSnapshot;
  label: string;
}

export function DataPage() {
  useDocumentTitle('Data & backup · Employer studio');
  const toast = useToast();

  const jobs = useDB((s) => s.jobs);
  const companies = useDB((s) => s.companies);
  const articles = useDB((s) => s.articles);
  const customFields = useDB((s) => s.customFields);
  const applications = useDB((s) => s.applications);
  const appearance = useDB((s) => s.appearance);
  const navItems = useDB((s) => s.navItems);
  const savedJobIds = useDB((s) => s.savedJobIds);
  const importSnapshot = useDB((s) => s.importSnapshot);
  const resetDemoData = useDB((s) => s.resetDemoData);
  const clearAllData = useDB((s) => s.clearAllData);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [fileOutcome, setFileOutcome] = useState<{ fileName: string; result: ImportResult } | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [pasteOutcome, setPasteOutcome] = useState<ImportResult | null>(null);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);

  // Cloud database (PHP + SQL) status.
  const [cloudStatus, setCloudStatus] = useState<'checking' | 'ready' | 'empty' | 'unavailable'>('checking');
  const [cloudMeta, setCloudMeta] = useState<CloudMeta | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [syncKeyValue, setSyncKeyValue] = useState(() => getSyncKey());
  const [savingCloud, setSavingCloud] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const meta = await fetchCloudMeta();
        if (cancelled) return;
        setCloudMeta(meta);
        setCloudStatus(meta ? 'ready' : 'empty');
      } catch (err) {
        if (cancelled) return;
        setCloudStatus('unavailable');
        setCloudError(err instanceof Error ? err.message : 'Cloud API not reachable.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Size of the exact JSON a backup download would produce right now. Derived from
  // the live snapshot instead of localStorage so it is correct on first visit too.
  const backupBytes = useMemo(() => {
    try {
      return new Blob([buildExportJSON()]).size;
    } catch {
      return 0;
    }
  }, [jobs, companies, articles, customFields, applications, appearance, navItems, savedJobIds]);

  const lastUpdated = useMemo(() => {
    const times = [
      ...jobs.map((j) => j.updatedAt),
      ...companies.map((c) => c.updatedAt),
      ...articles.map((a) => a.updatedAt),
    ]
      .map((v) => safeDate(v)?.getTime() ?? 0)
      .filter((n) => n > 0);
    return times.length > 0 ? new Date(Math.max(...times)).toISOString() : null;
  }, [jobs, companies, articles]);

  const collectionStats = [
    { label: 'Jobs', value: jobs.length, link: '/admin/jobs' },
    { label: 'Companies', value: companies.length, link: '/admin/companies' },
    { label: 'Articles', value: articles.length, link: '/admin/articles' },
    { label: 'Form fields', value: customFields.length, link: '/admin/custom-fields' },
    { label: 'Applications', value: applications.length, link: '/admin/applications' },
    { label: 'Nav links', value: navItems.length, link: '/admin/navigation' },
  ];

  const downloadBackup = () => {
    const json = buildExportJSON();
    const fileName = `karira-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast.success('Backup downloaded', `${fileName} (${formatBytes(new Blob([json]).size)}) was saved to your downloads.`);
  };

  const copyBackup = async () => {
    const ok = await copyToClipboard(buildExportJSON());
    if (ok) toast.success('Backup JSON copied', 'Paste it into a file or a safe note to keep a copy.');
    else toast.error('Could not copy the backup', 'Your browser blocked clipboard access. Use “Download JSON backup” instead.');
  };

  const readFile = async (file: File) => {
    const looksJson = /\.json$/i.test(file.name) || file.type === 'application/json' || file.type === 'text/plain';
    if (!looksJson) {
      setFileOutcome({
        fileName: file.name,
        result: { ok: false, errors: [`“${file.name}” doesn’t look like a JSON file. Choose a .json backup exported from Karira.`] },
      });
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setFileOutcome({
        fileName: file.name,
        result: { ok: false, errors: [`“${file.name}” is ${formatBytes(file.size)} — larger than the 5 MB import limit.`] },
      });
      return;
    }
    try {
      const text = await file.text();
      setFileOutcome({ fileName: file.name, result: parseImportText(text) });
    } catch {
      setFileOutcome({
        fileName: file.name,
        result: { ok: false, errors: [`Could not read “${file.name}”. The file may be locked or damaged — try exporting a fresh backup.`] },
      });
    }
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) void readFile(file);
    // Allow choosing the same file again after an error.
    event.target.value = '';
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void readFile(file);
  };

  const validatePasted = () => {
    setPasteOutcome(parseImportText(pastedText));
  };

  const askImport = (result: Extract<ImportResult, { ok: true }>, label: string) => {
    setPendingImport({ snapshot: result.snapshot, label });
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    importSnapshot(pendingImport.snapshot);
    setPendingImport(null);
    setFileOutcome(null);
    setPasteOutcome(null);
    setPastedText('');
    toast.success('Backup imported', 'Your jobs, companies, articles, form fields, and settings were replaced with the imported data.');
  };

  const confirmRestore = () => {
    resetDemoData();
    setRestoreOpen(false);
    setFileOutcome(null);
    setPasteOutcome(null);
    setPastedText('');
    toast.success('Demo content restored', 'Karira is back to its original demo jobs, companies, articles, and settings.');
  };

  const confirmClear = () => {
    clearAllData();
    setClearOpen(false);
    setFileOutcome(null);
    setPasteOutcome(null);
    setPastedText('');
    toast.success('All data deleted', 'Your workspace is empty. You can add companies and jobs from scratch or restore the demo content.');
  };

  const saveCloud = async () => {
    setSavingCloud(true);
    try {
      const envelope = JSON.parse(buildExportJSON()) as ExportEnvelope;
      const meta = await saveToCloud(envelope);
      setCloudMeta(meta);
      setCloudStatus('ready');
      setCloudError(null);
      toast.success('Saved to cloud database', `Workspace (${formatBytes(meta.bytes)}), including photos, is now stored in SQL.`);
    } catch (err) {
      toast.error('Could not save to cloud', err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setSavingCloud(false);
    }
  };

  const loadCloud = async () => {
    setLoadingCloud(true);
    try {
      const envelope = await loadFromCloud();
      if (!envelope) {
        toast.info('No cloud backup yet', 'Nothing is stored in SQL yet — use “Save to cloud” first.');
        return;
      }
      const result = validateImportObject(envelope);
      if (!result.ok) {
        toast.error('Cloud backup is not valid', result.errors.slice(0, 3).join(' · '));
        return;
      }
      askImport(result, 'Cloud database backup');
    } catch (err) {
      toast.error('Could not load from cloud', err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setLoadingCloud(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Data & backup"
        description="Everything in Karira is stored in this browser’s local storage. Export a backup, import one from another browser, or start fresh."
      />

      {/* Storage overview */}
      <section className="card mb-5 p-5 sm:p-6" aria-labelledby="data-overview-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
              <HardDrive className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="data-overview-heading" className="text-base font-bold text-slate-950">
                Local workspace
              </h2>
              <p className="mt-0.5 max-w-xl text-sm leading-relaxed text-slate-600">
                Data is saved automatically in this browser only — it isn’t synced to a server or shared with other devices.
                Clearing browser storage or using another browser means starting from an import or fresh data.
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                Storage key: <span className="font-mono text-[11px] text-slate-600">{STORAGE_KEY}</span>
                {lastUpdated ? ` · Last content update ${new Date(lastUpdated).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}` : ''}
              </p>
            </div>
          </div>
          <div className="shrink-0 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 sm:text-right">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Backup size</p>
            <p className="mt-1 font-display text-2xl font-extrabold leading-none tracking-tight text-slate-950">
              {formatBytes(backupBytes)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{savedJobIds.length} saved job{savedJobIds.length === 1 ? '' : 's'} on this device</p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {collectionStats.map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
              <dt className="text-xs font-medium text-slate-500">{stat.label}</dt>
              <dd className="mt-1 font-display text-xl font-extrabold leading-none text-slate-950">
                {formatNumber(stat.value)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {/* Export */}
        <section className="card p-5 sm:p-6" aria-labelledby="data-export-heading">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Download className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="data-export-heading" className="text-base font-bold text-slate-950">
                Export backup
              </h2>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-500">
                Download a single JSON file with all jobs, companies, articles, application fields, applications, appearance,
                navigation, and saved jobs.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <FileJson className="h-4 w-4 text-slate-400" aria-hidden="true" />
              karira-backup-{new Date().toISOString().slice(0, 10)}.json
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-500">
              <li>• Includes all content and settings, so you can move Karira to another browser.</li>
              <li>• Keeps your saved-jobs list too, so candidates keep their shortlist after a restore.</li>
              <li>• Contains no real uploaded files — resumes are stored as file names only.</li>
            </ul>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" className="btn btn-primary" onClick={downloadBackup}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Download JSON backup
            </button>
            <button type="button" className="btn btn-secondary" onClick={copyBackup}>
              <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
              Copy JSON
            </button>
          </div>
        </section>

        {/* Import */}
        <section className="card p-5 sm:p-6" aria-labelledby="data-import-heading">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
              <Upload className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="data-import-heading" className="text-base font-bold text-slate-950">
                Import backup
              </h2>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-500">
                Restore a Karira JSON backup from this or another browser. Nothing changes until you review the preview and
                confirm.
              </p>
            </div>
          </div>

          <div
            className={
              dragging
                ? 'mt-5 rounded-2xl border-2 border-dashed border-brand bg-brand-softer p-5 text-center transition-colors'
                : 'mt-5 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-5 text-center transition-colors'
            }
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(event) => {
              if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
              setDragging(false);
            }}
            onDrop={onDrop}
            role="group"
            aria-label="Upload a JSON backup file"
          >
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-sm">
              <Upload className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-900">Drag &amp; drop your backup here</p>
            <p className="mt-1 text-xs text-slate-500">JSON file exported from Karira, up to 5 MB.</p>
            <input
              ref={fileInputRef}
              id="import-file"
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={onFileChange}
            />
            <button type="button" className="btn btn-secondary btn-sm mt-3" onClick={() => fileInputRef.current?.click()}>
              <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
              Choose JSON file
            </button>
          </div>

          {fileOutcome ? (
            <div className="mt-4">
              <ImportOutcomePanel
                sourceLabel={fileOutcome.fileName}
                result={fileOutcome.result}
                onConfirm={(result) => askImport(result, fileOutcome.fileName)}
                onClear={() => setFileOutcome(null)}
              />
            </div>
          ) : null}

          <div className="mt-5 border-t border-slate-100 pt-5">
            <label htmlFor="import-paste" className="field-label">
              Or paste backup JSON
            </label>
            <textarea
              id="import-paste"
              value={pastedText}
              onChange={(event) => {
                setPastedText(event.target.value);
                if (pasteOutcome) setPasteOutcome(null);
              }}
              rows={5}
              spellCheck={false}
              placeholder={'{\n  "app": "karira-job-portal",\n  "schemaVersion": 1,\n  "data": { … }\n}'}
              className="textarea font-mono text-xs leading-relaxed"
              aria-describedby="import-paste-hint"
            />
            <p id="import-paste-hint" className="field-hint">
              Handy for small backups or quick fixes. Invalid JSON is rejected before anything is replaced.
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button type="button" className="btn btn-secondary btn-sm" onClick={validatePasted} disabled={!pastedText.trim()}>
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Validate &amp; preview
              </button>
              {pastedText ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setPastedText('');
                    setPasteOutcome(null);
                  }}
                >
                  Clear
                </button>
              ) : null}
            </div>
            {pasteOutcome ? (
              <div className="mt-4">
                <ImportOutcomePanel
                  sourceLabel="Pasted JSON"
                  result={pasteOutcome}
                  onConfirm={(result) => askImport(result, 'Pasted JSON')}
                  onClear={() => setPasteOutcome(null)}
                />
              </div>
            ) : null}
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              Every import is validated first: valid JSON, a recognised Karira backup, a supported schema version, unique
              IDs/slugs/keys, valid links and colors, and no jobs pointing at missing companies. If anything is wrong, nothing is
              replaced.
            </span>
          </div>
        </section>
      </div>

      {/* Cloud database (PHP + SQL) */}
      <section className="card mt-5 p-5 sm:p-6" aria-labelledby="data-cloud-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-600">
              <Cloud className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="data-cloud-heading" className="text-base font-bold text-slate-950">
                Cloud database (MySQL)
              </h2>
              <p className="mt-0.5 max-w-xl text-sm leading-relaxed text-slate-500">
                Save this workspace — including uploaded photos — to your hosting’s SQL database through the bundled{' '}
                <span className="font-mono text-xs text-slate-600">api.php</span>, then load it back in any browser.
                Local storage keeps working even when the cloud is empty.
              </p>
              {cloudStatus === 'checking' ? (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500" role="status">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Checking cloud status…
                </p>
              ) : cloudStatus === 'ready' && cloudMeta ? (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-700" role="status">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Last saved {formatCloudTime(cloudMeta.updatedAt) ?? 'just now'} · {formatBytes(cloudMeta.bytes)} stored in
                  SQL
                </p>
              ) : cloudStatus === 'empty' ? (
                <p className="mt-1.5 text-xs text-slate-500" role="status">
                  Connected, but no cloud backup yet — nothing is stored in SQL yet.
                </p>
              ) : (
                <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-amber-700" role="alert">
                  <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {cloudError ?? 'Cloud API not reachable.'} Upload{' '}
                    <span className="font-mono text-[11px]">api.php</span> +{' '}
                    <span className="font-mono text-[11px]">config.php</span> and set your database credentials — see
                    DEPLOY.md.
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2.5">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void saveCloud()}
              disabled={savingCloud || loadingCloud}
            >
              {savingCloud ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              Save to cloud
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void loadCloud()}
              disabled={savingCloud || loadingCloud}
            >
              {loadingCloud ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              Load from cloud
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-slate-100 pt-4">
          <div className="w-full max-w-xs min-w-0">
            <label htmlFor="cloud-api-key" className="field-label">
              <KeyRound className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              API key
              <span className="text-xs font-normal text-slate-400">Optional</span>
            </label>
            <input
              id="cloud-api-key"
              type="password"
              value={syncKeyValue}
              onChange={(event) => {
                setSyncKeyValue(event.target.value);
                setSyncKey(event.target.value);
              }}
              placeholder="Only if apiKey is set in config.php"
              className="input"
              autoComplete="off"
            />
          </div>
          <p className="field-hint max-w-md flex-1">
            Stored in this browser only. Leave empty unless you enabled <span className="font-mono text-[11px]">apiKey</span>{' '}
            in <span className="font-mono text-[11px]">config.php</span> on the server.
          </p>
        </div>
      </section>

      {/* Danger zone */}
      <section className="card mt-5 border-rose-200/80 p-5 sm:p-6" aria-labelledby="data-danger-heading">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="data-danger-heading" className="text-base font-bold text-slate-950">
              Reset &amp; danger zone
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-slate-500">
              These actions replace everything in this browser immediately. Export a backup first if you might want it back.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 p-4">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <DatabaseBackup className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Restore demo content
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Brings back the original demo workspace: 8 companies, 16 jobs, 6 articles, default application fields, sample
                applications, and default appearance settings.
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm self-start" onClick={() => setRestoreOpen(true)}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restore demo content
            </button>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <Trash2 className="h-4 w-4 text-rose-500" aria-hidden="true" />
                Delete all data
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Empties jobs, companies, articles, application fields, applications, and saved jobs, and resets appearance and
                navigation to defaults. The public site will show friendly empty states.
              </p>
            </div>
            <button type="button" className="btn btn-danger-soft btn-sm self-start" onClick={() => setClearOpen(true)}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete all data
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(pendingImport)}
        tone="primary"
        title="Replace all data with this backup?"
        description={
          <div className="space-y-3">
            <p>
              Importing <span className="font-semibold text-slate-800">{pendingImport?.label}</span> replaces everything currently
              in this workspace:
            </p>
            {pendingImport ? (
              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                {[
                  ['Jobs', pendingImport.snapshot.jobs.length],
                  ['Companies', pendingImport.snapshot.companies.length],
                  ['Articles', pendingImport.snapshot.articles.length],
                  ['Form fields', pendingImport.snapshot.customFields.length],
                  ['Applications', pendingImport.snapshot.applications.length],
                  ['Nav links', pendingImport.snapshot.navItems.length],
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                    <p className="text-[11px] text-slate-500">{label}</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-slate-900">{value}</p>
                  </div>
                ))}
              </div>
            ) : null}
            <p className="text-xs text-slate-500">This cannot be undone. Export your current data first if you need a copy.</p>
          </div>
        }
        confirmLabel="Replace my data"
        cancelLabel="Cancel"
        onCancel={() => setPendingImport(null)}
        onConfirm={confirmImport}
      />

      <ConfirmDialog
        open={restoreOpen}
        tone="primary"
        title="Restore demo content?"
        description={
          <p>
            This replaces all current jobs, companies, articles, application fields, applications, saved jobs, appearance, and
            navigation with Karira’s original demo content. Any changes you’ve made will be lost. This cannot be undone.
          </p>
        }
        confirmLabel="Restore demo content"
        cancelLabel="Cancel"
        onCancel={() => setRestoreOpen(false)}
        onConfirm={confirmRestore}
      />

      <ConfirmDialog
        open={clearOpen}
        title="Delete all data?"
        description={
          <p>
            This permanently empties your workspace: {jobs.length} jobs, {companies.length} companies, {articles.length} articles,{' '}
            {customFields.length} application fields, and {applications.length} applications will be removed. Appearance and
            navigation are reset to defaults. This cannot be undone.
          </p>
        }
        confirmLabel="Delete everything"
        cancelLabel="Keep my data"
        onCancel={() => setClearOpen(false)}
        onConfirm={confirmClear}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Import validation outcome panel                                           */
/* -------------------------------------------------------------------------- */

function ImportOutcomePanel({
  sourceLabel,
  result,
  onConfirm,
  onClear,
}: {
  sourceLabel: string;
  result: ImportResult;
  onConfirm: (result: Extract<ImportResult, { ok: true }>) => void;
  onClear: () => void;
}) {
  if (!result.ok) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4" role="alert">
        <div className="flex items-start justify-between gap-3">
          <p className="flex items-start gap-2 text-sm font-semibold text-rose-800">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Couldn’t import <span className="break-all">{sourceLabel}</span>
            </span>
          </p>
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
          >
            Dismiss
          </button>
        </div>
        <ul className="mt-2.5 list-disc space-y-1.5 pl-9 text-[13px] leading-relaxed text-rose-700">
          {result.errors.map((error) => (
            <li key={error} className="break-words">
              {error}
            </li>
          ))}
        </ul>
        <p className="mt-3 pl-6 text-xs font-medium text-rose-700/80">Nothing was changed in your workspace.</p>
      </div>
    );
  }

  const { summary } = result;
  const rows: Array<[string, number]> = [
    ['Jobs', summary.jobs],
    ['Companies', summary.companies],
    ['Articles', summary.articles],
    ['Form fields', summary.customFields],
    ['Applications', summary.applications],
    ['Nav links', summary.navItems],
  ];

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-start gap-2 text-sm font-semibold text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Valid backup: <span className="break-all">{sourceLabel}</span>
          </span>
        </p>
        <button
          type="button"
          onClick={onClear}
          className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
        >
          Dismiss
        </button>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2">
        {rows.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-emerald-200/80 bg-white/80 px-3 py-2">
            <dt className="text-[11px] font-medium text-slate-500">{label}</dt>
            <dd className="mt-0.5 text-base font-bold tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onConfirm(result)}>
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          Replace my data with this backup
        </button>
        <span className="text-xs text-slate-600">You’ll be asked to confirm first.</span>
      </div>
    </div>
  );
}
