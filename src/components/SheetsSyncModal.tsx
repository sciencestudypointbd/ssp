import {
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  LogOut,
  RefreshCw,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import {
  createScienceStudySpreadsheet,
  ensureTabsAndHeaders,
  extractSpreadsheetId,
  fetchSheetAdmissions,
  fetchSheetRegistrations,
  saveSpreadsheetId,
  SheetMetadata,
  SheetsApiError,
  syncLocalRecordsToSheets,
} from '../lib/googleSheets';
import { AdmissionRecord, SavedRegistration } from '../data/siteData';

interface SheetsSyncModalProps {
  user: User | null;
  accessToken: string | null;
  spreadsheetMeta: SheetMetadata | null;
  isSigningIn: boolean;
  authNotice: string | null;
  localRegistrations: SavedRegistration[];
  localAdmissions: AdmissionRecord[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAuthExpired: () => void;
  onMetaChange: (meta: SheetMetadata | null) => void;
  onRemoteDataLoaded: (
    regs: SavedRegistration[],
    admissions: AdmissionRecord[]
  ) => void;
  onClose: () => void;
}

export function SheetsSyncModal({
  user,
  accessToken,
  spreadsheetMeta,
  isSigningIn,
  authNotice,
  localRegistrations,
  localAdmissions,
  onSignIn,
  onSignOut,
  onAuthExpired,
  onMetaChange,
  onRemoteDataLoaded,
  onClose,
}: SheetsSyncModalProps) {
  const [sheetInput, setSheetInput] = useState('');
  const [pendingConnectId, setPendingConnectId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState<{ regs: number; admissions: number } | null>(
    null
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  useEffect(() => {
    if (!accessToken || !spreadsheetMeta) {
      setCounts(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [regs, adms] = await Promise.all([
          fetchSheetRegistrations(accessToken, spreadsheetMeta.spreadsheetId),
          fetchSheetAdmissions(accessToken, spreadsheetMeta.spreadsheetId),
        ]);
        if (!cancelled) {
          setCounts({ regs: regs.length, admissions: adms.length });
          onRemoteDataLoaded(regs, adms);
        }
      } catch (err) {
        if (err instanceof SheetsApiError && err.status === 401) {
          onAuthExpired();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accessToken, spreadsheetMeta?.spreadsheetId]);

  const handleCreateNew = async () => {
    if (!accessToken) return;
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const meta = await createScienceStudySpreadsheet(accessToken);
      onMetaChange(meta);
      const { regsAdded, admissionsAdded } = await syncLocalRecordsToSheets(
        accessToken,
        meta.spreadsheetId,
        localRegistrations,
        localAdmissions
      );
      const [regs, adms] = await Promise.all([
        fetchSheetRegistrations(accessToken, meta.spreadsheetId),
        fetchSheetAdmissions(accessToken, meta.spreadsheetId),
      ]);
      setCounts({ regs: regs.length, admissions: adms.length });
      onRemoteDataLoaded(regs, adms);
      setStatusMessage(
        `Created Google Sheet with Registration and Admission tabs. Synced ${regsAdded} registration(s) and ${admissionsAdded} admission(s).`
      );
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        onAuthExpired();
        setError('Session expired. Please sign in with Google again.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to create Google Sheet.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePrepareConnect = () => {
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setError('Please paste a valid Google Sheet link or Spreadsheet ID.');
      return;
    }
    setError(null);
    setPendingConnectId(id);
  };

  const handleConfirmConnect = async () => {
    if (!accessToken || !pendingConnectId) return;
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const meta = await ensureTabsAndHeaders(accessToken, pendingConnectId);
      saveSpreadsheetId(pendingConnectId);
      onMetaChange(meta);
      setPendingConnectId(null);
      setSheetInput('');
      const [regs, adms] = await Promise.all([
        fetchSheetRegistrations(accessToken, meta.spreadsheetId),
        fetchSheetAdmissions(accessToken, meta.spreadsheetId),
      ]);
      setCounts({ regs: regs.length, admissions: adms.length });
      onRemoteDataLoaded(regs, adms);
      setStatusMessage(
        'Connected successfully! Registration and Admission tabs are ready.'
      );
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        onAuthExpired();
        setError('Session expired. Please sign in with Google again.');
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not connect to that spreadsheet. Make sure your signed-in account has edit access.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSyncNow = async () => {
    if (!accessToken || !spreadsheetMeta) return;
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const { regsAdded, admissionsAdded } = await syncLocalRecordsToSheets(
        accessToken,
        spreadsheetMeta.spreadsheetId,
        localRegistrations,
        localAdmissions
      );
      const [regs, adms] = await Promise.all([
        fetchSheetRegistrations(accessToken, spreadsheetMeta.spreadsheetId),
        fetchSheetAdmissions(accessToken, spreadsheetMeta.spreadsheetId),
      ]);
      setCounts({ regs: regs.length, admissions: adms.length });
      onRemoteDataLoaded(regs, adms);
      setStatusMessage(
        `Sync complete: added ${regsAdded} new registration(s) and ${admissionsAdded} new admission(s).`
      );
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        onAuthExpired();
        setError('Session expired. Please sign in with Google again.');
      } else {
        setError(err instanceof Error ? err.message : 'Sync failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnectSheet = () => {
    saveSpreadsheetId(null);
    onMetaChange(null);
    setCounts(null);
    setStatusMessage('Disconnected spreadsheet from this browser.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Google Sheets Connection"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl bg-white shadow-2xl border border-[#E2E6EC] overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E6EC] px-6 py-5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E6F4EA] text-[#137333]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                Google Sheets Sync
              </h2>
              <p className="text-xs text-[#64748B]">
                Separate tabs: Registration &amp; Admission
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-6 space-y-5">
          {!user || !accessToken ? (
            <div className="space-y-5">
              <div className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-4 space-y-2">
                <p className="text-sm font-medium text-[#0B1220]">
                  Connect your Google account (e.g. sciencestudypointbd@gmail.com)
                </p>
                <p className="font-bn text-sm leading-relaxed text-[#475569]">
                  গুগল দিয়ে সাইন ইন করলে আপনার Google Sheet–এ স্বয়ংক্রিয়ভাবে আলাদা দুটি ট্যাব—<strong>Registration</strong> এবং <strong>Admission</strong>—তৈরি হবে এবং নতুন ফর্ম সাবমিট হলে সরাসরি সেখানে যুক্ত হবে।
                </p>
              </div>

              {authNotice && (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {authNotice}
                </p>
              )}

              {/* Official-style Sign in with Google button */}
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="flex w-full items-center justify-center gap-3 rounded-md border border-[#DADCE0] bg-white px-4 py-2.5 text-sm font-medium text-[#3C4043] shadow-xs transition-colors hover:bg-[#F8F9FA] disabled:opacity-60"
              >
                <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Signed-in account bar */}
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] px-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#64748B]">Signed in as</p>
                  <p className="truncate text-sm font-medium text-[#0B1220]">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9] shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>

              {spreadsheetMeta ? (
                <div className="space-y-4">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0B1220] truncate">
                            {spreadsheetMeta.title}
                          </p>
                          <p className="text-xs text-[#475569] mt-0.5">
                            Active tabs: Registration · Admission
                          </p>
                        </div>
                      </div>
                      <a
                        href={spreadsheetMeta.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B1220] border border-[#E2E6EC] hover:bg-[#F8F9FB] shrink-0"
                      >
                        Open
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    {counts && (
                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-emerald-200/70">
                        <div>
                          <p className="text-xs text-[#475569]">Registration tab</p>
                          <p className="font-mono-num text-lg font-semibold text-[#0B1220]">
                            {counts.regs} rows
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#475569]">Admission tab</p>
                          <p className="font-mono-num text-lg font-semibold text-[#0B1220]">
                            {counts.admissions} rows
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSyncNow}
                      className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
                    >
                      <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
                      Sync Now
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDisconnectSheet}
                      className="rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8F9FB]"
                    >
                      Switch Sheet
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-[#0B1220]">
                      Option 1: Create a New Google Sheet
                    </p>
                    <p className="text-xs text-[#475569]">
                      Automatically creates a spreadsheet titled "Science Study Point.bd — Registration &amp; Admission" with separate Registration and Admission tabs and headers.
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCreateNew}
                      className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
                    >
                      <FileSpreadsheet className="h-4 w-4 text-[#D99A26]" />
                      {busy ? 'Creating...' : 'Create Sheet with Both Tabs'}
                    </button>
                  </div>

                  <div className="border-t border-[#E2E6EC] pt-5 space-y-2.5">
                    <p className="text-sm font-semibold text-[#0B1220]">
                      Option 2: Connect an Existing Google Sheet
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={sheetInput}
                        onChange={(e) => setSheetInput(e.target.value)}
                        placeholder="Paste Google Sheet URL or ID"
                        className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
                      />
                      <button
                        type="button"
                        disabled={busy || !sheetInput.trim()}
                        onClick={handlePrepareConnect}
                        className="whitespace-nowrap rounded-md border border-[#0B1220] px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] disabled:opacity-50"
                      >
                        Connect
                      </button>
                    </div>
                  </div>

                  {pendingConnectId && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3">
                      <p className="text-sm font-medium text-[#0B1220]">
                        Confirm spreadsheet update?
                      </p>
                      <p className="text-xs text-[#475569]">
                        This will add missing <strong>Registration</strong> and/or <strong>Admission</strong> tabs and header rows to spreadsheet ID{' '}
                        <span className="font-mono-num">{pendingConnectId}</span>. Existing rows will not be overwritten.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleConfirmConnect}
                          className="rounded-md bg-[#0B1220] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1E293B]"
                        >
                          Confirm &amp; Connect
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingConnectId(null)}
                          className="rounded-md border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-medium text-[#334155]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {statusMessage && (
                <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  {statusMessage}
                </p>
              )}

              {error && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
