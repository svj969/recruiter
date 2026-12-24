import { useMemo, useState, type FormEvent } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { Candidate, CustomOptionLists, OpenPosition } from '../types';
import { countPositionPipeline } from '../utils/analytics';
import { CustomSelectWithAdd } from './CustomSelectWithAdd';

interface PositionsViewProps {
  positions: OpenPosition[];
  candidates: Candidate[];
  selectedDepartment: string;
  onAddPosition: (pos: OpenPosition) => void;
  onUpdatePosition: (pos: OpenPosition) => void;
  onDeletePosition: (id: string) => void;
  options: CustomOptionLists;
  onAddCompany: (val: string) => void;
  onAddDepartment: (val: string) => void;
}

export function PositionsView({
  positions,
  candidates,
  selectedDepartment,
  onAddPosition,
  onUpdatePosition,
  onDeletePosition,
  options,
  onAddCompany,
  onAddDepartment,
}: PositionsViewProps) {
  const [showAddForm, setShowAddForm] = useState(positions.length === 0);
  const [company, setCompany] = useState(options.companies.find((c) => c !== 'Shared') || options.companies[0] || 'My Company');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState(options.departments[0] || 'Operations');
  const [openings, setOpenings] = useState(1);
  const [experience, setExperience] = useState('Fresher - Experience');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Normal'>('High');
  const [notes, setNotes] = useState('');

  const filteredPositions = useMemo(
    () =>
      selectedDepartment === 'All'
        ? positions
        : positions.filter((p) => p.department === selectedDepartment),
    [positions, selectedDepartment]
  );

  // Dynamically group by company name so new user-added companies render nicely
  const groupedByCompany = useMemo(() => {
    const map = new Map<string, OpenPosition[]>();
    filteredPositions.forEach((pos) => {
      const list = map.get(pos.company) || [];
      list.push(pos);
      map.set(pos.company, list);
    });
    return Array.from(map.entries());
  }, [filteredPositions]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!role.trim()) return;
    onAddPosition({
      id: `pos-${Date.now()}`,
      company: company || 'My Company',
      role: role.trim(),
      department: department || 'General',
      openings: Math.max(1, openings),
      filled: 0,
      experience: experience.trim() || 'Not specified',
      priority,
      notes: notes.trim(),
    });
    setRole('');
    setOpenings(1);
    setNotes('');
    setShowAddForm(false);
  }

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Open Roles &amp; Requisitions
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track headcount across companies and match live candidates automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showAddForm ? 'Close Form' : 'Add Open Role'}</span>
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Company
              </label>
              <CustomSelectWithAdd
                value={company}
                onChange={setCompany}
                options={options.companies}
                onAddOption={onAddCompany}
                ariaLabel="Company"
                placeholder="New company..."
                size="sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Role Title *
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Line Supervisor"
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Department
              </label>
              <CustomSelectWithAdd
                value={department}
                onChange={setDepartment}
                options={options.departments}
                onAddOption={onAddDepartment}
                ariaLabel="Department"
                placeholder="New department..."
                size="sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Openings
                </label>
                <input
                  type="number"
                  min={1}
                  value={openings}
                  onChange={(e) => setOpenings(Number(e.target.value) || 1)}
                  className="w-full px-3 py-1.5 text-xs font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'High' | 'Medium' | 'Normal')}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Normal">Normal</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <input
              type="text"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="Experience requirement (e.g. Fresher - Experience)"
              className="sm:col-span-4 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional role notes (shift, skills, salary range)..."
              className="sm:col-span-6 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="sm:col-span-2 py-2 text-xs font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white cursor-pointer"
            >
              Save Role
            </button>
          </div>
        </form>
      )}

      {groupedByCompany.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No open roles added yet. Use the form above to add your first open position.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {groupedByCompany.map(([companyName, list], idx) => {
            const totalReq = list.reduce((s, p) => s + p.openings, 0);
            const totalFilled = list.reduce((s, p) => s + p.filled, 0);
            const remaining = Math.max(0, totalReq - totalFilled);
            const headerBg =
              idx % 2 === 0
                ? 'bg-[#4B45A8] text-white'
                : 'bg-[#0891B2] text-white';

            return (
              <div
                key={companyName}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden"
              >
                <div className={`${headerBg} px-5 py-3.5 flex items-center justify-between`}>
                  <div>
                    <h2 className="font-display text-base font-bold">{companyName}</h2>
                    <p className="text-[11px] opacity-85">Open Role Requisitions</p>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="text-2xl font-bold leading-none">{remaining}</div>
                    <div className="text-[11px] opacity-85 mt-0.5">open of {totalReq}</div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <th className="py-2.5 px-4">Role</th>
                        <th className="py-2.5 px-3 text-center">Open / Filled</th>
                        <th className="py-2.5 px-3 text-center">Pipeline</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {list.map((pos) => {
                        const pipe = countPositionPipeline(pos, candidates);
                        const rem = Math.max(0, pos.openings - pos.filled);
                        const pct = pos.openings > 0 ? Math.round((pos.filled / pos.openings) * 100) : 0;

                        return (
                          <tr key={pos.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-sm text-slate-900 dark:text-white">
                                {pos.role}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {pos.department} · {pos.experience}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <div className="font-mono-num text-xs">
                                <span className="font-bold text-slate-900 dark:text-white">{rem}</span>
                                <span className="text-slate-400"> / {pos.filled} filled</span>
                              </div>
                              <div className="w-16 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mt-1 overflow-hidden">
                                <div className="h-full bg-[#4B45A8] dark:bg-indigo-400" style={{ width: `${pct}%` }} />
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center font-mono-num">
                              <div className="font-semibold text-[#4B45A8] dark:text-indigo-300">
                                {pipe.activeCount} active
                              </div>
                              <div className="text-[10px] text-slate-500">{pipe.totalMatched} matched</div>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdatePosition({
                                      ...pos,
                                      filled: Math.min(pos.openings, pos.filled + 1),
                                    })
                                  }
                                  disabled={pos.filled >= pos.openings}
                                  className="px-2 py-1 text-[11px] font-semibold rounded-lg border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
                                >
                                  + Fill
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdatePosition({
                                      ...pos,
                                      openings: Math.max(pos.filled, Math.max(1, pos.openings - 1)),
                                    })
                                  }
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onUpdatePosition({ ...pos, openings: pos.openings + 1 })}
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeletePosition(pos.id)}
                                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
