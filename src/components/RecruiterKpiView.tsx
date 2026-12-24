import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Candidate, DailyActivity, OpenPosition } from '../types';
import {
  computeKpiSummary,
  computeRecruiterKpis,
  computeSourcePerformance,
} from '../utils/analytics';

interface RecruiterKpiViewProps {
  candidates: Candidate[];
  positions: OpenPosition[];
  activities: DailyActivity[];
  darkMode: boolean;
}

export function RecruiterKpiView({
  candidates,
  positions,
  activities,
  darkMode,
}: RecruiterKpiViewProps) {
  const kpi = useMemo(
    () => computeKpiSummary(candidates, positions, activities),
    [candidates, positions, activities]
  );
  const recruiterRows = useMemo(() => computeRecruiterKpis(candidates), [candidates]);
  const channelRows = useMemo(() => computeSourcePerformance(candidates), [candidates]);

  const funnelData = [
    { stage: 'Sourced', value: kpi.totalCandidates, fill: '#94A3B8' },
    { stage: 'Contacted', value: kpi.totalCandidates - kpi.rnr, fill: '#7BE3F6' },
    { stage: 'Scheduled+', value: kpi.scheduled + kpi.shortlisted + kpi.joining, fill: '#4B45A8' },
    { stage: 'Call Letter / Att.', value: kpi.attended + kpi.callLetters, fill: '#06B6D4' },
    { stage: 'Offer / Joining', value: kpi.joining, fill: '#10B981' },
  ];

  const dropOffData = [
    { reason: 'RNR / Unreachable', count: kpi.rnr, fill: '#94A3B8' },
    { reason: 'Salary / Location', count: kpi.salaryOrLoc, fill: '#FF8A65' },
    { reason: 'Not Relevant / Declined', count: kpi.declined, fill: '#EF4444' },
  ];

  const axisColor = darkMode ? '#94A3B8' : '#64748B';
  const gridColor = darkMode ? '#1E293B' : '#F1F5F9';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
    borderColor: darkMode ? '#334155' : '#E2E8F0',
    color: darkMode ? '#F1F5F9' : '#0F172A',
    borderRadius: '12px',
    fontSize: '12px',
  };

  const avgTasksPerDay = useMemo(() => {
    const days = new Set(activities.map((a) => a.date)).size;
    return days > 0 ? (activities.length / days).toFixed(1) : '0';
  }, [activities]);

  const kpiCards = [
    {
      label: 'Interview Conversion',
      value: `${kpi.scheduleRate}%`,
      target: 'Target: 35%',
      positive: kpi.scheduleRate >= 35,
    },
    {
      label: 'Candidate Reach Rate',
      value: `${kpi.responseRate}%`,
      target: 'Target: 65%',
      positive: kpi.responseRate >= 65,
    },
    {
      label: 'RNR / No Answer',
      value: `${kpi.rnrRate}%`,
      target: 'Target: <= 35%',
      positive: kpi.rnrRate <= 35,
    },
    {
      label: 'Daily Activity Velocity',
      value: avgTasksPerDay,
      target: `${kpi.totalActivities} logged`,
      positive: kpi.activityCompletionPct >= 80,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5"
          >
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {card.label}
            </div>
            <div className="font-mono-num text-3xl font-bold text-slate-900 dark:text-white mt-2">
              {card.value}
            </div>
            <div className="flex items-center justify-between text-[11px] mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">{card.target}</span>
              <span
                className={
                  card.positive
                    ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                    : 'font-semibold text-[#FF8A65]'
                }
              >
                {card.positive ? 'On Track' : 'Needs Focus'}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">
            Conversion Funnel
          </h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fill: axisColor, fontSize: 11 }} allowDecimals={false} axisLine={false} tickLine={false} />
                <YAxis dataKey="stage" type="category" width={115} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" name="Candidates" radius={[0, 6, 6, 0]}>
                  {funnelData.map((e) => (
                    <Cell key={e.stage} fill={e.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">
            Drop-off Breakdown
          </h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dropOffData} margin={{ top: 12, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="reason" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} allowDecimals={false} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Candidates" radius={[6, 6, 0, 0]}>
                  {dropOffData.map((e) => (
                    <Cell key={e.reason} fill={e.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Recruiter &amp; Referral Scorecard
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-5">Recruiter / Referrer</th>
                <th className="py-2.5 px-3 text-right">Sourced</th>
                <th className="py-2.5 px-3 text-right">Contacted</th>
                <th className="py-2.5 px-3 text-right">Scheduled+</th>
                <th className="py-2.5 px-3 text-right">Shortlisted / Join</th>
                <th className="py-2.5 px-3 text-right">Conv. Rate</th>
                <th className="py-2.5 px-3 text-right">RNR Rate</th>
                <th className="py-2.5 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recruiterRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Add candidate records to generate automated recruiter KPIs.
                  </td>
                </tr>
              ) : (
                recruiterRows.map((row) => (
                  <tr key={row.recruiter} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-5 font-semibold text-slate-900 dark:text-white">{row.recruiter}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{row.sourced}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{row.contacted}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#4B45A8] dark:text-indigo-400">{row.scheduled}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">{row.joining}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-bold">{row.scheduleRate}%</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-500">{row.rnrRate}%</td>
                    <td className="py-2.5 px-5 font-semibold">
                      <span
                        className={
                          row.scoreLabel === 'Exceeding Target'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : row.scoreLabel === 'On Track'
                              ? 'text-[#4B45A8] dark:text-indigo-400'
                              : 'text-[#FF8A65]'
                        }
                      >
                        {row.scoreLabel}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Channel Efficiency
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-5">Source Channel</th>
                <th className="py-2.5 px-3 text-right">Total</th>
                <th className="py-2.5 px-3 text-right">Scheduled</th>
                <th className="py-2.5 px-3 text-right">Shortlisted / Join</th>
                <th className="py-2.5 px-3 text-right">RNR</th>
                <th className="py-2.5 px-5 text-right">Active Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {channelRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No channel data yet.
                  </td>
                </tr>
              ) : (
                channelRows.map((ch) => (
                  <tr key={ch.channel} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-5 font-medium text-slate-900 dark:text-white">{ch.channel}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{ch.total}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[#4B45A8] dark:text-indigo-400">{ch.scheduled}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-emerald-600 dark:text-emerald-400">{ch.joining}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-500">{ch.rnr}</td>
                    <td className="py-2.5 px-5 text-right font-mono-num font-bold">{ch.conversion}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
