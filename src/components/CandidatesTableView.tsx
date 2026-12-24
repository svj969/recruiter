import { useMemo, useState } from 'react';
import { ArrowUpDown, Plus, Search } from 'lucide-react';
import type {
  Candidate,
  CandidateStatusGroup,
  ColorFlag,
  CustomOptionLists,
} from '../types';
import { CustomSelectWithAdd } from './CustomSelectWithAdd';

interface CandidatesTableViewProps {
  candidates: Candidate[];
  allDates: string[];
  search: string;
  onSearchChange: (val: string) => void;
  selectedDate: string;
  selectedStatusGroup: CandidateStatusGroup | 'All';
  selectedDepartment: string;
  onDateChange: (val: string) => void;
  onStatusGroupChange: (val: CandidateStatusGroup | 'All') => void;
  onDepartmentChange: (val: string) => void;
  onOpenCandidate: (cand: Candidate) => void;
  onAddCandidate: () => void;
  onQuickStatusChange: (id: string, newStatus: string) => void;
  options: CustomOptionLists;
  onAddDepartment: (val: string) => void;
  onAddStatus: (val: string) => void;
}

const STATUS_GROUPS: Array<CandidateStatusGroup | 'All'> = [
  'All',
  'Joining / Offer',
  'Shortlisted',
  'Interview Scheduled',
  'Pending Confirmation',
  'RNR / No Answer',
  'Salary / Location Issue',
  'Not Relevant / Declined',
];

function flagBg(flag: ColorFlag): string {
  if (flag === 'green') return 'bg-emerald-500';
  if (flag === 'amber') return 'bg-amber-400';
  if (flag === 'orange') return 'bg-orange-500';
  if (flag === 'red') return 'bg-red-500';
  return 'bg-transparent';
}

function statusTextColor(group: CandidateStatusGroup): string {
  if (group === 'Joining / Offer') return 'text-emerald-700 dark:text-emerald-400';
  if (group === 'Shortlisted') return 'text-cyan-700 dark:text-cyan-400';
  if (group === 'Interview Scheduled') return 'text-[#4B45A8] dark:text-indigo-400';
  if (group === 'Pending Confirmation') return 'text-amber-700 dark:text-amber-400';
  if (group === 'Salary / Location Issue') return 'text-orange-700 dark:text-orange-400';
  if (group === 'Not Relevant / Declined') return 'text-red-700 dark:text-red-400';
  return 'text-slate-600 dark:text-slate-400';
}

