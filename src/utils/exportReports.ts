import * as XLSX from 'xlsx';
import type { Candidate, DailyActivity, OpenPosition } from '../types';
import {
  computeDepartmentStats,
  computeKpiSummary,
  computeRecruiterKpis,
  computeSourcePerformance,
} from './analytics';

// Sanitize Unicode characters that break in Excel ANSI / CSV viewers (fixes "â€"" and "Â·" mojibake)
export function cleanExcelText(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/\u2014/g, '-') // em-dash —
    .replace(/\u2013/g, '-') // en-dash –
    .replace(/\u00B7/g, '|') // middle dot ·
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u00A0/g, ' ')
    .replace(/^\s*-\s*$/, '') // replace lone dash placeholders with clean blank cell
    .trim();
}

function safePhoneText(phone: string): string {
  const cleaned = cleanExcelText(phone);
  return cleaned;
}

function safeFilename(prefix: string, ext: string): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  return `${prefix}_${dateStr}.${ext}`;
}

export function exportReportExcelWorkbook(
  candidates: Candidate[],
  positions: OpenPosition[],
  activities: DailyActivity[],
  scopeLabel: string,
  allDepartments: string[]
): void {
  const wb = XLSX.utils.book_new();
  const kpi = computeKpiSummary(candidates, positions, activities);
  const deptStats = computeDepartmentStats(candidates, positions, allDepartments);
  const sources = computeSourcePerformance(candidates);
  const recruiters = computeRecruiterKpis(candidates);

  // Sheet 1: Summary & KPIs
  const summaryRows = [
    ['Recruiter - Hiring & Operations Report'],
    ['Report Scope', cleanExcelText(scopeLabel)],
    ['Generated On', new Date().toLocaleString()],
    [],
    ['KEY PERFORMANCE METRIC', 'VALUE'],
    ['Total Candidates Tracked', kpi.totalCandidates],
    ['Total Open Positions (Remaining)', kpi.totalOpenings],
    ['Interviews Scheduled', kpi.scheduled],
    ['Shortlisted / Attended', kpi.shortlisted],
    ['Joining / Offer Confirmed', kpi.joining],
    ['Call Letters Sent', kpi.callLetters],
    ['RNR / No Answer', kpi.rnr],
    ['Salary / Location Drop-offs', kpi.salaryOrLoc],
    ['Interview Conversion Rate (%)', `${kpi.scheduleRate}%`],
    ['Response Rate (%)', `${kpi.responseRate}%`],
    ['Daily HR Activities Logged', kpi.totalActivities],
    ['Daily Activities Completed', `${kpi.completedActivities} (${kpi.activityCompletionPct}%)`],
    [],
    ['DEPARTMENT BREAKDOWN', 'Total', 'Scheduled', 'Joining/Shortlisted', 'RNR', 'Openings', 'Active Rate %'],
    ...deptStats.map((d) => [
      cleanExcelText(d.label),
      d.total,
      d.scheduled,
      d.joining,
      d.rnr,
      d.openings,
      `${d.conversionRate}%`,
    ]),
    [],
    ['RECRUITER / REFERRAL KPI', 'Sourced', 'Contacted', 'Scheduled', 'Joining/Shortlisted', 'Schedule Rate %', 'RNR Rate %', 'Status'],
    ...recruiters.map((r) => [
      cleanExcelText(r.recruiter),
      r.sourced,
      r.contacted,
      r.scheduled,
      r.joining,
      `${r.scheduleRate}%`,
      `${r.rnrRate}%`,
      cleanExcelText(r.scoreLabel),
    ]),
    [],
    ['CHANNEL PERFORMANCE', 'Total', 'Scheduled', 'Joining/Shortlisted', 'RNR', 'Active Rate %'],
    ...sources.map((s) => [cleanExcelText(s.channel), s.total, s.scheduled, s.joining, s.rnr, `${s.conversion}%`]),
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [
    { wch: 32 },
    { wch: 16 },
    { wch: 14 },
    { wch: 18 },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  // Sheet 2: Recruitment Database
  const candRows = candidates.map((c) => ({
    Date: cleanExcelText(c.dateLabel),
    SNo: c.sNo,
    Name: cleanExcelText(c.name),
    Contact: safePhoneText(c.contactNo),
    Company: cleanExcelText(c.company),
    Department: cleanExcelText(c.department),
    Role: cleanExcelText(c.role),
    Experience: cleanExcelText(c.overallExp),
    ExperienceDetail: cleanExcelText(c.experienceDetail),
    Location: cleanExcelText(c.location),
    PreviousCTC: cleanExcelText(c.previousCtc),
    ECTC: cleanExcelText(c.ectc),
    InterviewDate: cleanExcelText(c.interviewDate),
    Status: cleanExcelText(c.status),
    StatusGroup: cleanExcelText(c.statusGroup),
    Source: cleanExcelText(c.sourceChannel),
    Recruiter: cleanExcelText(c.recruiter),
    InterviewStatus: cleanExcelText(c.interviewStatus),
    Feedback: cleanExcelText(c.feedback),
  }));
  const wsCand = XLSX.utils.json_to_sheet(candRows);
  // Force Contact column to stay text so Excel never shows scientific notation (9.79E+09)
  const range = XLSX.utils.decode_range(wsCand['!ref'] || 'A1');
  for (let R = 1; R <= range.e.r; R += 1) {
    const contactRef = XLSX.utils.encode_cell({ r: R, c: 3 });
    if (wsCand[contactRef]) {
      wsCand[contactRef].t = 's';
      wsCand[contactRef].z = '@';
    }
  }
  wsCand['!cols'] = [
    { wch: 12 }, { wch: 6 }, { wch: 22 }, { wch: 18 }, { wch: 15 }, { wch: 16 },
    { wch: 22 }, { wch: 20 }, { wch: 22 }, { wch: 18 }, { wch: 16 }, { wch: 14 },
    { wch: 16 }, { wch: 20 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 18 }, { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, wsCand, 'Candidates');

  // Sheet 3: Open Positions
  const posRows = positions.map((p) => ({
    Company: cleanExcelText(p.company),
    Role: cleanExcelText(p.role),
    Department: cleanExcelText(p.department),
    Openings: p.openings,
    Filled: p.filled,
    Remaining: Math.max(0, p.openings - p.filled),
    Experience: cleanExcelText(p.experience),
    Priority: cleanExcelText(p.priority),
    Notes: cleanExcelText(p.notes || ''),
  }));
  const wsPos = XLSX.utils.json_to_sheet(posRows);
  wsPos['!cols'] = [
    { wch: 18 }, { wch: 22 }, { wch: 16 }, { wch: 10 }, { wch: 8 }, { wch: 11 }, { wch: 18 }, { wch: 10 }, { wch: 34 },
  ];
  XLSX.utils.book_append_sheet(wb, wsPos, 'Open Positions');

  // Sheet 4: HR Activities
  const actRows = activities.map((a) => ({
    Date: cleanExcelText(a.dateLabel),
    Category: cleanExcelText(a.category),
    Company: cleanExcelText(a.company),
    Activity: cleanExcelText(a.task),
    Owner: cleanExcelText(a.owner),
    Completed: a.completed ? 'Yes' : 'Pending',
  }));
  const wsAct = XLSX.utils.json_to_sheet(actRows);
  wsAct['!cols'] = [{ wch: 12 }, { wch: 15 }, { wch: 16 }, { wch: 52 }, { wch: 14 }, { wch: 11 }];
  XLSX.utils.book_append_sheet(wb, wsAct, 'HR Activities');

  XLSX.writeFile(wb, safeFilename('Recruiter_Report', 'xlsx'));
}

export function exportCsv(
  rows: Array<Record<string, string | number>>,
  prefix: string,
  textOnlyColumns: string[] = []
): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: string | number, header: string) => {
    const cleaned = cleanExcelText(val);
    // Prefix text-only columns like Contact phone numbers with a leading formula text wrapper so Excel keeps digits exact
    const formatted =
      textOnlyColumns.includes(header) && cleaned && /\d{7,}/.test(cleaned)
        ? `="${cleaned.replace(/"/g, '""')}"`
        : cleaned;
    if (formatted.startsWith('="')) return formatted;
    if (formatted.includes(',') || formatted.includes('"') || formatted.includes('\n')) {
      return `"${formatted.replace(/"/g, '""')}"`;
    }
    return formatted;
  };
  const csvBody = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h], h)).join(',')),
  ].join('\r\n');

  // Prepend UTF-8 BOM (\uFEFF) so Microsoft Excel always decodes characters cleanly!
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeFilename(prefix, 'csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
