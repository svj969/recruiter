import { useMemo, useState } from 'react';
import { Calendar, Download, FileSpreadsheet, FileText, Printer, X } from 'lucide-react';
import type { Candidate, DailyActivity, OpenPosition } from '../types';
import { computeKpiSummary } from '../utils/analytics';
import { exportCsv, exportReportExcelWorkbook } from '../utils/exportReports';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  allCandidates: Candidate[];
  positions: OpenPosition[];
  allActivities: DailyActivity[];
  allDepartments: string[];
  onNotify: (msg: string) => void;
}

export function ExportModal({
  open,
  onClose,
  allCandidates,
  positions,
  allActivities,
  allDepartments,
  onNotify,
}: ExportModalProps) {
  const [rangeMode, setRangeMode] = useState<'range' | 'month' | 'all'>('range');
  const [fromDate, setFromDate] = useState('2026-12-07');
  const [toDate, setToDate] = useState('2026-12-17');
  const [selectedMonth, setSelectedMonth] = useState('2026-12');

  const { scopedCandidates, scopedActivities, scopeLabel } = useMemo(() => {
    if (rangeMode === 'all') {
      return {
        scopedCandidates: allCandidates,
        scopedActivities: allActivities,
        scopeLabel: 'All Recorded Dates',
      };
    }
    if (rangeMode === 'month') {
      const c = allCandidates.filter((item) => item.date.startsWith(selectedMonth));
      const a = allActivities.filter((item) => item.date.startsWith(selectedMonth));
      const [y, m] = selectedMonth.split('-');
      const names = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      return {
        scopedCandidates: c,
        scopedActivities: a,
        scopeLabel: `${names[Number(m)] || m} ${y}`,
      };
    }
    const start = fromDate <= toDate ? fromDate : toDate;
    const end = fromDate <= toDate ? toDate : fromDate;
    return {
      scopedCandidates: allCandidates.filter((item) => item.date >= start && item.date <= end),
      scopedActivities: allActivities.filter((item) => item.date >= start && item.date <= end),
      scopeLabel: `${start} to ${end}`,
    };
  }, [rangeMode, fromDate, toDate, selectedMonth, allCandidates, allActivities]);

  const kpi = useMemo(
    () => computeKpiSummary(scopedCandidates, positions, scopedActivities),
    [scopedCandidates, positions, scopedActivities]
  );

  if (!open) return null;

  function handleExportExcel() {
    exportReportExcelWorkbook(
      scopedCandidates,
      positions,
      scopedActivities,
      scopeLabel,
      allDepartments
    );
    onNotify(`Downloaded Excel report for ${scopeLabel}.`);
    onClose();
  }

  function handleExportCandidatesCsv() {
    if (scopedCandidates.length === 0) {
      onNotify('No candidate records found in the selected date range.');
      return;
    }
    exportCsv(
      scopedCandidates.map((c) => ({
        Date: c.dateLabel,
        SNo: c.sNo,
        Name: c.name,
        Contact: c.contactNo,
        Company: c.company,
        Department: c.department,
        Role: c.role,
        Experience: c.overallExp,
        Location: c.location,
        PreviousCTC: c.previousCtc,
        ECTC: c.ectc,
        InterviewDate: c.interviewDate,
        Status: c.status,
        StatusGroup: c.statusGroup,
        Source: c.sourceChannel,
        Recruiter: c.recruiter,
        Feedback: c.feedback,
      })),
      `Recruiter_Candidates_${rangeMode === 'month' ? selectedMonth : 'range'}`,
      ['Contact']
    );
    onNotify(`Exported ${scopedCandidates.length} candidates to clean UTF-8 CSV.`);
    onClose();
  }

  function handleExportActivitiesCsv() {
    if (scopedActivities.length === 0) {
      onNotify('No HR activities found in the selected date range.');
      return;
    }
    exportCsv(
      scopedActivities.map((a) => ({
        Date: a.dateLabel,
        Category: a.category,
        Company: a.company,
        Activity: a.task,
        Owner: a.owner,
        Completed: a.completed ? 'Yes' : 'Pending',
      })),
      `Recruiter_Activities_${rangeMode === 'month' ? selectedMonth : 'range'}`
    );
    onNotify(`Exported ${scopedActivities.length} HR activities to clean UTF-8 CSV.`);
    onClose();
  }

  function handlePrintReport() {
    onClose();
    setTimeout(() => {
      window.print();
    }, 150);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]">
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Get Report"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#4B45A8] text-white">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-[#7BE3F6]" />
            <div>
              <h2 className="font-display text-base font-bold">Get Report</h2>
              <p className="text-xs text-indigo-100 mt-0.5">
                Choose a custom date range or month to export
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="p-1.5 rounded-xl text-indigo-100 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Range Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setRangeMode('range')}
              className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                rangeMode === 'range'
                  ? 'bg-white dark:bg-slate-900 text-[#4B45A8] dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Date Range
            </button>
            <button
              type="button"
              onClick={() => setRangeMode('month')}
              className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                rangeMode === 'month'
                  ? 'bg-white dark:bg-slate-900 text-[#4B45A8] dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              By Month
            </button>
            <button
              type="button"
              onClick={() => setRangeMode('all')}
              className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                rangeMode === 'all'
                  ? 'bg-white dark:bg-slate-900 text-[#4B45A8] dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All Dates
            </button>
          </div>

          {/* Date Range Picker */}
          {rangeMode === 'range' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {/* Month Picker */}
          {rangeMode === 'month' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Select Month
              </label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          )}

          {/* KPI Preview */}
          <div className="grid grid-cols-4 gap-3 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-center">
            <div>
              <div className="font-mono-num text-lg font-bold text-[#4B45A8] dark:text-indigo-300">
                {kpi.totalCandidates}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Applicants</div>
            </div>
            <div>
              <div className="font-mono-num text-lg font-bold text-cyan-600 dark:text-cyan-400">
                {kpi.scheduled}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Scheduled</div>
            </div>
            <div>
              <div className="font-mono-num text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {kpi.joining + kpi.shortlisted}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Offer / Short.</div>
            </div>
            <div>
              <div className="font-mono-num text-lg font-bold text-[#FF8A65]">
                {kpi.totalActivities}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">HR Tasks</div>
            </div>
          </div>

          {/* Export Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleExportExcel}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-5 h-5" />
                <div className="text-left">
                  <div className="text-sm font-semibold">Download Excel Workbook (.xlsx)</div>
                  <div className="text-[11px] text-indigo-100">
                    Clean 4-tab Excel · {scopeLabel}
                  </div>
                </div>
              </div>
              <Download className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportCandidatesCsv}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                <FileText className="w-4 h-4 text-slate-500" />
                <span>Candidates CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportActivitiesCsv}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                <FileText className="w-4 h-4 text-slate-500" />
                <span>Activities CSV</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrintReport}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF Report</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