export function CandidatesTableView({
  candidates,
  allDates,
  search,
  onSearchChange,
  selectedDate,
  selectedStatusGroup,
  selectedDepartment,
  onDateChange,
  onStatusGroupChange,
  onDepartmentChange,
  onOpenCandidate,
  onAddCandidate,
  onQuickStatusChange,
  options,
  onAddDepartment,
  onAddStatus,
}: CandidatesTableViewProps) {
  const [sortField, setSortField] = useState<'date' | 'name' | 'department' | 'stageProgress'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const sorted = useMemo(() => {
    const copy = [...candidates];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') {
        cmp = a.date.localeCompare(b.date) || a.sNo - b.sNo;
      } else if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortField === 'department') {
        cmp = a.department.localeCompare(b.department);
      } else {
        cmp = a.stageProgress - b.stageProgress;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [candidates, sortField, sortDir]);

  function toggleSort(field: typeof sortField) {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'name' || field === 'department' ? 'asc' : 'desc');
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar: Search + Date + Department (+ add) + Status Filter — NO Reset button */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by candidate name, phone, role, location, feedback..."
              aria-label="Search candidates"
              className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/25"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
              {sorted.length} records
            </span>
            <button
              type="button"
              onClick={onAddCandidate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Candidate</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <select
            aria-label="Filter by date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
          >
            <option value="All">All Dates</option>
            {allDates.map((d) => {
              const parts = d.split('-');
              return (
                <option key={d} value={d}>
                  {parts[2]}.{parts[1]}.{parts[0]}
                </option>
              );
            })}
          </select>

          <CustomSelectWithAdd
            value={selectedDepartment}
            onChange={onDepartmentChange}
            options={options.departments}
            onAddOption={onAddDepartment}
            includeAllOption
            allLabel="All Departments"
            ariaLabel="Department"
            placeholder="New department..."
            size="sm"
          />

          <select
            aria-label="Filter by status group"
            value={selectedStatusGroup}
            onChange={(e) => onStatusGroupChange(e.target.value as CandidateStatusGroup | 'All')}
            className="px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
          >
            {STATUS_GROUPS.map((sg) => (
              <option key={sg} value={sg}>
                {sg === 'All' ? 'All Status Groups' : sg}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 ml-auto">
            <span>Add status:</span>
            <CustomSelectWithAdd
              value={options.statuses[0] || ''}
              onChange={() => {}}
              options={options.statuses}
              onAddOption={onAddStatus}
              ariaLabel="Status"
              placeholder="New status..."
              size="sm"
              className="max-w-[165px]"
            />
          </div>
        </div>
      </div>

      {/* Data Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[1060px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-2 w-2" aria-label="Flag" />
                <th className="py-3 px-2.5 whitespace-nowrap">
                  <button type="button" onClick={() => toggleSort('date')} className="inline-flex items-center gap-1 cursor-pointer">
                    <span>Date</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2 whitespace-nowrap">
                  <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 cursor-pointer">
                    <span>Candidate</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2 whitespace-nowrap">Contact</th>
                <th className="py-3 px-2 whitespace-nowrap">
                  <button type="button" onClick={() => toggleSort('department')} className="inline-flex items-center gap-1 cursor-pointer">
                    <span>Dept · Company</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2 whitespace-nowrap">Role</th>
                <th className="py-3 px-2 whitespace-nowrap">Experience</th>
                <th className="py-3 px-2 whitespace-nowrap">Location</th>
                <th className="py-3 px-2 whitespace-nowrap">Prev / ECTC</th>
                <th className="py-3 px-2 whitespace-nowrap">Interview Date</th>
                <th className="py-3 px-2 whitespace-nowrap">
                  <button type="button" onClick={() => toggleSort('stageProgress')} className="inline-flex items-center gap-1 cursor-pointer">
                    <span>Status</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-2 whitespace-nowrap">Source</th>
                <th className="py-3 px-3 whitespace-nowrap">Feedback</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No candidate records found. Click Add Candidate to enter your first record.
                  </td>
                </tr>
              ) : (
                sorted.map((c) => {
                  const statusOpts = options.statuses.includes(c.status)
                    ? options.statuses
                    : [c.status, ...options.statuses];
                  return (
                    <tr
                      key={c.id}
                      onClick={() => onOpenCandidate(c)}
                      className="hover:bg-indigo-50/40 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                    >
                      <td className="p-0 w-1.5">
                        <div className={`w-1.5 h-full min-h-[42px] ${flagBg(c.colorFlag)}`} />
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-num text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {c.dateLabel}
                      </td>
                      <td className="py-2.5 px-2 font-semibold text-slate-900 dark:text-white whitespace-nowrap max-w-[165px] truncate">
                        {c.name}
                      </td>
                      <td className="py-2.5 px-2 font-mono-num text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {c.contactNo}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{c.department}</span>
                        <span aria-hidden="true" className="mx-1 text-slate-400">|</span>
                        <span>{c.company}</span>
                      </td>
                      <td className="py-2.5 px-2 text-slate-700 dark:text-slate-200 max-w-[155px] truncate">
                        {c.role}
                      </td>
                      <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300 max-w-[140px] truncate">
                        {c.overallExp}
                      </td>
                      <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300 max-w-[125px] truncate">
                        {c.location}
                      </td>
                      <td className="py-2.5 px-2 font-mono-num text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {c.previousCtc} / {c.ectc}
                      </td>
                      <td className="py-2.5 px-2 font-mono-num text-[11px] text-slate-600 dark:text-slate-300 max-w-[120px] truncate">
                        {c.interviewDate}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Status for ${c.name}`}
                          value={c.status}
                          onChange={(e) => onQuickStatusChange(c.id, e.target.value)}
                          className={`text-[11px] font-semibold bg-transparent border border-transparent hover:border-slate-300 dark:hover:border-slate-600 rounded px-1 py-0.5 cursor-pointer max-w-[145px] truncate ${statusTextColor(
                            c.statusGroup
                          )}`}
                        >
                          {statusOpts.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-2 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {c.sourceChannel}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-600 dark:text-slate-300 max-w-[190px] truncate">
                        {c.feedback}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
