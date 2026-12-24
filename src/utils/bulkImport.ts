import * as XLSX from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  computeStageProgress,
  inferCompany,
  inferDepartment,
  inferStatusGroup,
  normalizeSourceChannel,
} from '../data/recruitmentData';
import type {
  Candidate,
  CustomOptionLists,
  DailyActivity,
  OpenPosition,
} from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedImportData {
  fileName: string;
  fileType: 'excel' | 'csv' | 'pdf';
  candidates: Candidate[];
  positions: OpenPosition[];
  activities: DailyActivity[];
  warnings: string[];
}

export type CandidateMergeAction = 'added' | 'updated' | 'unchanged';

export interface CandidateDiffItem {
  action: CandidateMergeAction;
  incoming: Candidate;
  existing?: Candidate;
  previousStatus?: string;
  newStatus?: string;
}

export interface BulkMergeResult {
  mergedCandidates: Candidate[];
  mergedPositions: OpenPosition[];
  mergedActivities: DailyActivity[];
  mergedOptions: CustomOptionLists;
  candidateDiffs: CandidateDiffItem[];
  stats: {
    candidatesAdded: number;
    candidatesUpdated: number;
    candidatesUnchanged: number;
    positionsAdded: number;
    positionsUpdated: number;
    activitiesAdded: number;
    activitiesUpdated: number;
    newOptionsAdded: number;
  };
}

function cleanCell(value: unknown): string {
  if (value === undefined || value === null) return '';
  let s = String(value)
    .replace(/\u2014|\u2013/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/\u00A0/g, ' ')
    .trim();
  // Strip Excel CSV text formula wrapper ="9876543210"
  const eqWrap = s.match(/^="?(.*?)"?$/);
  if (eqWrap) {
    s = eqWrap[1].replace(/""/g, '"').trim();
  }
  if (/^[-–—]+$/.test(s)) return '';
  return s;
}

export function normalizeName(name: string): string {
  return cleanCell(name).toLowerCase().replace(/\s+/g, ' ');
}

