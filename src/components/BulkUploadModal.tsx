import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Upload,
  X,
} from 'lucide-react';
import type {
  Candidate,
  CustomOptionLists,
  DailyActivity,
  OpenPosition,
} from '../types';
import {
  mergeBulkImport,
  parseBulkUploadFile,
  type BulkMergeResult,
  type CandidateMergeAction,
  type ParsedImportData,
} from '../utils/bulkImport';

interface BulkUploadModalProps {
  open: boolean;
  onClose: () => void;
  candidates: Candidate[];
  positions: OpenPosition[];
  activities: DailyActivity[];
  options: CustomOptionLists;
  onApplyImport: (result: BulkMergeResult, fileName: string) => void;
}

export function BulkUploadModal({
  open,
  onClose,
  candidates,
  positions,
  activities,
  options,
  onApplyImport,
}: BulkUploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState('');
  const [parsed, setParsed] = useState<ParsedImportData | null>(null);
  const [diffFilter, setDiffFilter] = useState<'all' | CandidateMergeAction>('all');

  const mergePreview = useMemo(() => {
    if (!parsed) return null;
    return mergeBulkImport(candidates, positions, activities, options, parsed);
  }, [parsed, candidates, positions, activities, options]);

  if (!open) return null;

  function resetModalState() {
    setParsed(null);
    setError('');
    setDiffFilter('all');
    if (inputRef.current) inputRef.current.value = '';
  }

  function handleClose() {
    resetModalState();
    onClose();
  }

  async function processFile(file: File) {
    setError('');
    setParsed(null);
    setDiffFilter('all');
    setParsing(true);
    try {
      const data = await parseBulkUploadFile(file);
      setParsed(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read this file. Please upload a valid Excel (.xlsx, .xls, .csv) or PDF (.pdf) file.'
      );
    } finally {
      setParsing(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  function handleConfirm() {
    if (!mergePreview || !parsed) return;
    onApplyImport(mergePreview, parsed.fileName);
    handleClose();
  }

  const visibleDiffs = mergePreview
    ? mergePreview.candidateDiffs.filter((d) => diffFilter === 'all' || d.action === diffFilter)
    : [];

  const totalChanges = mergePreview
    ? mergePreview.stats.candidatesAdded +
      mergePreview.stats.candidatesUpdated +
      mergePreview.stats.positionsAdded +
      mergePreview.stats.positionsUpdated +
      mergePreview.stats.activitiesAdded +
      mergePreview.stats.activitiesUpdated
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-upload-title"
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4B45A8]/10 dark:bg-indigo-500/20 text-[#4B45A8] dark:text-indigo-300 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="bulk-upload-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                Bulk Upload Excel or PDF
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All existing records stay intact. Duplicates (same name + phone) are skipped if unchanged or updated if status changed.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bulk upload"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-7 text-center transition-colors cursor-pointer ${
              dragActive
                ? 'border-[#4B45A8] bg-[#4B45A8]/5 dark:bg-indigo-950/30'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 hover:border-[#4B45A8]/60'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex items-center justify-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {parsing
                ? 'Reading and checking for duplicates...'
                : parsed
                ? `Loaded: ${parsed.fileName}`
                : 'Drop your Excel, CSV, or PDF file here — or click to browse'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Supports multi-sheet Excel exports (.xlsx, .xls), CSV files, and text-based PDF candidate lists.
            </p>
          </div>

          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {parsed?.warnings.map((w, i) => (
            <div
              key={i}
              className="px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs font-medium text-amber-800 dark:text-amber-300 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{w}</span>
            </div>
          ))}

          {/* Preview Summary */}
          {mergePreview && parsed && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/60">
                  <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    New Candidates
                  </div>
                  <div className="font-display text-2xl font-bold text-emerald-800 dark:text-emerald-200 tabular-nums mt-0.5">
                    +{mergePreview.stats.candidatesAdded}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-900/60">
                  <div className="text-[11px] font-semibold text-[#4B45A8] dark:text-indigo-300">
                    Status Updated
                  </div>
                  <div className="font-display text-2xl font-bold text-[#4B45A8] dark:text-indigo-200 tabular-nums mt-0.5">
                    {mergePreview.stats.candidatesUpdated}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Unchanged (Kept)
                  </div>
                  <div className="font-display text-2xl font-bold text-slate-800 dark:text-white tabular-nums mt-0.5">
                    {mergePreview.stats.candidatesUnchanged}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Other Updates
                  </div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1.5 space-y-0.5">
                    <div>
                      Roles: +{mergePreview.stats.positionsAdded} / {mergePreview.stats.positionsUpdated} upd
                    </div>
                    <div>
                      Tasks: +{mergePreview.stats.activitiesAdded} / {mergePreview.stats.activitiesUpdated} upd
                    </div>
                  </div>
                </div>
              </div>

              {mergePreview.stats.newOptionsAdded > 0 && (
                <div className="px-3.5 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-900 text-xs text-sky-800 dark:text-sky-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {mergePreview.stats.newOptionsAdded} new dropdown{' '}
                    {mergePreview.stats.newOptionsAdded === 1 ? 'option' : 'options'} (company / department / status / category) will be added across all filters.
                  </span>
                </div>
              )}

              {/* Candidate Diff Table */}
              {mergePreview.candidateDiffs.length > 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Candidate Merge Preview ({visibleDiffs.length})
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'added', label: `New (${mergePreview.stats.candidatesAdded})` },
                          { id: 'updated', label: `Updated (${mergePreview.stats.candidatesUpdated})` },
                          { id: 'unchanged', label: `Skipped (${mergePreview.stats.candidatesUnchanged})` },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setDiffFilter(tab.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            diffFilter === tab.id
                              ? 'bg-[#4B45A8] text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="max-h-60 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Action</th>
                          <th className="py-2 px-3 font-semibold">Candidate</th>
                          <th className="py-2 px-3 font-semibold">Phone</th>
                          <th className="py-2 px-3 font-semibold">Status Change</th>
                          <th className="py-2 px-3 font-semibold">Dept / Company</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {visibleDiffs.slice(0, 100).map((diff, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  diff.action === 'added'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : diff.action === 'updated'
                                    ? 'bg-indigo-100 text-[#4B45A8] dark:bg-indigo-950/60 dark:text-indigo-300'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                }`}
                              >
                                {diff.action === 'added'
                                  ? 'New'
                                  : diff.action === 'updated'
                                  ? 'Status Updated'
                                  : 'Unchanged'}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                              {diff.incoming.name}
                            </td>
                            <td className="py-2 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                              {diff.incoming.contactNo || '—'}
                            </td>
                            <td className="py-2 px-3">
                              {diff.action === 'updated' ? (
                                <span className="inline-flex items-center gap-1.5 text-[11px]">
                                  <span className="text-slate-500 line-through">
                                    {diff.previousStatus}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-[#4B45A8] shrink-0" />
                                  <span className="font-semibold text-[#4B45A8] dark:text-indigo-300">
                                    {diff.newStatus}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-slate-700 dark:text-slate-300">
                                  {diff.newStatus || diff.incoming.status}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                              {diff.incoming.department} · {diff.incoming.company}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {visibleDiffs.length > 100 && (
                      <div className="px-3 py-2 text-[11px] text-slate-500 text-center bg-slate-50 dark:bg-slate-800/40">
                        Showing first 100 of {visibleDiffs.length} rows. All rows will be processed on apply.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {mergePreview ? (
              totalChanges > 0 ? (
                <span>
                  Ready to apply <strong className="text-slate-900 dark:text-white">{totalChanges}</strong>{' '}
                  {totalChanges === 1 ? 'change' : 'changes'} while keeping all existing entries.
                </span>
              ) : (
                <span>No new rows or status changes detected — existing data remains untouched.</span>
              )
            ) : (
              <span>Expected columns: Name, Contact / Phone, Status (optional: Date, Company, Dept, Role, Source)</span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!mergePreview || parsing || totalChanges === 0}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Apply Import</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
