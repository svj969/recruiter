import type {
  Candidate,
  CandidateStatusGroup,
  DailyActivity,
  OpenPosition,
} from '../types';

export interface DepartmentStat {
  key: string;
  label: string;
  total: number;
  scheduled: number;
  joining: number;
  rnr: number;
  openings: number;
  conversionRate: number;
  trend: 'up' | 'down' | 'flat';
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  total: number;
  scheduled: number;
  shortlisted: number;
  rnr: number;
  activities: number;
}

export interface RecruiterKpiRow {
  recruiter: string;
  sourced: number;
  contacted: number;
  scheduled: number;
  joining: number;
  rnrRate: number;
  scheduleRate: number;
  dropOffRate: number;
  scoreLabel: string;
}

export function computeKpiSummary(
  candidates: Candidate[],
  positions: OpenPosition[],
  activities: DailyActivity[]
) {
  const totalCandidates = candidates.length;
  const totalOpenings = positions.reduce((acc, p) => acc + Math.max(0, p.openings - p.filled), 0);
  const totalRequisitions = positions.reduce((acc, p) => acc + p.openings, 0);
  const totalFilled = positions.reduce((acc, p) => acc + p.filled, 0);

  const scheduled = candidates.filter((c) => c.statusGroup === 'Interview Scheduled').length;
  const shortlisted = candidates.filter((c) => c.statusGroup === 'Shortlisted').length;
  const joining = candidates.filter((c) => c.statusGroup === 'Joining / Offer').length;
  const pending = candidates.filter((c) => c.statusGroup === 'Pending Confirmation').length;
  const rnr = candidates.filter((c) => c.statusGroup === 'RNR / No Answer').length;
  const salaryOrLoc = candidates.filter((c) => c.statusGroup === 'Salary / Location Issue').length;
  const declined = candidates.filter((c) => c.statusGroup === 'Not Relevant / Declined').length;
  const callLetters = candidates.filter((c) =>
    c.interviewStatus.toLowerCase().includes('call letter')
  ).length;
  const attended = candidates.filter(
    (c) =>
      c.interviewStatus.toLowerCase().includes('attended') ||
      c.interviewStatus.toLowerCase().includes('completed') ||
      c.interviewDate.toLowerCase().includes('already attended')
  ).length;

  const activePipeline = scheduled + shortlisted + joining + pending;
  const engagedTotal = totalCandidates - rnr;
  const scheduleRate =
    totalCandidates > 0 ? Math.round(((scheduled + shortlisted + joining) / totalCandidates) * 100) : 0;
  const responseRate =
    totalCandidates > 0 ? Math.round((engagedTotal / totalCandidates) * 100) : 0;
  const rnrRate = totalCandidates > 0 ? Math.round((rnr / totalCandidates) * 100) : 0;
  const dropOffRate =
    totalCandidates > 0 ? Math.round(((salaryOrLoc + declined) / totalCandidates) * 100) : 0;
  const completedActivities = activities.filter((a) => a.completed).length;

  return {
    totalCandidates,
    totalOpenings,
    totalRequisitions,
    totalFilled,
    scheduled,
    shortlisted,
    joining,
    pending,
    rnr,
    salaryOrLoc,
    declined,
    callLetters,
    attended,
    activePipeline,
    scheduleRate,
    responseRate,
    rnrRate,
    dropOffRate,
    totalActivities: activities.length,
    completedActivities,
    activityCompletionPct:
      activities.length > 0 ? Math.round((completedActivities / activities.length) * 100) : 0,
  };
}

export function computeDepartmentStats(
  candidates: Candidate[],
  positions: OpenPosition[],
  departmentList: string[]
): DepartmentStat[] {
  const uniqueDepts = Array.from(
    new Set([
      ...departmentList,
      ...candidates.map((c) => c.department),
      ...positions.map((p) => p.department),
    ])
  ).filter(Boolean);

  return uniqueDepts.map((dept) => {
    const deptCandidates = candidates.filter((c) => c.department === dept);
    const total = deptCandidates.length;
    const scheduled = deptCandidates.filter(
      (c) => c.statusGroup === 'Interview Scheduled'
    ).length;
    const joining = deptCandidates.filter(
      (c) => c.statusGroup === 'Joining / Offer' || c.statusGroup === 'Shortlisted'
    ).length;
    const rnr = deptCandidates.filter((c) => c.statusGroup === 'RNR / No Answer').length;
    const openings = positions
      .filter((p) => p.department === dept)
      .reduce((acc, p) => acc + Math.max(0, p.openings - p.filled), 0);
    const active = scheduled + joining;
    const conversionRate = total > 0 ? Math.round((active / total) * 100) : 0;
    const trend: 'up' | 'down' | 'flat' =
      conversionRate >= 35 ? 'up' : conversionRate < 22 ? 'down' : 'flat';

    return {
      key: dept,
      label: dept,
      total,
      scheduled,
      joining,
      rnr,
      openings,
      conversionRate,
      trend,
    };
  });
}

