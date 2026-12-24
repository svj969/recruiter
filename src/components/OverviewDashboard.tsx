import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  MoreHorizontal,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  ActiveTab,
  Candidate,
  DailyActivity,
  OpenPosition,
} from '../types';
import {
  computeDailySeries,
  computeDepartmentStats,
  computeKpiSummary,
  computeSourcePerformance,
  countPositionPipeline,
  getInitials,
} from '../utils/analytics';
import { getDeptColor } from '../data/recruitmentData';

interface OverviewDashboardProps {
  candidates: Candidate[];
  allCandidates: Candidate[];
  positions: OpenPosition[];
  activities: DailyActivity[];
  allDepartments: string[];
  selectedDepartment: string;
  onSelectDepartment: (dept: string) => void;
  onOpenCandidate: (candidate: Candidate) => void;
  onAddCandidate: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
  darkMode: boolean;
  userName: string;
  isBlankWorkspace: boolean;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function OverviewDashboard({
  candidates,
  allCandidates,
  positions,
  activities,
  allDepartments,
  selectedDepartment,
  onSelectDepartment,
  onOpenCandidate,
  onAddCandidate,
  onNavigateTab,
  darkMode,
  userName,
  isBlankWorkspace,
}: OverviewDashboardProps) {
  // Default calendar month to the latest candidate date or Dec 2026
  const initialDate = useMemo(() => {
    if (allCandidates.length > 0) {
      const sorted = [...allCandidates].map((c) => c.date).sort().reverse();
      const [y, m, d] = sorted[0].split('-').map(Number);
      if (y && m) return { year: y, month: m - 1, day: d || 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
  }, [allCandidates]);

  const [calYear, setCalYear] = useState(initialDate.year);
  const [calMonth, setCalMonth] = useState(initialDate.month);
  const [selectedIsoDate, setSelectedIsoDate] = useState<string | null>(null);
  const [sourceMetricFilter, setSourceMetricFilter] = useState<'all' | 'scheduled' | 'joining'>('all');

  const kpi = useMemo(
    () => computeKpiSummary(candidates, positions, activities),
    [candidates, positions, activities]
  );
  const sourcePerf = useMemo(
    () => computeSourcePerformance(candidates).slice(0, 5),
    [candidates]
  );
  const deptStats = useMemo(
    () => computeDepartmentStats(allCandidates, positions, allDepartments),
    [allCandidates, positions, allDepartments]
  );
  const dailySeries = useMemo(
    () => computeDailySeries(candidates, activities),
    [candidates, activities]
  );

  // Set of dates (YYYY-MM-DD) that have candidates or scheduled interviews for calendar dots
  const activeDatesSet = useMemo(() => {
    const s = new Set<string>();
    candidates.forEach((c) => s.add(c.date));
    return s;
  }, [candidates]);

  // Build calendar cells
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prevMonthDays = new Date(calYear, calMonth, 0).getDate();
    const cells: Array<{ day: number; iso: string; currentMonth: boolean }> = [];

    for (let i = firstDayOfMonth - 1; i >= 0; i -= 1) {
      const d = prevMonthDays - i;
      const prevM = calMonth === 0 ? 11 : calMonth - 1;
      const prevY = calMonth === 0 ? calYear - 1 : calYear;
      cells.push({
        day: d,
        iso: `${prevY}-${String(prevM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        currentMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({
        day: d,
        iso: `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        currentMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const d = cells.length - (firstDayOfMonth + daysInMonth) + 1;
      const nextM = calMonth === 11 ? 0 : calMonth + 1;
      const nextY = calMonth === 11 ? calYear + 1 : calYear;
      cells.push({
        day: d,
        iso: `${nextY}-${String(nextM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        currentMonth: false,
      });
    }
    return cells;
  }, [calYear, calMonth]);

  // Upcoming Interviews / active list for right column
  const upcomingList = useMemo(() => {
    const base = selectedIsoDate
      ? candidates.filter((c) => c.date === selectedIsoDate)
      : candidates.filter(
          (c) =>
            c.statusGroup === 'Interview Scheduled' ||
            c.statusGroup === 'Shortlisted' ||
            c.statusGroup === 'Joining / Offer'
        );
    return base.slice(0, 5);
  }, [candidates, selectedIsoDate]);

  function stepMonth(delta: number) {
    let nextM = calMonth + delta;
    let nextY = calYear;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setCalMonth(nextM);
    setCalYear(nextY);
  }

  const axisColor = darkMode ? '#94A3B8' : '#64748B';
  const gridColor = darkMode ? '#1E293B' : '#F1F5F9';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
    borderColor: darkMode ? '#334155' : '#E2E8F0',
    color: darkMode ? '#F1F5F9' : '#0F172A',
    borderRadius: '12px',
    fontSize: '12px',
    boxShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.25)',
  };

  // Fresh blank workspace onboarding state for subsequent newly signed-up users
  if (isBlankWorkspace) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto my-8">
        <div className="w-16 h-16 rounded-2xl bg-[#4B45A8]/10 dark:bg-indigo-500/20 text-[#4B45A8] dark:text-indigo-300 flex items-center justify-center mx-auto mb-5">
          <Users className="w-8 h-8" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Welcome, {userName}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-3 leading-relaxed max-w-md mx-auto">
          Your fresh workspace is ready. Start entering your own candidates, open roles, and daily HR activities to bring your charts and KPIs to life.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-8">
          <button
            type="button"
            onClick={onAddCandidate}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white transition-colors cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span className="text-xs font-semibold">Add First Candidate</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('positions')}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
          >
            <FileText className="w-5 h-5 text-[#06B6D4]" />
            <span className="text-xs font-semibold">Create Open Role</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('activities')}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
          >
            <CalendarIcon className="w-5 h-5 text-[#FF8A65]" />
            <span className="text-xs font-semibold">Log Daily Activity</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* ================= CENTER MAIN COLUMN (Image 9 Hiring Statistics) ================= */}
      <div className="xl:col-span-8 space-y-6">
        {/* Top Hero Cards matching Image 9 */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          {/* Featured Indigo Applications Card */}
          <div className="md:col-span-7 relative overflow-hidden rounded-3xl bg-[#4B45A8] text-white p-6 flex flex-col justify-between min-h-[196px]">
            {/* Curved decorative line accents matching Image 9 */}
            <svg
              aria-hidden="true"
              viewBox="0 0 260 220"
              className="pointer-events-none absolute -bottom-10 -right-8 w-56 h-56 opacity-45"
            >
              <circle cx="170" cy="170" r="105" fill="none" stroke="#7BE3F6" strokeWidth="2.5" />
              <circle cx="190" cy="200" r="85" fill="none" stroke="#A5B4FC" strokeWidth="2" />
            </svg>

            <div className="relative z-10 flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('database')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-100 hover:text-white transition-colors cursor-pointer"
              >
                <span>See details</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="relative z-10 mt-6">
              <div className="font-mono-num text-4xl sm:text-5xl font-bold tracking-tight">
                {kpi.totalCandidates}
              </div>
              <div className="text-sm text-indigo-100 mt-1">Applications</div>
            </div>
          </div>

          {/* Right Stacked Pair of KPI Cards */}
          <div className="md:col-span-5 flex flex-col gap-4">
            <button
              type="button"
              onClick={() => onNavigateTab('kpis')}
              className="flex-1 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl px-5 py-4 flex items-center justify-between hover:border-[#4B45A8]/40 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#4B45A8] text-white flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                    {kpi.scheduled}
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Interviews Scheduled
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('positions')}
              className="flex-1 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl px-5 py-4 flex items-center justify-between hover:border-[#06B6D4]/50 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#7BE3F6] text-slate-900 flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                    {kpi.joining + kpi.shortlisted}
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Shortlisted / Joining ({kpi.totalOpenings} open)
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Top Hiring Sources Chart matching Image 9 palette */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Top Hiring Sources
            </h2>
            <div className="flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => setSourceMetricFilter('all')}
                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full bg-[#4B45A8] ${
                    sourceMetricFilter === 'all' ? 'ring-2 ring-offset-1 ring-[#4B45A8]' : 'opacity-60'
                  }`}
                />
                <span>Sourced</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceMetricFilter('scheduled')}
                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full bg-[#7BE3F6] ${
                    sourceMetricFilter === 'scheduled' ? 'ring-2 ring-offset-1 ring-[#06B6D4]' : 'opacity-60'
                  }`}
                />
                <span>Scheduled</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceMetricFilter('joining')}
                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full bg-[#FF8A65] ${
                    sourceMetricFilter === 'joining' ? 'ring-2 ring-offset-1 ring-[#FF8A65]' : 'opacity-60'
                  }`}
                />
                <span>Shortlisted</span>
              </button>
            </div>
          </div>

          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourcePerf} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="channel" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                {(sourceMetricFilter === 'all') && (
                  <>
                    <Bar dataKey="total" name="Sourced" fill="#4B45A8" radius={[6, 6, 0, 0]} maxBarSize={22} />
                    <Bar dataKey="scheduled" name="Scheduled" fill="#7BE3F6" radius={[6, 6, 0, 0]} maxBarSize={22} />
                    <Bar dataKey="joining" name="Shortlisted / Join" fill="#FF8A65" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  </>
                )}
                {sourceMetricFilter === 'scheduled' && (
                  <Bar dataKey="scheduled" name="Scheduled" fill="#7BE3F6" radius={[6, 6, 0, 0]} maxBarSize={32} />
                )}
                {sourceMetricFilter === 'joining' && (
                  <Bar dataKey="joining" name="Shortlisted / Join" fill="#FF8A65" radius={[6, 6, 0, 0]} maxBarSize={32} />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Current Jobs Open Table matching Image 9 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Current Jobs Open
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('positions')}
              className="text-xs font-semibold text-[#4B45A8] dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Manage all
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                  <th className="py-3 px-5 font-semibold">Job Title</th>
                  <th className="py-3 px-4 font-semibold text-center">Applications</th>
                  <th className="py-3 px-4 font-semibold text-center">Open / Filled</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold text-right">Options</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {positions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                      No open roles yet. Add one from the Open Roles tab.
                    </td>
                  </tr>
                ) : (
                  positions.slice(0, 6).map((pos) => {
                    const match = countPositionPipeline(pos, candidates);
                    return (
                      <tr
                        key={pos.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {pos.role}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {pos.company}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono-num font-semibold text-slate-800 dark:text-slate-200">
                          {match.totalMatched}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono-num">
                          <span className="font-bold text-[#4B45A8] dark:text-indigo-300">
                            {Math.max(0, pos.openings - pos.filled)}
                          </span>
                          <span className="text-slate-400"> / {pos.filled} filled</span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                          {pos.department}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onNavigateTab('positions')}
                            aria-label={`Manage ${pos.role}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 cursor-pointer"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Departments Quick-Filter Grid */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Filter by Department
            </h2>
            {selectedDepartment !== 'All' && (
              <button
                type="button"
                onClick={() => onSelectDepartment('All')}
                className="text-xs font-semibold text-[#4B45A8] dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Show all departments
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {deptStats.map((d, idx) => {
              const color = getDeptColor(idx);
              const active = selectedDepartment === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => onSelectDepartment(active ? 'All' : d.key)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#4B45A8] dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40'
                      : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold truncate ${color.soft} ${color.text}`}>
                      {d.label}
                    </span>
                    <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                      {d.total}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-2.5">
                    <span>{d.scheduled + d.joining} active</span>
                    <span>{d.conversionRate}% conv.</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Recruitment Trend */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Daily Sourcing &amp; Activity Volume
            </h2>
            <span className="font-mono-num text-xs text-slate-500">
              {kpi.totalActivities} HR tasks
            </span>
          </div>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="total" name="Candidates" fill="#4B45A8" radius={[5, 5, 0, 0]} />
                <Bar dataKey="activities" name="HR Tasks" fill="#FF8A65" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ================= RIGHT RAIL (Calendar + Upcoming Interviews matching Image 9) ================= */}
      <div className="xl:col-span-4 space-y-6">
        {/* Monthly Calendar Widget */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {MONTH_NAMES[calMonth]}, {calYear}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                aria-label="Previous month"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                aria-label="Next month"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100/80 dark:bg-slate-800/70 rounded-xl py-2 mb-2">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={`${d}-${i}`}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {calendarDays.map((cell) => {
              const hasEvent = activeDatesSet.has(cell.iso);
              const isSelected = selectedIsoDate === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedIsoDate(isSelected ? null : cell.iso)}
                  className={`relative h-9 rounded-xl font-mono-num flex flex-col items-center justify-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#6C72C9] text-white font-bold shadow-sm'
                      : cell.currentMonth
                        ? 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        : 'text-slate-300 dark:text-slate-600'
                  }`}
                >
                  <span>{cell.day}</span>
                  {hasEvent && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                        isSelected ? 'bg-[#7BE3F6]' : 'bg-[#4B45A8] dark:bg-indigo-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {selectedIsoDate && (
            <button
              type="button"
              onClick={() => setSelectedIsoDate(null)}
              className="mt-3 w-full text-center text-[11px] font-semibold text-[#4B45A8] dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Show upcoming across all dates
            </button>
          )}
        </div>

        {/* Upcoming Interviews Card List (NO photos — clean initials circles!) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {selectedIsoDate ? `Entries on ${selectedIsoDate}` : 'Upcoming Interviews'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('database')}
              className="text-xs font-semibold text-[#4B45A8] dark:text-indigo-400 hover:underline cursor-pointer"
            >
              All
            </button>
          </div>

          <div className="space-y-3">
            {upcomingList.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                No scheduled candidates found for this selection.
              </p>
            ) : (
              upcomingList.map((cand, idx) => {
                const avatarTone =
                  idx % 3 === 0
                    ? 'bg-[#4B45A8] text-white'
                    : idx % 3 === 1
                      ? 'bg-[#7BE3F6] text-slate-900'
                      : 'bg-[#FF8A65] text-white';
                return (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => onOpenCandidate(cand)}
                    className="w-full p-3.5 rounded-2xl bg-[#F6F7FC] dark:bg-slate-800/70 hover:bg-indigo-50/80 dark:hover:bg-slate-800 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full font-display text-xs font-bold flex items-center justify-center shrink-0 ${avatarTone}`}
                      >
                        {getInitials(cand.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {cand.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {cand.role}
                        </div>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 text-[11px] font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                      <Clock className="w-3 h-3" />
                      <span>
                        {cand.interviewDate === '-' || cand.interviewDate === '—'
                          ? cand.dateLabel.slice(0, 5)
                          : cand.interviewDate.slice(0, 10)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