export function normalizePhone(phone: string): string {
  const digits = cleanCell(phone).replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

function buildCandidateKey(name: string, phone: string): string {
  const n = normalizeName(name);
  const p = normalizePhone(phone);
  return `${n}||${p}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function parseAnyDate(raw: unknown): { iso: string; label: string } {
  const today = new Date();
  const fallbackIso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
  const fallbackLabel = `${pad2(today.getDate())}.${pad2(today.getMonth() + 1)}.${today.getFullYear()}`;

  if (typeof raw === 'number' && raw > 25000 && raw < 80000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return {
        iso: `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`,
        label: `${pad2(parsed.d)}.${pad2(parsed.m)}.${parsed.y}`,
      };
    }
  }

  const text = cleanCell(raw);
  if (!text) return { iso: fallbackIso, label: fallbackLabel };

  // DD.MM.YYYY or DD/MM/YYYY or DD-MM-YYYY
  const dmy = text.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (dmy) {
    const d = Number(dmy[1]);
    const m = Number(dmy[2]);
    const y = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1990 && y <= 2100) {
      return {
        iso: `${y}-${pad2(m)}-${pad2(d)}`,
        label: `${pad2(d)}.${pad2(m)}.${y}`,
      };
    }
  }

  // YYYY-MM-DD
  const ymd = text.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (ymd) {
    const y = Number(ymd[1]);
    const m = Number(ymd[2]);
    const d = Number(ymd[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return {
        iso: `${y}-${pad2(m)}-${pad2(d)}`,
        label: `${pad2(d)}.${pad2(m)}.${y}`,
      };
    }
  }

  // Fallback native Date parse (e.g., "07 Dec 2026")
  const dt = new Date(text);
  if (!Number.isNaN(dt.getTime())) {
    const y = dt.getFullYear();
    const m = dt.getMonth() + 1;
    const d = dt.getDate();
    if (y >= 1990 && y <= 2100) {
      return {
        iso: `${y}-${pad2(m)}-${pad2(d)}`,
        label: `${pad2(d)}.${pad2(m)}.${y}`,
      };
    }
  }

  return { iso: fallbackIso, label: fallbackLabel };
}

function normHeader(h: unknown): string {
  return cleanCell(h).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getColIndex(headers: string[], aliases: string[]): number {
  for (const alias of aliases) {
    const idx = headers.indexOf(alias);
    if (idx !== -1) return idx;
  }
  for (const alias of aliases) {
    const idx = headers.findIndex((h) => h.includes(alias));
    if (idx !== -1) return idx;
  }
  return -1;
}

function pickCell(row: unknown[], idx: number): string {
  if (idx < 0 || idx >= row.length) return '';
  return cleanCell(row[idx]);
}

function parseCandidateRows(matrix: unknown[][], defaultDate?: { iso: string; label: string }): Candidate[] {
  const results: Candidate[] = [];
  if (matrix.length < 2) return results;

  // Locate header row within first 12 rows
  let headerRowIdx = -1;
  let headers: string[] = [];
  for (let i = 0; i < Math.min(12, matrix.length); i += 1) {
    const candidateHeaders = (matrix[i] || []).map(normHeader);
    const hasName = candidateHeaders.some(
      (h) => h === 'name' || h.includes('candidatename') || h === 'candidate'
    );
    const hasSignal = candidateHeaders.some(
      (h) =>
        h.includes('contact') ||
        h.includes('phone') ||
        h.includes('mobile') ||
        h.includes('status') ||
        h.includes('role') ||
        h.includes('position') ||
        h.includes('designation')
    );
    if (hasName && hasSignal) {
      headerRowIdx = i;
      headers = candidateHeaders;
      break;
    }
  }

  if (headerRowIdx === -1) return results;

  const colDate = getColIndex(headers, ['date', 'entrydate', 'datelabel']);
  const colSno = getColIndex(headers, ['sno', 'slno', 'srno', 'serial']);
  const colName = getColIndex(headers, ['candidatename', 'name', 'candidate']);
  const colContact = getColIndex(headers, ['contact', 'contactno', 'contactnumber', 'phone', 'phonenumber', 'mobile', 'mobilenumber']);
  const colCompany = getColIndex(headers, ['company', 'organization', 'org', 'client']);
  const colDept = getColIndex(headers, ['department', 'dept']);
  const colRole = getColIndex(headers, ['role', 'position', 'designation', 'jobtitle', 'appliedfor']);
  const colExp = getColIndex(headers, ['overallexp', 'experience', 'exp', 'totalexp']);
  const colExpDetail = getColIndex(headers, ['experiencedetail', 'expdetail', 'relevantexp', 'skills']);
  const colLoc = getColIndex(headers, ['location', 'city', 'place', 'address']);
  const colPrevCtc = getColIndex(headers, ['previousctc', 'currentctc', 'prevctc', 'ctc']);
  const colEctc = getColIndex(headers, ['ectc', 'expectedctc', 'expectedsalary']);
  const colIntDate = getColIndex(headers, ['interviewdate', 'interviewschedule', 'scheduledate']);
  const colStatus = getColIndex(headers, ['status', 'callstatus', 'currentstatus', 'stage']);
  const colSource = getColIndex(headers, ['source', 'sourcechannel', 'sourcetype', 'channel', 'portal']);
  const colRecruiter = getColIndex(headers, ['recruiter', 'owner', 'hr', 'sourcedby', 'referredby']);
  const colIntStatus = getColIndex(headers, ['interviewstatus', 'attendingstatus', 'interviewresult']);
  const colFeedback = getColIndex(headers, ['feedback', 'remarks', 'notes', 'comment', 'comments']);

  let activeDate = defaultDate || parseAnyDate('');

  for (let r = headerRowIdx + 1; r < matrix.length; r += 1) {
    const row = matrix[r];
    if (!row || row.every((c) => !cleanCell(c))) continue;

    // Detect inline date banner rows (e.g. "12.12.2026" alone)
    const nonEmpty = row.map(cleanCell).filter(Boolean);
    if (nonEmpty.length === 1 && /\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/.test(nonEmpty[0])) {
      activeDate = parseAnyDate(nonEmpty[0]);
      continue;
    }

    const name = pickCell(row, colName);
    if (!name || normHeader(name) === 'name' || normHeader(name) === 'candidatename') continue;

    const rawDateVal = colDate >= 0 ? row[colDate] : undefined;
    const parsedDate =
      rawDateVal !== undefined && cleanCell(rawDateVal) !== ''
        ? parseAnyDate(rawDateVal)
        : activeDate;
    activeDate = parsedDate;

    const contactNo = pickCell(row, colContact);
    const role = pickCell(row, colRole) || 'General Applicant';
    const overallExp = pickCell(row, colExp);
    const experienceDetail = pickCell(row, colExpDetail);
    const rawCompany = pickCell(row, colCompany);
    const rawDept = pickCell(row, colDept);
    const status = pickCell(row, colStatus) || 'New Entry';
    const interviewStatus = pickCell(row, colIntStatus);
    const interviewDate = pickCell(row, colIntDate);
    const feedback = pickCell(row, colFeedback);
    const rawSource = pickCell(row, colSource);
    const recruiter = pickCell(row, colRecruiter) || 'HR';

    const department = rawDept || inferDepartment(role, overallExp, experienceDetail);
    const company = rawCompany || inferCompany(role, feedback);
    const normalizedSrc = normalizeSourceChannel(rawSource);
    const sourceChannel = normalizedSrc.channel;
    const resolvedRecruiter = recruiter !== 'HR' ? recruiter : normalizedSrc.recruiter;
    const statusGroup = inferStatusGroup(status, interviewStatus, feedback, interviewDate);
    const stageProgress = computeStageProgress(statusGroup, interviewStatus, interviewDate);
    const sNoNum = Number(pickCell(row, colSno));

    results.push({
      id: `imp-${Date.now()}-${results.length}-${Math.random().toString(36).slice(2, 6)}`,
      date: parsedDate.iso,
      dateLabel: parsedDate.label,
      sNo: Number.isFinite(sNoNum) && sNoNum > 0 ? sNoNum : results.length + 1,
      name,
      contactNo,
      overallExp,
      experienceDetail,
      location: pickCell(row, colLoc),
      previousCtc: pickCell(row, colPrevCtc),
      ectc: pickCell(row, colEctc),
      interviewDate,
      status,
      statusGroup,
      role,
      department,
      company,
      sourceType: rawSource || sourceChannel,
      sourceChannel,
      recruiter: resolvedRecruiter,
      interviewStatus,
      feedback,
      colorFlag:
        statusGroup === 'Joining / Offer' || statusGroup === 'Shortlisted'
          ? 'green'
          : statusGroup === 'Interview Scheduled'
          ? 'amber'
          : statusGroup === 'RNR / No Answer'
          ? 'orange'
          : statusGroup === 'Not Relevant / Declined'
          ? 'red'
          : 'none',
      stageProgress,
    });
  }

  return results;
}

function parsePositionRows(matrix: unknown[][]): OpenPosition[] {
  const results: OpenPosition[] = [];
  if (matrix.length < 2) return results;

  let headerRowIdx = -1;
  let headers: string[] = [];
  for (let i = 0; i < Math.min(8, matrix.length); i += 1) {
    const h = (matrix[i] || []).map(normHeader);
    if (
      h.some((x) => x.includes('role') || x.includes('position')) &&
      h.some((x) => x.includes('opening') || x.includes('noofposition') || x.includes('filled'))
    ) {
      headerRowIdx = i;
      headers = h;
      break;
    }
  }
  if (headerRowIdx === -1) return results;

  const colCompany = getColIndex(headers, ['company', 'organization', 'org']);
  const colRole = getColIndex(headers, ['role', 'position', 'title']);
  const colDept = getColIndex(headers, ['department', 'dept']);
  const colOpenings = getColIndex(headers, ['openings', 'noofposition', 'count', 'total']);
  const colFilled = getColIndex(headers, ['filled', 'closed']);
  const colExp = getColIndex(headers, ['experience', 'exp']);
  const colPriority = getColIndex(headers, ['priority']);
  const colNotes = getColIndex(headers, ['notes', 'remarks']);

  for (let r = headerRowIdx + 1; r < matrix.length; r += 1) {
    const row = matrix[r];
    if (!row) continue;
    const role = pickCell(row, colRole);
    if (!role) continue;
    const company = pickCell(row, colCompany) || 'General';
    const department = pickCell(row, colDept) || inferDepartment(role);
    const openings = Math.max(0, Number(pickCell(row, colOpenings)) || 1);
    const filled = Math.max(0, Number(pickCell(row, colFilled)) || 0);
    const rawPriority = pickCell(row, colPriority).toLowerCase();
    const priority: OpenPosition['priority'] =
      rawPriority === 'high' ? 'High' : rawPriority === 'medium' ? 'Medium' : 'Normal';

    results.push({
      id: `pos-imp-${Date.now()}-${results.length}-${Math.random().toString(36).slice(2, 6)}`,
      company,
      role,
      department,
      openings,
      filled,
      experience: pickCell(row, colExp) || 'Fresher - Experience',
      priority,
      notes: pickCell(row, colNotes) || undefined,
    });
  }

  return results;
}

function parseActivityRows(matrix: unknown[][]): DailyActivity[] {
  const results: DailyActivity[] = [];
  if (matrix.length < 2) return results;

  let headerRowIdx = -1;
  let headers: string[] = [];
  for (let i = 0; i < Math.min(8, matrix.length); i += 1) {
    const h = (matrix[i] || []).map(normHeader);
    if (h.some((x) => x.includes('activity') || x.includes('task'))) {
      headerRowIdx = i;
      headers = h;
      break;
    }
  }
  if (headerRowIdx === -1) return results;

  const colDate = getColIndex(headers, ['date']);
  const colCat = getColIndex(headers, ['category', 'type']);
  const colCompany = getColIndex(headers, ['company', 'organization', 'org']);
  const colTask = getColIndex(headers, ['activity', 'task', 'description']);
  const colOwner = getColIndex(headers, ['owner', 'assignedto', 'hr']);
  const colDone = getColIndex(headers, ['completed', 'done', 'status']);

  for (let r = headerRowIdx + 1; r < matrix.length; r += 1) {
    const row = matrix[r];
    if (!row) continue;
    const task = pickCell(row, colTask);
    if (!task) continue;
    const parsedDate = parseAnyDate(colDate >= 0 ? row[colDate] : '');
    const doneRaw = pickCell(row, colDone).toLowerCase();
    const completed = doneRaw === 'yes' || doneRaw === 'true' || doneRaw === 'done' || doneRaw === 'completed' || doneRaw === '1';

    results.push({
      id: `act-imp-${Date.now()}-${results.length}-${Math.random().toString(36).slice(2, 6)}`,
      date: parsedDate.iso,
      dateLabel: parsedDate.label,
      task,
      category: pickCell(row, colCat) || 'General HR',
      owner: pickCell(row, colOwner) || 'HR',
      company: pickCell(row, colCompany) || 'Shared',
      completed,
    });
  }

  return results;
}

export async function parseExcelOrCsvFile(file: File): Promise<ParsedImportData> {
  const isCsv = file.name.toLowerCase().endsWith('.csv');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: false });

  const candidates: Candidate[] = [];
  const positions: OpenPosition[] = [];
  const activities: DailyActivity[] = [];
  const warnings: string[] = [];

  for (const sheetName of wb.SheetNames) {
    const lower = sheetName.toLowerCase();
    if (lower.includes('summary') && wb.SheetNames.length > 1) continue;

    const ws = wb.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: '',
      raw: true,
    });
    if (matrix.length < 2) continue;

    const posRows = parsePositionRows(matrix);
    const actRows = parseActivityRows(matrix);
    const candRows = parseCandidateRows(matrix);

    if (lower.includes('position') || lower.includes('role') || lower.includes('vacanc')) {
      if (posRows.length > 0) {
        positions.push(...posRows);
        continue;
      }
    }
    if (lower.includes('activit') || lower.includes('daily') || lower.includes('task')) {
      if (actRows.length > 0) {
        activities.push(...actRows);
        continue;
      }
    }
    if (candRows.length > 0) {
      candidates.push(...candRows);
    } else if (posRows.length > 0) {
      positions.push(...posRows);
    } else if (actRows.length > 0) {
      activities.push(...actRows);
    }
  }

  if (candidates.length === 0 && positions.length === 0 && activities.length === 0) {
    warnings.push(
      'No recognizable rows found. Include columns such as Name, Contact / Phone, Status, Role, Department, and Company.'
    );
  }

  return {
    fileName: file.name,
    fileType: isCsv ? 'csv' : 'excel',
    candidates,
    positions,
    activities,
    warnings,
  };
}

interface TextItemLike {
  str?: string;
  transform?: number[];
}

const KNOWN_STATUS_WORDS = [
  'joining',
  'joined',
  'offer',
  'shortlisted',
  'selected',
  'scheduled',
  'interview',
  'attended',
  'call letter',
  'pending',
  'confirm',
  'rnr',
  'not reachable',
  'no answer',
  'switch off',
  'switched off',
  'busy',
  'declined',
  'rejected',
  'not interested',
  'not relevant',
  'salary issue',
  'location issue',
  'hold',
  'on hold',
  'rescheduled',
  'callback',
  'follow up',
  'no response',
];

function extractStatusFromLine(line: string): string {
  const lower = line.toLowerCase();
  for (const kw of KNOWN_STATUS_WORDS) {
    if (lower.includes(kw)) {
      const m = line.match(new RegExp(`([A-Za-z/ ]*${kw}[A-Za-z/ ]*)`, 'i'));
      if (m && m[1].trim().length <= 28) {
        return m[1].trim();
      }
      return kw.replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
  }
  return '';
}

export async function parsePdfFile(file: File): Promise<ParsedImportData> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;

  const lines: string[] = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const rows = new Map<number, Array<{ x: number; text: string }>>();

    for (const rawItem of content.items) {
      const item = rawItem as TextItemLike;
      const text = cleanCell(item.str);
      if (!text || !item.transform) continue;
      const x = item.transform[4];
      const y = Math.round(item.transform[5] / 4) * 4;
      const bucket = rows.get(y) || [];
      bucket.push({ x, text });
      rows.set(y, bucket);
    }

    const sortedYs = Array.from(rows.keys()).sort((a, b) => b - a);
    for (const y of sortedYs) {
      const rowItems = rows.get(y)!.sort((a, b) => a.x - b.x);
      // Separate cells by generous horizontal gap using " | "
      let line = '';
      for (let i = 0; i < rowItems.length; i += 1) {
        const curr = rowItems[i];
        if (i > 0) {
          const prev = rowItems[i - 1];
          const gap = curr.x - prev.x;
          line += gap > 45 ? ' | ' : ' ';
        }
        line += curr.text;
      }
      if (line.trim()) lines.push(line.trim());
    }
  }

  const candidates: Candidate[] = [];
  const warnings: string[] = [];

  if (lines.length === 0) {
    warnings.push(
      'This PDF appears to be scanned or image-only. Upload a text-based PDF or an Excel (.xlsx / .csv) file.'
    );
    return {
      fileName: file.name,
      fileType: 'pdf',
      candidates,
      positions: [],
      activities: [],
      warnings,
    };
  }

  // Try structured key:value blocks first (e.g. Name: ..., Phone: ..., Status: ...)
  let currentBlock: Record<string, string> | null = null;
  const flushBlock = () => {
    if (!currentBlock) return;
    const name = currentBlock.name || '';
    const phone = currentBlock.phone || '';
    if (name && phone) {
      const parsedDate = parseAnyDate(currentBlock.date || '');
      const role = currentBlock.role || 'General Applicant';
      const department = currentBlock.department || inferDepartment(role);
      const company = currentBlock.company || inferCompany(role, currentBlock.feedback || '');
      const status = currentBlock.status || 'New Entry';
      const normalizedSrc = normalizeSourceChannel(currentBlock.source || '');
      const sourceChannel = normalizedSrc.channel;
      const resolvedRecruiter = currentBlock.recruiter || normalizedSrc.recruiter;
      const statusGroup = inferStatusGroup(status, '', '', '');
      candidates.push({
        id: `pdf-${Date.now()}-${candidates.length}-${Math.random().toString(36).slice(2, 6)}`,
        date: parsedDate.iso,
        dateLabel: parsedDate.label,
        sNo: candidates.length + 1,
        name,
        contactNo: phone,
        overallExp: currentBlock.experience || '',
        experienceDetail: '',
        location: currentBlock.location || '',
        previousCtc: '',
        ectc: '',
        interviewDate: currentBlock.interviewdate || '',
        status,
        statusGroup,
        role,
        department,
        company,
        sourceType: currentBlock.source || sourceChannel,
        sourceChannel,
        recruiter: resolvedRecruiter,
        interviewStatus: '',
        feedback: currentBlock.feedback || '',
        colorFlag:
          statusGroup === 'Joining / Offer' || statusGroup === 'Shortlisted'
            ? 'green'
            : statusGroup === 'Interview Scheduled'
            ? 'amber'
            : statusGroup === 'RNR / No Answer'
            ? 'orange'
            : 'none',
        stageProgress: computeStageProgress(statusGroup, '', ''),
      });
    }
    currentBlock = null;
  };

  let usedKv = false;
  for (const line of lines) {
    const kv = line.match(/^(name|candidate|phone|contact|mobile|status|role|position|department|dept|company|org|date|location|source|experience|recruiter|feedback)\s*[:=-]\s*(.+)$/i);
    if (kv) {
      usedKv = true;
      const key = kv[1].toLowerCase();
      const val = kv[2].trim();
      if ((key === 'name' || key === 'candidate') && currentBlock?.name) {
        flushBlock();
      }
      if (!currentBlock) currentBlock = {};
      if (key === 'name' || key === 'candidate') currentBlock.name = val;
      else if (key === 'phone' || key === 'contact' || key === 'mobile') currentBlock.phone = val;
      else if (key === 'role' || key === 'position') currentBlock.role = val;
      else if (key === 'department' || key === 'dept') currentBlock.department = val;
      else if (key === 'company' || key === 'org') currentBlock.company = val;
      else currentBlock[key] = val;
    }
  }
  flushBlock();

  // Otherwise parse tabular PDF lines containing a phone number
  if (!usedKv || candidates.length === 0) {
    const matrix: unknown[][] = lines
      .map((line) => line.split(/\s*\|\s*|\t+| {2,}/).map((c) => c.trim()))
      .filter((row) => row.length >= 2);

    const headerParsed = parseCandidateRows(matrix);
    if (headerParsed.length > 0) {
      candidates.push(...headerParsed);
    } else {
      for (const line of lines) {
        const phoneMatch = line.match(/(?:\+?\d[\d\s-]{8,14}\d)/);
        if (!phoneMatch) continue;
        const rawPhone = phoneMatch[0].trim();
        const digits = normalizePhone(rawPhone);
        if (digits.length < 10) continue;

        const segments = line
          .split(/\s*\|\s*|\t+/)
          .map((s) => s.trim())
          .filter(Boolean);

        const dateMatch = line.match(/(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})/);
        const parsedDate = parseAnyDate(dateMatch ? dateMatch[1] : '');

        // Pick first segment that looks like a person's name (letters, not date, not pure digits)
        let name = '';
        for (const seg of segments) {
          if (seg.includes(rawPhone)) continue;
          if (/^\d+$/.test(seg)) continue;
          if (/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(seg)) continue;
          if (/[A-Za-z]{2,}/.test(seg) && seg.length <= 40) {
            name = seg.replace(/^\d+[.)\s]+/, '').trim();
            break;
          }
        }
        if (!name) {
          const beforePhone = line.slice(0, line.indexOf(rawPhone)).replace(/^\d+[.)\s]+/, '').trim();
          const cleaned = beforePhone.replace(/(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})|\|/g, '').trim();
          if (/[A-Za-z]{2,}/.test(cleaned)) name = cleaned.split(/\s{2,}/)[0].trim();
        }
        if (!name || normHeader(name) === 'name' || normHeader(name) === 'candidate') continue;

        const status = extractStatusFromLine(line) || 'New Entry';
        const statusGroup = inferStatusGroup(status, '', '', '');
        candidates.push({
          id: `pdf-row-${Date.now()}-${candidates.length}-${Math.random().toString(36).slice(2, 6)}`,
          date: parsedDate.iso,
          dateLabel: parsedDate.label,
          sNo: candidates.length + 1,
          name,
          contactNo: rawPhone,
          overallExp: '',
          experienceDetail: '',
          location: '',
          previousCtc: '',
          ectc: '',
          interviewDate: '',
          status,
          statusGroup,
          role: 'General Applicant',
          department: 'Quality',
          company: 'General',
          sourceType: 'Direct / Unspecified',
          sourceChannel: 'Direct / Unspecified',
          recruiter: 'HR',
          interviewStatus: '',
          feedback: '',
          colorFlag:
            statusGroup === 'Joining / Offer' || statusGroup === 'Shortlisted'
              ? 'green'
              : statusGroup === 'Interview Scheduled'
              ? 'amber'
              : statusGroup === 'RNR / No Answer'
              ? 'orange'
              : 'none',
          stageProgress: computeStageProgress(statusGroup, '', ''),
        });
      }
    }
  }

  if (candidates.length === 0) {
    warnings.push(
      'No candidate entries with Name and Phone Number were detected in this PDF. Tip: Upload an Excel (.xlsx / .csv) sheet or a tabular PDF containing Name, Contact, and Status.'
    );
  }

  return {
    fileName: file.name,
    fileType: 'pdf',
    candidates,
    positions: [],
    activities: [],
    warnings,
  };
}

export async function parseBulkUploadFile(file: File): Promise<ParsedImportData> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return parsePdfFile(file);
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
    return parseExcelOrCsvFile(file);
  }
  throw new Error('Unsupported file format. Please upload an Excel (.xlsx, .xls), CSV (.csv), or PDF (.pdf) file.');
}

function appendUniqueOptions(base: string[], additions: string[]): { list: string[]; added: number } {
  const out = [...base];
  let added = 0;
  for (const raw of additions) {
    const val = cleanCell(raw);
    if (!val || val.toLowerCase() === 'all' || val.toLowerCase() === 'shared') continue;
    if (!out.some((x) => x.toLowerCase() === val.toLowerCase())) {
      out.push(val);
      added += 1;
    }
  }
  return { list: out, added };
}

export function mergeBulkImport(
  existingCandidates: Candidate[],
  existingPositions: OpenPosition[],
  existingActivities: DailyActivity[],
  existingOptions: CustomOptionLists,
  parsed: ParsedImportData
): BulkMergeResult {
  const mergedCandidates = existingCandidates.map((c) => ({ ...c }));
  const indexByKey = new Map<string, number>();

  mergedCandidates.forEach((c, idx) => {
    const key = buildCandidateKey(c.name, c.contactNo);
    if (normalizeName(c.name)) {
      indexByKey.set(key, idx);
    }
  });

  const candidateDiffs: CandidateDiffItem[] = [];
  let candidatesAdded = 0;
  let candidatesUpdated = 0;
  let candidatesUnchanged = 0;

  for (const inc of parsed.candidates) {
    const nName = normalizeName(inc.name);
    if (!nName) continue;
    const key = buildCandidateKey(inc.name, inc.contactNo);
    const existingIdx = indexByKey.get(key);

    if (existingIdx !== undefined) {
      const existing = mergedCandidates[existingIdx];
      const prevStatusNorm = cleanCell(existing.status).toLowerCase();
      const nextStatusNorm = cleanCell(inc.status).toLowerCase();
      const isPlaceholderNew = nextStatusNorm === 'new entry' && prevStatusNorm !== '' && prevStatusNorm !== 'new entry';

      if (!nextStatusNorm || isPlaceholderNew || prevStatusNorm === nextStatusNorm) {
        // Duplicate profile with SAME status -> leave existing record completely untouched!
        candidatesUnchanged += 1;
        candidateDiffs.push({
          action: 'unchanged',
          incoming: inc,
          existing,
          previousStatus: existing.status,
          newStatus: existing.status,
        });
      } else {
        // Duplicate profile with CHANGED status -> update status & recompute progress/group
        const nextStatus = cleanCell(inc.status);
        const nextIntStatus = existing.interviewStatus || inc.interviewStatus;
        const nextIntDate = existing.interviewDate || inc.interviewDate;
        const nextFeedback = existing.feedback || inc.feedback;
        const nextGroup = inferStatusGroup(nextStatus, nextIntStatus, nextFeedback, nextIntDate);
        const nextProgress = computeStageProgress(nextGroup, nextIntStatus, nextIntDate);

        mergedCandidates[existingIdx] = {
          ...existing,
          status: nextStatus,
          statusGroup: nextGroup,
          stageProgress: nextProgress,
          interviewStatus: nextIntStatus,
          interviewDate: nextIntDate,
          feedback: nextFeedback,
          colorFlag:
            nextGroup === 'Joining / Offer' || nextGroup === 'Shortlisted'
              ? 'green'
              : nextGroup === 'Interview Scheduled'
              ? 'amber'
              : nextGroup === 'RNR / No Answer'
              ? 'orange'
              : nextGroup === 'Not Relevant / Declined'
              ? 'red'
              : existing.colorFlag,
        };

        candidatesUpdated += 1;
        candidateDiffs.push({
          action: 'updated',
          incoming: inc,
          existing,
          previousStatus: existing.status,
          newStatus: nextStatus,
        });
      }
    } else {
      const newRecord: Candidate = {
        ...inc,
        sNo: mergedCandidates.length + 1,
      };
      indexByKey.set(key, mergedCandidates.length);
      mergedCandidates.push(newRecord);
      candidatesAdded += 1;
      candidateDiffs.push({
        action: 'added',
        incoming: newRecord,
        newStatus: newRecord.status,
      });
    }
  }

  // Merge Open Positions (keep existing, update openings/filled if changed)
  const mergedPositions = existingPositions.map((p) => ({ ...p }));
  const posKeyMap = new Map<string, number>();
  mergedPositions.forEach((p, idx) => {
    posKeyMap.set(`${normalizeName(p.company)}||${normalizeName(p.role)}`, idx);
  });
  let positionsAdded = 0;
  let positionsUpdated = 0;
  for (const pos of parsed.positions) {
    const key = `${normalizeName(pos.company)}||${normalizeName(pos.role)}`;
    const idx = posKeyMap.get(key);
    if (idx !== undefined) {
      const cur = mergedPositions[idx];
      if (cur.openings !== pos.openings || cur.filled !== pos.filled) {
        mergedPositions[idx] = { ...cur, openings: pos.openings, filled: pos.filled };
        positionsUpdated += 1;
      }
    } else {
      posKeyMap.set(key, mergedPositions.length);
      mergedPositions.push(pos);
      positionsAdded += 1;
    }
  }

  // Merge Daily Activities (keep existing, update completed if changed)
  const mergedActivities = existingActivities.map((a) => ({ ...a }));
  const actKeyMap = new Map<string, number>();
  mergedActivities.forEach((a, idx) => {
    actKeyMap.set(`${a.date}||${normalizeName(a.task)}`, idx);
  });
  let activitiesAdded = 0;
  let activitiesUpdated = 0;
  for (const act of parsed.activities) {
    const key = `${act.date}||${normalizeName(act.task)}`;
    const idx = actKeyMap.get(key);
    if (idx !== undefined) {
      const cur = mergedActivities[idx];
      if (cur.completed !== act.completed) {
        mergedActivities[idx] = { ...cur, completed: act.completed };
        activitiesUpdated += 1;
      }
    } else {
      actKeyMap.set(key, mergedActivities.length);
      mergedActivities.push(act);
      activitiesAdded += 1;
    }
  }

  // Auto-sync any new dropdown values discovered across all sheets
  const statusRes = appendUniqueOptions(
    existingOptions.statuses,
    parsed.candidates.map((c) => c.status)
  );
  const companyRes = appendUniqueOptions(existingOptions.companies, [
    ...parsed.candidates.map((c) => c.company),
    ...parsed.positions.map((p) => p.company),
    ...parsed.activities.map((a) => a.company),
  ]);
  const deptRes = appendUniqueOptions(existingOptions.departments, [
    ...parsed.candidates.map((c) => c.department),
    ...parsed.positions.map((p) => p.department),
  ]);
  const catRes = appendUniqueOptions(
    existingOptions.activityCategories,
    parsed.activities.map((a) => a.category)
  );

  return {
    mergedCandidates,
    mergedPositions,
    mergedActivities,
    mergedOptions: {
      statuses: statusRes.list,
      companies: companyRes.list,
      departments: deptRes.list,
      activityCategories: catRes.list,
    },
    candidateDiffs,
    stats: {
      candidatesAdded,
      candidatesUpdated,
      candidatesUnchanged,
      positionsAdded,
      positionsUpdated,
      activitiesAdded,
      activitiesUpdated,
      newOptionsAdded: statusRes.added + companyRes.added + deptRes.added + catRes.added,
    },
  };
}
