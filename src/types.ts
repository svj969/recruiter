export type CompanyKey = string; // 'All' or any company name
export type AssignedCompany = string;

export type DepartmentKey = string; // e.g., 'Quality', 'Laser & CNC', or custom user departments

export type CandidateStatusGroup =
  | 'Joining / Offer'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Pending Confirmation'
  | 'RNR / No Answer'
  | 'Salary / Location Issue'
  | 'Not Relevant / Declined';

export type ColorFlag = 'none' | 'green' | 'amber' | 'orange' | 'red';

export type ActivityCategory = string; // e.g., 'Sourcing', 'Screening', or custom

export type ActiveTab =
  | 'overview'
  | 'database'
  | 'positions'
  | 'activities'
  | 'kpis';

export interface Candidate {
  id: string;
  date: string; // 'YYYY-MM-DD'
  dateLabel: string; // 'DD.MM.YYYY'
  sNo: number;
  name: string;
  contactNo: string;
  overallExp: string;
  experienceDetail: string;
  location: string;
  previousCtc: string;
  ectc: string;
  interviewDate: string;
  status: string;
  statusGroup: CandidateStatusGroup;
  role: string;
  department: DepartmentKey;
  company: AssignedCompany;
  sourceType: string;
  sourceChannel: string;
  recruiter: string;
  interviewStatus: string;
  feedback: string;
  colorFlag: ColorFlag;
  stageProgress: number; // 10..100
}

export interface OpenPosition {
  id: string;
  company: string;
  role: string;
  department: DepartmentKey;
  openings: number;
  filled: number;
  experience: string;
  priority: 'High' | 'Medium' | 'Normal';
  notes?: string;
}

export interface DailyActivity {
  id: string;
  date: string; // 'YYYY-MM-DD'
  dateLabel: string; // 'DD.MM.YYYY'
  task: string;
  category: ActivityCategory;
  owner: string;
  company: AssignedCompany;
  completed: boolean;
}

export interface HrUser {
  id: string;
  name: string; // username shown throughout UI
  email: string;
  role: string;
  department: string;
  hasSeededData?: boolean;
}

export interface CustomOptionLists {
  statuses: string[];
  companies: string[];
  departments: string[];
  activityCategories: string[];
}

export interface WorkspaceData {
  candidates: Candidate[];
  positions: OpenPosition[];
  activities: DailyActivity[];
  options: CustomOptionLists;
  organizationName: string;
}