export function computeDailySeries(
  candidates: Candidate[],
  activities: DailyActivity[]
): DailySeriesPoint[] {
  const dateSet = new Set<string>([
    ...candidates.map((c) => c.date),
    ...activities.map((a) => a.date),
  ]);
  const sortedDates = Array.from(dateSet).sort();

  return sortedDates.map((date) => {
    const dayCands = candidates.filter((c) => c.date === date);
    const dayActs = activities.filter((a) => a.date === date);
    const [, month, day] = date.split('-');
    const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      date,
      label: `${day} ${monthNames[Number(month)] || ''}`,
      total: dayCands.length,
      scheduled: dayCands.filter((c) => c.statusGroup === 'Interview Scheduled').length,
      shortlisted: dayCands.filter(
        (c) => c.statusGroup === 'Shortlisted' || c.statusGroup === 'Joining / Offer'
      ).length,
      rnr: dayCands.filter((c) => c.statusGroup === 'RNR / No Answer').length,
      activities: dayActs.length,
    };
  });
}

export function computeStatusDistribution(candidates: Candidate[]) {
  const groups: Array<{ key: CandidateStatusGroup; fill: string }> = [
    { key: 'RNR / No Answer', fill: '#94A3B8' },
    { key: 'Interview Scheduled', fill: '#4B45A8' },
    { key: 'Pending Confirmation', fill: '#FF8A65' },
    { key: 'Salary / Location Issue', fill: '#F59E0B' },
    { key: 'Not Relevant / Declined', fill: '#EF4444' },
    { key: 'Joining / Offer', fill: '#10B981' },
    { key: 'Shortlisted', fill: '#06B6D4' },
  ];

  return groups
    .map((g) => ({
      name: g.key,
      count: candidates.filter((c) => c.statusGroup === g.key).length,
      fill: g.fill,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function computeSourcePerformance(candidates: Candidate[]) {
  const map = new Map<
    string,
    { channel: string; total: number; scheduled: number; joining: number; rnr: number }
  >();
  candidates.forEach((c) => {
    const existing = map.get(c.sourceChannel) || {
      channel: c.sourceChannel,
      total: 0,
      scheduled: 0,
      joining: 0,
      rnr: 0,
    };
    existing.total += 1;
    if (c.statusGroup === 'Interview Scheduled') existing.scheduled += 1;
    if (c.statusGroup === 'Joining / Offer' || c.statusGroup === 'Shortlisted') {
      existing.joining += 1;
    }
    if (c.statusGroup === 'RNR / No Answer') existing.rnr += 1;
    map.set(c.sourceChannel, existing);
  });

  return Array.from(map.values())
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      conversion:
        item.total > 0
          ? Math.round(((item.scheduled + item.joining) / item.total) * 100)
          : 0,
    }));
}

export function computeActivityBreakdown(activities: DailyActivity[]) {
  const map = new Map<string, number>();
  activities.forEach((a) => {
    map.set(a.category, (map.get(a.category) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

export function computeRecruiterKpis(candidates: Candidate[]): RecruiterKpiRow[] {
  const map = new Map<string, Candidate[]>();
  candidates.forEach((c) => {
    const key = c.recruiter || 'HR Lead';
    const arr = map.get(key) || [];
    arr.push(c);
    map.set(key, arr);
  });

  return Array.from(map.entries())
    .map(([recruiter, list]) => {
      const sourced = list.length;
      const rnr = list.filter((c) => c.statusGroup === 'RNR / No Answer').length;
      const contacted = sourced - rnr;
      const scheduled = list.filter(
        (c) =>
          c.statusGroup === 'Interview Scheduled' ||
          c.statusGroup === 'Shortlisted' ||
          c.statusGroup === 'Joining / Offer'
      ).length;
      const joining = list.filter(
        (c) => c.statusGroup === 'Joining / Offer' || c.statusGroup === 'Shortlisted'
      ).length;
      const dropped = list.filter(
        (c) =>
          c.statusGroup === 'Salary / Location Issue' ||
          c.statusGroup === 'Not Relevant / Declined'
      ).length;

      const rnrRate = sourced > 0 ? Math.round((rnr / sourced) * 100) : 0;
      const scheduleRate = sourced > 0 ? Math.round((scheduled / sourced) * 100) : 0;
      const dropOffRate = sourced > 0 ? Math.round((dropped / sourced) * 100) : 0;

      const scoreLabel =
        scheduleRate >= 50
          ? 'Exceeding Target'
          : scheduleRate >= 30
            ? 'On Track'
            : 'Needs Follow-up';

      return {
        recruiter,
        sourced,
        contacted,
        scheduled,
        joining,
        rnrRate,
        scheduleRate,
        dropOffRate,
        scoreLabel,
      };
    })
    .sort((a, b) => b.sourced - a.sourced);
}

export function countPositionPipeline(position: OpenPosition, candidates: Candidate[]) {
  const roleWords = position.role
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const matched = candidates.filter((c) => {
    const compMatch =
      c.company === position.company || c.company === 'Shared' || position.company === 'Shared';
    if (!compMatch) return false;
    const roleLower = c.role.toLowerCase();
    return roleWords.some((w) => roleLower.includes(w));
  });

  const active = matched.filter(
    (c) =>
      c.statusGroup === 'Interview Scheduled' ||
      c.statusGroup === 'Shortlisted' ||
      c.statusGroup === 'Joining / Offer'
  );
  const scheduled = matched.filter((c) => c.statusGroup === 'Interview Scheduled');
  const joining = matched.filter((c) => c.statusGroup === 'Joining / Offer');

  return {
    totalMatched: matched.length,
    activeCount: active.length,
    scheduledCount: scheduled.length,
    joiningCount: joining.length,
  };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
