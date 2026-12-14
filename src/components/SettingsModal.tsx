import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Database,
  Download,
  ExternalLink,
  KeyRound,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ApiProvider, AppSettings, GameEntry } from '../types/game';
import { createExportPayload, parseImportPayload } from '../db/storage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  games: GameEntry[];
  onSaveSettings: (settings: AppSettings) => void;
  onImportGames: (games: GameEntry[]) => Promise<void>;
  onLoadSamples: () => Promise<void>;
  onClearLibrary: () => Promise<void>;
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  games,
  onSaveSettings,
  onImportGames,
  onLoadSamples,
  onClearLibrary,
}: SettingsModalProps) {
  const [provider, setProvider] = useState<ApiProvider>(settings.provider);
  const [rawgApiKey, setRawgApiKey] = useState(settings.rawgApiKey);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setProvider(settings.provider);
    setRawgApiKey(settings.rawgApiKey);
    setStatusMessage(null);
    setErrorMessage(null);
    setConfirmClear(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, settings, onClose]);

  if (!isOpen) return null;

  const handleSaveApi = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({ provider, rawgApiKey: rawgApiKey.trim() });
    setErrorMessage(null);
    setStatusMessage('Metadata provider settings saved locally.');
  };

  const handleExport = () => {
    const payload = createExportPayload(games);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `questlog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(`Exported ${games.length} games to JSON.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportPayload(text);
      await onImportGames(imported);
      setErrorMessage(null);
      setStatusMessage(`Imported ${imported.length} games into your local database.`);
    } catch (err) {
      setStatusMessage(null);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to import JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="text-base font-bold text-white">Settings & Local Data</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto p-5">
          {statusMessage ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              {statusMessage}
            </div>
          ) : null}

          {errorMessage ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
              {errorMessage}
            </div>
          ) : null}

          {/* Game Metadata API */}
          <form onSubmit={handleSaveApi} className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
              Game Metadata API
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setProvider('steam')}
                className={`rounded-xl border p-3.5 text-left transition ${
                  provider === 'steam'
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">Steam Storefront</span>
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    Zero Setup
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  No API key or signup required. Great for PC/Steam titles with cover art & release dates.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setProvider('rawg')}
                className={`rounded-xl border p-3.5 text-left transition ${
                  provider === 'rawg'
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">RAWG Database</span>
                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                    All Platforms
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  500k+ games across Nintendo, PlayStation, Xbox, PC & retro. Free 20k req/mo key.
                </p>
              </button>
            </div>

            {provider === 'rawg' ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">RAWG API Key</label>
                  <a
                    href="https://rawg.io/apidocs"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
                  >
                    Get free key
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <input
                  type="password"
                  value={rawgApiKey}
                  onChange={(e) => setRawgApiKey(e.target.value)}
                  placeholder="Paste your RAWG API key (stored locally only)"
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            ) : null}

            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
              >
                Save API Settings
              </button>
            </div>
          </form>

          {/* Local-First Storage & Portability */}
          <div className="space-y-3 border-t border-slate-800 pt-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Database className="h-3.5 w-3.5 text-emerald-400" />
                Local-First Storage (IndexedDB)
              </div>
              <span className="font-mono text-xs text-slate-400">{games.length} saved games</span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5 text-indigo-400" />
                Export JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5 text-emerald-400" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />

              <button
                type="button"
                onClick={async () => {
                  await onLoadSamples();
                  setStatusMessage('Loaded 12 curated sample games.');
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Load Samples
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-rose-500/20 bg-rose-950/20 px-3.5 py-2.5">
              <span className="text-xs text-slate-300">Reset local backlog database</span>
              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await onClearLibrary();
                      setConfirmClear(false);
                      setStatusMessage('Local library cleared.');
                    }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    Yes, Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs text-slate-400 hover:text-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="flex items-center gap-1 text-xs font-semibold text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Library
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
