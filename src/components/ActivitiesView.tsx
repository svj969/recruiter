import { useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckSquare, Plus, Search, Square, Trash2 } from 'lucide-react';
import type { CustomOptionLists, DailyActivity } from '../types';
import { computeActivityBreakdown } from '../utils/analytics';
import { CustomSelectWithAdd } from './CustomSelectWithAdd';

interface ActivitiesViewProps {
  activities: DailyActivity[];
  onAddActivity: (act: DailyActivity) => void;
  onToggleActivity: (id: string) => void;
  onDeleteActivity: (id: string) => void;
  darkMode: boolean;
  userName: string;
  options: CustomOptionLists;
  onAddCategory: (val: string) => void;
  onAddCompany: (val: string) => void;
}

function parseManualDateToIso(raw: string): string | null {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dm = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (dm) {
    const day = dm[1].padStart(2, '0');
    const month = dm[2].padStart(2, '0');
    return `${dm[3]}-${month}-${day}`;
  }
  return null;
}

function isoToLabel(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function ActivitiesView({
  activities,
  onAddActivity,
  onToggleActivity,
  onDeleteActivity,
  darkMode,
  userName,
  options,
  onAddCategory,
  onAddCompany,
}: ActivitiesViewProps) {
  // Entry form state (supports BOTH manual text date typing & calendar date picking!)
  const [newDateIso, setNewDateIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualDateText, setManualDateText] = useState(() =>
    isoToLabel(new Date().toISOString().slice(0, 10))
  );
  const [newCategory, setNewCategory] = useState(options.activityCategories[0] || 'Sourcing');
  const [newCompany, setNewCompany] = useState(options.companies[0] || 'Shared');
  const [newTask, setNewTask] = useState('');
  const [dateError, setDateError] = useState('');

  // Filter state
  const [filterDate, setFilterDate] = useState(''); // '' = none selected -> show ONLY latest entry!
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterCompany, setFilterCompany] = useState('All');
  const [filterSearch, setFilterSearch] = useState('');

  const latestDate = useMemo(() => {
    if (activities.length === 0) return null;
    return Array.from(new Set(activities.map((a) => a.date))).sort().reverse()[0];
  }, [activities]);

  const isAnyFilterActive =
    Boolean(filterDate) ||
    filterCategory !== 'All' ||
    filterCompany !== 'All' ||
    filterSearch.trim().length > 0;

  // CRITICAL Requirement #7:
  // If no filter is active, show ONLY the LAST (most recent) entry date group!
  const visibleActivities = useMemo(() => {
    if (!isAnyFilterActive) {
      return latestDate ? activities.filter((a) => a.date === latestDate) : [];
    }
    const q = filterSearch.trim().toLowerCase();
    return activities.filter((a) => {
      if (filterDate && a.date !== filterDate) return false;
      if (filterCategory !== 'All' && a.category !== filterCategory) return false;
      if (filterCompany !== 'All' && a.company !== filterCompany) return false;
      if (q) {
        const hay = `${a.task} ${a.category} ${a.company} ${a.dateLabel} ${a.owner}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, isAnyFilterActive, latestDate, filterDate, filterCategory, filterCompany, filterSearch]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, DailyActivity[]>();
    visibleActivities.forEach((a) => {
      const list = map.get(a.date) || [];
      list.push(a);
      map.set(a.date, list);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [visibleActivities]);

  const uniqueDates = useMemo(
    () => Array.from(new Set(activities.map((a) => a.date))).sort().reverse(),
    [activities]
  );

  const breakdown = useMemo(() => computeActivityBreakdown(activities), [activities]);

  function handleCalendarChange(val: string) {
    setNewDateIso(val);
    setManualDateText(isoToLabel(val));
    setDateError('');
  }

  function handleManualDateChange(val: string) {
    setManualDateText(val);
    const parsed = parseManualDateToIso(val);
    if (parsed) {
      setNewDateIso(parsed);
      setDateError('');
    }
  }

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!newTask.trim()) return;
    const parsed = parseManualDateToIso(manualDateText) || newDateIso;
    if (!parsed) {
      setDateError('Enter a valid date (DD.MM.YYYY or YYYY-MM-DD).');
      return;
    }
    setDateError('');
    onAddActivity({
      id: `act-${Date.now()}`,
      date: parsed,
      dateLabel: isoToLabel(parsed),
      task: newTask.trim(),
      category: newCategory || 'General',
      company: newCompany || 'Shared',
      owner: userName,
      completed: false,
    });
    setNewTask('');
  }

  return (
    <div className="space-y-5">
      {/* Add Daily Activity Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Day-to-Day HR Activities
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Type or pick any date (even if logging yesterday&apos;s work). Use + beside Category or Company to add new options.
          </p>
        </div>

        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* Manual date text input + Calendar picker */}
            <div className="md:col-span-4 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Type Date (DD.MM.YYYY)
                </label>
                <input
                  type="text"
                  value={manualDateText}
                  onChange={(e) => handleManualDateChange(e.target.value)}
                  placeholder="19.12.2026"
                  className="w-full px-3 py-1.5 text-xs font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Or Pick Date
                </label>
                <input
                  type="date"
                  value={newDateIso}
                  onChange={(e) => handleCalendarChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Category
              </label>
              <CustomSelectWithAdd
                value={newCategory}
                onChange={setNewCategory}
                options={options.activityCategories}
                onAddOption={onAddCategory}
                ariaLabel="Activity Category"
                placeholder="New category..."
                size="sm"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Company
              </label>
              <CustomSelectWithAdd
                value={newCompany}
                onChange={setNewCompany}
                options={options.companies}
                onAddOption={onAddCompany}
                ariaLabel="Company"
                placeholder="New company..."
                size="sm"
              />
            </div>
          </div>

          {dateError && (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">{dateError}</p>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Describe the activity completed or planned..."
              className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Activity</span>
            </button>
          </div>
        </form>
      </div>

      {/* Filter Bar — Search, Specific Date, Category, Company */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
              placeholder="Search activities..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950"
            />
          </div>

          <select
            aria-label="Filter by specific date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="">Latest Entry Only</option>
            {uniqueDates.map((d) => (
              <option key={d} value={d}>
                {isoToLabel(d)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="All">All Categories</option>
            {options.activityCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by company"
            value={filterCompany}
            onChange={(e) => setFilterCompany(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="All">All Companies</option>
            {options.companies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {isAnyFilterActive
            ? `Filtered view: showing ${visibleActivities.length} matching activity record(s).`
            : latestDate
              ? `Showing only the most recent entry date (${isoToLabel(latestDate)}). Earlier dates (${uniqueDates.length - 1} hidden) can be viewed using the filter options above.`
              : 'No activities logged yet. Add your first daily activity above.'}
        </p>
      </div>

      {/* Category Distribution Chart */}
      {activities.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
            Overall Activity Mix by Category
          </h2>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1E293B' : '#F1F5F9'} vertical={false} />
                <XAxis dataKey="category" tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
                    borderColor: darkMode ? '#334155' : '#E2E8F0',
                    color: darkMode ? '#F1F5F9' : '#0F172A',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Tasks" fill="#4B45A8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Activity Date Groups — ONLY latest entry shown when unfiltered */}
      <div className="space-y-4">
        {groupedByDate.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No activities match your current selection.
          </div>
        ) : (
          groupedByDate.map(([date, list]) => {
            const doneCount = list.filter((a) => a.completed).length;
            return (
              <div
                key={date}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden"
              >
                <div className="bg-[#4B45A8]/8 dark:bg-indigo-950/40 border-b border-slate-100 dark:border-slate-800 px-5 py-3 flex items-center justify-between">
                  <div className="font-display font-bold text-sm text-[#4B45A8] dark:text-indigo-200">
                    {list[0].dateLabel} · Daily Activities
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-slate-600 dark:text-indigo-300">
                    {doneCount}/{list.length} done
                  </span>
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {list.map((act) => (
                    <li
                      key={act.id}
                      className="px-5 py-3 flex items-start gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleActivity(act.id)}
                        aria-label={act.completed ? 'Mark incomplete' : 'Mark complete'}
                        className="mt-0.5 text-slate-400 hover:text-emerald-600 cursor-pointer shrink-0"
                      >
                        {act.completed ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                          {act.task}
                        </p>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {act.category} · {act.company} · {act.owner}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(act.id)}
                        aria-label="Delete activity"
                        className="p-1 text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
