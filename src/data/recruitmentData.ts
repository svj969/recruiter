import type {
  ActivityCategory,
  AssignedCompany,
  Candidate,
  CandidateStatusGroup,
  ColorFlag,
  DailyActivity,
  DepartmentKey,
  OpenPosition,
} from '../types';

export function inferDepartment(role: string, overallExp = '', detail = ''): DepartmentKey {
  const txt = `${role} ${overallExp} ${detail}`.toLowerCase();
  if (
    txt.includes('design') ||
    txt.includes('solid') ||
    txt.includes('cad') ||
    txt.includes('modelling')
  ) {
    return 'Design Eng.';
  }
  if (
    txt.includes('laser') ||
    txt.includes('cnc') ||
    txt.includes('vmc') ||
    txt.includes('robo') ||
    txt.includes('welding') ||
    txt.includes('folding')
  ) {
    return 'Laser & CNC';
  }
  if (
    txt.includes('ppc') ||
    txt.includes('data entry') ||
    txt.includes('billing') ||
    txt.includes('invoice') ||
    txt.includes('document')
  ) {
    return 'PPC & Billing';
  }
  if (
    txt.includes('purchase') ||
    txt.includes('account') ||
    txt.includes('tally') ||
    txt.includes('admin')
  ) {
    return 'Purchase & Accts';
  }
  if (
    txt.includes('production') ||
    txt.includes('dispatch') ||
    txt.includes('supervis') ||
    txt.includes('press shop') ||
    txt.includes('preshop') ||
    txt.includes('naps') ||
    txt.includes('fabrication')
  ) {
    if (txt.includes('quality') && !txt.includes('production supervisor')) {
      return 'Quality';
    }
    return 'Production';
  }
  if (txt.includes('quality') || txt.includes('cmm') || txt.includes('pdi') || txt.includes('oqc')) {
    return 'Quality';
  }
  return 'Quality';
}

export function inferCompany(role: string, feedback = ''): AssignedCompany {
  const txt = `${role} ${feedback}`.toLowerCase();
  if (txt.includes('jayam') || txt.includes('jaym')) return 'Jayam Industry';
  if (txt.includes('svj')) return 'SVJ Lasertech';
  return 'Shared';
}

export function normalizeSourceChannel(sourceType: string): {
  channel: string;
  recruiter: string;
} {
  const raw = sourceType.trim();
  const s = raw.toLowerCase();
  if (!raw) return { channel: 'Direct / Unspecified', recruiter: 'HR Lead' };
  if (s.includes('indeed')) return { channel: 'Indeed', recruiter: 'HR Lead' };
  if (s.includes('apna')) return { channel: 'Apna', recruiter: 'HR Lead' };
  if (s.includes('linked')) return { channel: 'LinkedIn', recruiter: 'HR Lead' };
  if (s.includes('priya')) return { channel: 'Referral', recruiter: 'Priya' };
  if (s.includes('saravana')) return { channel: 'Referral', recruiter: 'Saravana' };
  if (s.includes('divakar')) return { channel: 'Referral', recruiter: 'Divakar' };
  if (s.includes('dhanushiya')) return { channel: 'Referral', recruiter: 'Dhanushiya' };
  if (s.includes('durga') || s.includes('profiles from du')) {
    return { channel: 'Old Profiles', recruiter: 'Durga' };
  }
  if (s.includes('old')) return { channel: 'Old Profiles', recruiter: 'HR Lead' };
  if (s.includes('whatsapp')) return { channel: 'WhatsApp', recruiter: 'HR Lead' };
  if (s.includes('own source')) return { channel: 'Direct / Own Source', recruiter: 'HR Lead' };
  return { channel: raw, recruiter: 'HR Lead' };
}

export function inferStatusGroup(
  status: string,
  interviewStatus = '',
  feedback = '',
  interviewDate = ''
): CandidateStatusGroup {
  const s = status.toLowerCase();
  const is = interviewStatus.toLowerCase();
  const fb = feedback.toLowerCase();
  const id = interviewDate.toLowerCase();

  if (
    s.includes('will join') ||
    s.includes('joining') ||
    fb.includes('will join') ||
    fb.includes('offer confirmation') ||
    fb.includes('offer conformation') ||
    fb.includes('selected')
  ) {
    return 'Joining / Offer';
  }
  if (s.includes('shortlisted') && !fb.includes('rejected')) {
    return 'Shortlisted';
  }
  if (
    s.includes('high salary') ||
    s.includes('location far') ||
    s.includes('far location') ||
    s.includes('looking for other location') ||
    fb.includes('high salary') ||
    fb.includes('not okay with salary') ||
    fb.includes('package') ||
    fb.includes('too far') ||
    fb.includes('too long distance')
  ) {
    return 'Salary / Location Issue';
  }
  if (
    s.includes('not relevant') ||
    s.includes('no relevant') ||
    s.includes('no relavent') ||
    s.includes('different domain') ||
    s.includes('not looking') ||
    s.includes('not loooking') ||
    s.includes('not interested') ||
    s.includes('not iterestd') ||
    s.includes('not attend') ||
    s.includes('retired') ||
    s.includes('reteried') ||
    fb.includes('rejected') ||
    fb.includes('not match') ||
    fb.includes('not relavent') ||
    fb.includes('age is high') ||
    fb.includes('age is hogh') ||
    fb.includes('govt exams')
  ) {
    return 'Not Relevant / Declined';
  }
  if (
    s.includes('interview scheduled') ||
    is.includes('interview scheduled') ||
    is.includes('call letter sent') ||
    is.includes('yet to attend')
  ) {
    return 'Interview Scheduled';
  }
  if (
    s.includes('yet to') ||
    s.includes('callback') ||
    s.includes('callack') ||
    s.includes('contacted') ||
    s.includes('hospital') ||
    id.includes('yet to') ||
    id.includes('will conform') ||
    id.includes('asking for') ||
    is.includes('payslip') ||
    fb.includes('waiting list') ||
    s.includes('electronics')
  ) {
    return 'Pending Confirmation';
  }
  if (s.includes('rnr') || fb.includes('no answer') || fb.includes('no respond')) {
    return 'RNR / No Answer';
  }
  if (is.includes('attended') || is.includes('completed')) {
    return 'Shortlisted';
  }
  return 'Pending Confirmation';
}

export function computeStageProgress(
  statusGroup: CandidateStatusGroup,
  interviewStatus = '',
  interviewDate = ''
): number {
  const is = interviewStatus.toLowerCase();
  const id = interviewDate.toLowerCase();
  if (statusGroup === 'Joining / Offer') return 92;
  if (statusGroup === 'Shortlisted' || is.includes('attended') || id.includes('already attended')) {
    return 74;
  }
  if (statusGroup === 'Interview Scheduled' && is.includes('call letter')) return 64;
  if (statusGroup === 'Interview Scheduled') return 52;
  if (statusGroup === 'Pending Confirmation') return 32;
  if (statusGroup === 'Salary / Location Issue') return 26;
  if (statusGroup === 'Not Relevant / Declined') return 18;
  return 14;
}

interface RawCandidateTuple {
  date: string;
  dateLabel: string;
  sNo: number;
  name: string;
  contactNo: string;
  overallExp?: string;
  experienceDetail?: string;
  location?: string;
  previousCtc?: string;
  ectc?: string;
  interviewDate?: string;
  status?: string;
  role?: string;
  sourceType?: string;
  interviewStatus?: string;
  feedback?: string;
  colorFlag?: ColorFlag;
  companyOverride?: AssignedCompany;
  departmentOverride?: DepartmentKey;
}

const RAW_CANDIDATES: RawCandidateTuple[] = [
  // ================= 07.12.2026 =================
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 1, name: 'Vishweshwaran', contactNo: '9791159255', status: 'RNR', sourceType: 'Old profiles' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 2, name: 'Vinoth', contactNo: '8939883631', overallExp: 'Fresher', location: 'Pattabiram', previousCtc: 'Fresher', ectc: 'As per company standard', interviewDate: '17.12.2026', status: 'Interview Scheduled', role: 'Data Entry (Jayam)', sourceType: 'Old profiles', companyOverride: 'Jayam Industry' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 3, name: 'Abinash Y', contactNo: '869776303, 9003782303', location: 'Tiruvallur', previousCtc: '21k in hand 19k', ectc: 'As per company standard', interviewDate: '08.12.2026', status: 'SHORTLISTED', role: 'Data Entry (Jayam)', sourceType: 'Old profiles', interviewStatus: 'Interview Completed', feedback: 'Candidate not okay with package (too low) · Waiting List', colorFlag: 'green', companyOverride: 'Jayam Industry' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 4, name: 'Revanth S R', contactNo: '8098174765', overallExp: '4 yrs Quality PDI', location: 'Ambattur', previousCtc: '25k', ectc: '35k', interviewDate: 'Yet to confirm', status: 'NOT ATTEND INTERVIEW', role: 'NAPS Engineer Training (PDI) SVJ', sourceType: 'Old profiles', colorFlag: 'red', companyOverride: 'SVJ Lasertech', departmentOverride: 'Quality' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 5, name: 'Manikandan', contactNo: '8667344181', status: 'RNR', sourceType: 'Old profiles' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 6, name: 'Raj Kumar', contactNo: '9543927386', overallExp: '6 yrs sheet metal', location: 'Avadi', previousCtc: '27k', ectc: '30k', interviewDate: 'Friday 11.12.26 Confirm', status: 'SHORTLISTED', role: 'Quality', sourceType: 'Old Profile (Priya)', interviewStatus: 'Will be coming today 11.12.2026', feedback: 'Rejected' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 7, name: 'Sharmila S', contactNo: '7604990668', overallExp: '3 yrs quality OQC IC, QC', location: 'Thiruvallur', previousCtc: '25k CTC · 23k in hand', ectc: '26k', status: 'ELECTRONICS', role: 'Quality', sourceType: 'Apna' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 8, name: 'Dhanaraj', contactNo: '6380321342', status: 'RNR', sourceType: 'Apna' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 9, name: 'Karthick', contactNo: '9080519285', overallExp: '4.5 yrs Accounts', location: 'Ambattur', previousCtc: '25k CTC · 23k in hand', ectc: '28k', interviewDate: 'Yet to confirm', role: 'Accounts', sourceType: 'WhatsApp', departmentOverride: 'Purchase & Accts' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 10, name: 'P. Manikandan', contactNo: '9952202651', status: 'RNR', sourceType: 'Apna' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 11, name: 'Syamsundar', contactNo: '8667834787', status: 'RNR', sourceType: 'Apna' },
  { date: '2026-12-07', dateLabel: '07.12.2026', sNo: 12, name: 'Mukesh Waran M', contactNo: '7550308486', status: 'RNR', sourceType: 'Apna' },

  // ================= 08.12.2026 =================
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 1, name: 'Chandru', contactNo: '8754888526', overallExp: '6 yrs', location: 'Poothamalli', previousCtc: '42k / 40k', ectc: '50k', interviewDate: '12.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Laser Operator', sourceType: 'DHANUSHIYA', feedback: 'No Answer', colorFlag: 'amber' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 2, name: 'Karthick C', contactNo: '9791180955', status: 'RNR', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 3, name: 'Vishnu Vara Prasad', contactNo: '8667455015', overallExp: '8 yrs', location: 'Hosur', previousCtc: '7.6 LPA', ectc: '58k', interviewDate: '12.12.2026 (Virtual)', status: 'HIGH SALARY', role: 'Design Engineer', sourceType: 'Priya referral', feedback: 'Salary exception High' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 4, name: 'Akhila VB', contactNo: '7358326890', overallExp: '7 yrs quality engineer', location: 'Poonamallee (PG, can relocate)', previousCtc: '30k', ectc: '35k', interviewDate: 'Will confirm the date', status: 'Pending Confirmation', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 5, name: 'Arun', contactNo: '9095325394', overallExp: '5 yrs (2 yrs turbo charger customer quality)', location: 'Perungalathur', previousCtc: '23k', ectc: '24k', status: 'ELECTRONICS', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 6, name: 'Karthi P', contactNo: '8925350476', overallExp: '5.8 yrs quality (Amazon machine)', location: 'Walajabad (PG)', previousCtc: '27k', ectc: '32k', interviewDate: '09.12.2026 (2nd half)', status: 'ELECTRONICS', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 7, name: 'Vignesh S. R.', contactNo: '7904851419', overallExp: '2.8–1.5 yrs compressor machine shop', location: 'Ambattur (own two wheeler)', previousCtc: '23k - 21k', ectc: '22k', interviewDate: '09.12.2026', status: 'LOCATION FAR', role: 'Quality (Jayam)', sourceType: 'Indeed', interviewStatus: 'Call letter sent', feedback: 'Candidate not okay with location — too far', colorFlag: 'red', companyOverride: 'Jayam Industry' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 8, name: 'Sivasakthi M', contactNo: '9597464138', overallExp: '1.6 yrs QA (sheet metal)', location: 'Maraimalai Nagar', previousCtc: '23k CTC - 21k in hand', ectc: '25k', interviewDate: 'Next week yet to confirm', status: 'RNR', sourceType: 'Indeed', colorFlag: 'orange' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 9, name: 'Jasmin Jemila J', contactNo: '7708104894', overallExp: '1.8 yrs automobile part', location: 'Kanniyakumari', status: 'Different domain + no relevant exp', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 10, name: 'Sundera Moorthi', contactNo: '8939367814', overallExp: '1+ yrs', location: 'Mittnamalli', status: 'NOT LOOKING FOR JOB', role: 'CNC Operator', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 11, name: 'Karuppasamy D', contactNo: '9360778127', status: 'RNR', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 12, name: 'Karthikeyan', contactNo: '637423350', status: 'RNR', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 13, name: 'Vallarasu S', contactNo: '90259 09277', overallExp: '4 yrs (PID sheet quality)', location: 'Oragadam', previousCtc: '20k - 19.2k in hand', ectc: '30k', interviewDate: '16.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Quality', sourceType: 'Indeed', feedback: 'In another field (PID sheet)' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 14, name: 'Madhan N', contactNo: '6374699411', overallExp: '4 yrs quality (incoming, supplier)', location: 'Hosur', previousCtc: '25k CTC · 23k in hand', ectc: '30k', interviewDate: '17.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Quality', sourceType: 'Indeed', interviewStatus: 'Call letter sent', colorFlag: 'amber' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 15, name: 'C. Inba Surya Prakash', contactNo: '9677340578', status: 'NOT LOOKING FOR JOB', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 16, name: 'Nibin N', contactNo: '7904501534', status: 'RNR', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 17, name: 'P. Sivaperumal', contactNo: '735958673', overallExp: '7 yrs EMS quality', location: 'Ramapuram', previousCtc: '3 LPA · 24k', ectc: '35k', status: 'FAR LOCATION', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 18, name: 'Vinoth M', contactNo: '9150858788', overallExp: '6 months (design SolidWorks)', location: 'Tambaram (own vehicle)', previousCtc: '4.5 LPA - 33.5k', ectc: '33.5k', interviewDate: '12.12.2026', status: 'Pending Confirmation', role: 'Design Engineer', sourceType: 'LinkedIn', interviewStatus: 'Call letter sent', feedback: 'Not okay with salary package' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 19, name: 'Vijay V. L.', contactNo: '8608856931', status: 'RNR', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 20, name: 'M. Sugumar', contactNo: '74014 78660', overallExp: '5 yrs (4 quality) machine shop', location: 'Medavakkam', previousCtc: '25k - 24.7k in hand', ectc: '30-32k', role: 'Quality (machine shop)', sourceType: 'Indeed', feedback: 'Not okay with shift and long distance', colorFlag: 'red' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 21, name: 'Prasanna P', contactNo: '9788802206', status: 'RNR', role: 'Line Quality', sourceType: 'Apna' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 22, name: 'Gesindha K', contactNo: '9025611351', status: 'RNR', role: 'Line Quality', sourceType: 'Apna' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 23, name: 'Ganesh P', contactNo: '9384652779', role: 'Line Quality', sourceType: 'Apna', feedback: 'Not looking (preparing for govt exams)' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 24, name: 'Richard Nova Y', contactNo: '9486588493', status: 'RNR', role: 'Line Quality', sourceType: 'Apna' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 25, name: 'Saravanan V', contactNo: '8667403852', status: 'RNR', role: 'Line Quality', sourceType: 'Apna' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 26, name: 'Sateesh Babu Dudekula', contactNo: '90000 51799', overallExp: '15+ yrs design', location: 'Hyderabad (can relocate)', previousCtc: '22 LPA · 144k in hand', ectc: '28 LPA', interviewDate: 'Confirmed availability', status: 'HIGH SALARY', role: 'Design Engineer', sourceType: 'LinkedIn', interviewStatus: 'High Salary exception' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 27, name: 'Harikrishna Thiyagarajan', contactNo: '7358487443', overallExp: '2 yrs quality (assembly quality)', location: 'Chennai (Tambaram)', previousCtc: '3 LPA - 24k', ectc: '3.5 LPA', interviewDate: '19.12.2026 (Saturday)', status: 'INTERVIEW SCHEDULED', role: 'Line Quality', sourceType: 'Apna', feedback: 'Age is high', colorFlag: 'amber' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 28, name: 'Dhanalakshmi R', contactNo: '7092860353', status: 'RNR', role: 'Line Quality', sourceType: 'Apna' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 29, name: 'Praveen K', contactNo: '8072834391', overallExp: '3 yrs quality (molding)', location: 'Aladhur', previousCtc: '25k', ectc: '30k', interviewDate: 'No response yet to confirm', status: 'INTERVIEW SCHEDULED', role: 'Line Quality', sourceType: 'Apna' },
  { date: '2026-12-08', dateLabel: '08.12.2026', sNo: 30, name: 'Arun Kumar R', contactNo: '7448423717', status: 'RNR', role: 'Line Quality', sourceType: 'Apna' },

  // ================= 09.12.2026 =================
  { date: '2026-12-09', dateLabel: '09.12.2026', sNo: 1, name: 'Jabarani K', contactNo: '9344235897', status: 'Pending Confirmation', role: 'PPC Documentation', sourceType: 'Indeed', companyOverride: 'SVJ Lasertech' },
  { date: '2026-12-09', dateLabel: '09.12.2026', sNo: 2, name: 'Karthik Karthik', contactNo: '8608917382', overallExp: '12 yrs (quality)', location: 'Trichy', previousCtc: '24k', ectc: '25k', status: 'RNR', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-09', dateLabel: '09.12.2026', sNo: 3, name: 'Dhanalakshmi R', contactNo: '7092860353', status: 'ELECTRONICS', sourceType: 'Apna' },
  { date: '2026-12-09', dateLabel: '09.12.2026', sNo: 4, name: 'Arun', contactNo: '7397611872', overallExp: '4 yrs', location: 'Arakkonam (AJJ)', previousCtc: '22k', ectc: '24k', interviewDate: 'Yet to confirm date', status: 'Pending Confirmation', role: 'Quality', sourceType: 'Indeed' },
  { date: '2026-12-09', dateLabel: '09.12.2026', sNo: 5, name: 'Praveen', contactNo: '90147 32348', interviewDate: 'Asking for company details', status: 'Pending Confirmation' },

  // ================= 10.12.2026 =================
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 1, name: 'Adithyan P J', contactNo: '563392468', location: 'Ajman', status: 'Contacted in Indeed (awaiting update)', role: 'Laser Operator', sourceType: 'Indeed' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 2, name: 'Ajay (Saravana)', contactNo: '8940273127', overallExp: '2 yrs', location: 'Ramanathapuram', interviewDate: 'Already Attended', status: 'CONFIRM THE JOINING DATE', role: 'Laser Operator', sourceType: 'Old Profiles from Durga', interviewStatus: 'Interview Attended', feedback: 'No Respond' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 3, name: 'Chandru A', contactNo: '8778002753', overallExp: '1+ yrs quality (assembly)', ectc: '29k', interviewDate: 'Already Attended', status: 'CONFIRM THE JOINING DATE', role: 'Folding Operator', sourceType: 'Saravana', interviewStatus: 'Interview Attended', feedback: 'Offer confirmation · yet to join', colorFlag: 'green' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 4, name: 'Suriya', contactNo: '9500102279', previousCtc: '28k', ectc: '25k', interviewDate: 'Already Attended', status: 'Salary Issue', role: 'Folding Operator', sourceType: 'Saravana', interviewStatus: 'Interview Attended', feedback: 'Not okay with salary package', colorFlag: 'red' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 5, name: 'Anand Raj', contactNo: '6380710609', ectc: '40k', interviewDate: 'Already Attended', status: 'RNR', role: 'Folding Operator', sourceType: 'Saravana', interviewStatus: 'Interview Attended', feedback: 'After interview awaiting HR update', colorFlag: 'amber' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 6, name: 'Tamil Selvan (Divakar friend)', contactNo: '6382865062', overallExp: '3.2 yrs', location: 'Chennai (Tambaram)', previousCtc: '25k', ectc: '30-35k', interviewDate: 'Already Attended', status: 'NOT INTERESTED', role: 'CMM (Quality)', sourceType: 'Divakar', interviewStatus: 'Interview Attended', feedback: 'Selected (yet to call Monday or Tuesday)', colorFlag: 'green' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 7, name: 'Ashik', contactNo: '9360866473', overallExp: '4.8 yrs (machine shop)', location: 'Villivakkam', previousCtc: '26k - 24k', ectc: '30k', status: 'RNR', role: 'Line Quality (Jayam)', companyOverride: 'Jayam Industry' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 8, name: 'Sridhar', contactNo: '8122999845', overallExp: '5.2 yrs (service eng, supervisor, billing)', location: 'Arakkonam (AJJ)', previousCtc: '24k', ectc: '26k', interviewDate: '17.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Inward & Outward Billing (Jayam)', companyOverride: 'Jayam Industry' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 9, name: 'Sanjay Kanth', contactNo: '6379121568', overallExp: 'Fresher (B.Com)', location: 'Vellore', status: 'NO RELEVANT EXP', role: 'CNC Machine Operator (Jayam)', colorFlag: 'red', companyOverride: 'Jayam Industry' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 10, name: 'Karthikeyan', contactNo: '8072661234', overallExp: '4+ yrs', location: 'Chennai', ectc: '30,450 (gross)', interviewDate: 'Already Attended', status: 'WILL JOIN', role: 'Laser Operator (SVJ)', interviewStatus: 'Interview Attended', feedback: 'Joining in 1 month (workload in previous company)', colorFlag: 'green', companyOverride: 'SVJ Lasertech' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 11, name: 'Sudherasan', contactNo: '8122006313', overallExp: '10 yrs (machine shop & sheet metal quality)', location: 'Coimbatore', previousCtc: '6.06 LPA - 43k', ectc: '50k', interviewDate: '14.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Quality (SVJ)', interviewStatus: 'Call letter sent', companyOverride: 'SVJ Lasertech' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 12, name: 'Dheeran K', contactNo: '9094985172', overallExp: '7 yrs (laser operator, Trumpf)', location: 'Maduravoyal', previousCtc: 'In hand (high salary)', ectc: '20% hike', interviewDate: '14.12.2026 (Monday)', status: 'INTERVIEW SCHEDULED', role: 'Laser Operator', sourceType: 'Indeed', interviewStatus: 'Yet to attend interview' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 13, name: 'Veera Mani', contactNo: '9080851627', overallExp: '7+ yrs', experienceDetail: 'Amada laser & Chinese sensor machine', location: 'Ambattur', previousCtc: '35k', ectc: '40k', role: 'Laser Operator', sourceType: 'Indeed', feedback: 'No payslip yet · speak with MD regarding profile', colorFlag: 'red' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 14, name: 'Shaik Imtiyaz Basha', contactNo: '7013599468', overallExp: '15 yrs (8 yrs laser operator)', location: 'Andhra Pradesh', previousCtc: '90k (POYAT)', ectc: '30k', status: 'YET TO CONFIRM INTERVIEW DATE', role: 'Laser Operator', sourceType: 'Indeed', interviewStatus: 'Yet to confirm date of interview', colorFlag: 'red' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 15, name: 'Deo Joel', contactNo: '88256 34216', overallExp: '1 yr', location: 'Avadi', previousCtc: '20k', ectc: '25k', interviewDate: '17.12.2026', status: 'INTERVIEW SCHEDULED', sourceType: 'Priya referral' },
  { date: '2026-12-10', dateLabel: '10.12.2026', sNo: 16, name: 'Ajith Kumar D', contactNo: '9585619253', overallExp: '10 yrs 2D/3D laser', location: 'Ambattur', previousCtc: '44k (42k in hand)', ectc: '20% hike', interviewDate: '14.12.2026', status: 'RNR', interviewStatus: 'Interview Scheduled', role: 'Laser Operator' },

  // ================= 11.12.2026 =================
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 1, name: 'Varun Kumar J', contactNo: '8668062994', overallExp: '8.5 yrs', experienceDetail: 'Manufacturing (line and design)', location: 'Thiruvottiyur', previousCtc: '40k', ectc: '45k', interviewDate: '12.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Line Quality', sourceType: 'Indeed', feedback: 'Not a match (fitter assembly background)', colorFlag: 'red' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 2, name: 'Saurav Kumar', contactNo: '6287069217', overallExp: '2 yrs', location: 'Vadodara', status: 'LOOKING FOR OTHER LOCATION', role: 'Laser Operator', sourceType: 'Indeed', colorFlag: 'amber' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 3, name: 'Karthik R', contactNo: '8608917382', overallExp: '11 yrs (5 yrs electrical)', location: 'Thirumazhisai', previousCtc: '24k', ectc: '25k', interviewDate: '21.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Line Quality', sourceType: 'Indeed', colorFlag: 'amber' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 4, name: 'Shaik Imtiyaz Basha', contactNo: '7013599468', status: 'RNR', role: 'Laser Operator', sourceType: 'Indeed' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 5, name: 'Ramnath M', contactNo: '6369212534', overallExp: '5 yrs (1 yr laser)', experienceDetail: 'SS fabrication 25mm thickness', location: 'Theyvariyabakam', previousCtc: '40k - 35k in hand', ectc: '40k', interviewDate: '12.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Laser Operator', sourceType: 'Indeed', interviewStatus: 'Yet to get payslip from candidate', colorFlag: 'green' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 6, name: 'Arun Kumar R. A.', contactNo: '8825508568', status: 'CALLBACK', role: 'Laser Operator', sourceType: 'Indeed' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 7, name: 'Antony Raj', contactNo: '7639541648', overallExp: '1 yr (Motoman CVS AR2010)', experienceDetail: 'Own 2 wheeler', location: 'Kodambakkam', previousCtc: '16k', ectc: '20k', status: 'FAR LOCATION', role: 'Robo Welding', sourceType: 'Indeed' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 8, name: 'Joyal J Maliakal', contactNo: '9747150336', overallExp: '1.5 yrs', experienceDetail: 'Programming, cycle time optimization', location: 'Chennai (Kolathur)', previousCtc: '21k', ectc: '35k', interviewDate: 'Next week interview scheduled', status: 'INTERVIEW SCHEDULED', role: 'Robo Welding', sourceType: 'Indeed', colorFlag: 'amber' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 9, name: 'Balakrishnan P', contactNo: '9994586185', overallExp: '9 yrs', experienceDetail: 'Panasonic Robo', location: 'Thiruvallur (TRL)', previousCtc: '32k', ectc: '38k', interviewDate: 'Next week (Wednesday)', status: 'In hospital (health issue)', role: 'Robo Welding', sourceType: 'Indeed' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 10, name: 'Indrakumar M', contactNo: '9677972876', overallExp: '4 yrs Aluminium', status: 'RNR', role: 'Production Supervisor', sourceType: 'Indeed' },
  { date: '2026-12-11', dateLabel: '11.12.2026', sNo: 11, name: 'Bajaragi', contactNo: '7091283306', overallExp: '5 yrs', previousCtc: '40k', ectc: '50k', status: 'HIGH SALARY', role: 'Dispatch Supervisor', sourceType: 'LinkedIn', colorFlag: 'amber' },

  // ================= 12.12.2026 =================
  { date: '2026-12-12', dateLabel: '12.12.2026', sNo: 1, name: 'Dhandapani', contactNo: '9025833475', status: 'NO RELEVANT EXP', role: 'Design Engineer', sourceType: 'Indeed' },
  { date: '2026-12-12', dateLabel: '12.12.2026', sNo: 2, name: 'Arun L', contactNo: '7397611872', status: 'RNR', role: 'Quality (machine shop)', sourceType: 'Indeed' },
  { date: '2026-12-12', dateLabel: '12.12.2026', sNo: 3, name: 'Balaji', contactNo: '9361878450', overallExp: '1 yr Apprentice', experienceDetail: 'AutoCAD, SolidWorks', location: 'Tambaram', previousCtc: '10k', ectc: '20k', status: 'YET TO CONFIRM INTERVIEW DATE', role: 'Design Engineer', sourceType: 'Indeed' },
  { date: '2026-12-12', dateLabel: '12.12.2026', sNo: 4, name: 'Shaik Althaf', contactNo: '7671893652', status: 'RNR', role: 'Design Engineer', sourceType: 'Indeed' },
  { date: '2026-12-12', dateLabel: '12.12.2026', sNo: 5, name: 'Jayaprakash R', contactNo: '9087586237', status: 'RNR', role: 'Design Engineer', sourceType: 'Indeed' },
  { date: '2026-12-12', dateLabel: '12.12.2026', sNo: 6, name: 'Sanjay Kanth', contactNo: '6379121568', overallExp: '1.5 yrs career', location: 'Vellore', previousCtc: '16k', ectc: 'As per industry', status: 'RNR', role: 'CNC Operator', sourceType: 'Indeed' },
  { date: '2026-12-12', dateLabel: '12.12.2026', sNo: 7, name: 'Lakshmikanthan A. N.', contactNo: '8124840595', overallExp: '8 yrs', experienceDetail: 'Fabrication assembly', location: 'Sriperumbudur', previousCtc: '35k', ectc: '40k+', interviewDate: 'Wednesday 16.12.26', status: 'INTERVIEW SCHEDULED', role: 'PPC Senior Executive', sourceType: 'Indeed' },

  // ================= 14.12.2026 =================
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 1, name: 'Karaun', contactNo: 'Not listed', interviewDate: 'Already Attended Interview', status: 'RNR', role: 'Quality', feedback: 'NO ANSWER' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 2, name: 'K Jyothi Babu', contactNo: 'Not listed', overallExp: '23 yrs', location: 'Villivakkam', previousCtc: '50k', ectc: 'As per company', interviewDate: '15.12.26', status: 'HIGH SALARY', role: 'Invoice', feedback: 'High Salary' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 3, name: 'Rengarajan V', contactNo: '78100 06048', status: 'RNR', feedback: 'High profile and package' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 4, name: 'Niranjini B', contactNo: '96290 06366', status: 'RNR' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 5, name: 'Mohammed Gulzar', contactNo: '814733560, 737312323', overallExp: '15+ yrs', status: 'RNR' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 6, name: 'M. Balamurugan', contactNo: '7094050896', overallExp: '2 yrs 7 months', location: 'Kilpauk', previousCtc: '13k', ectc: '20k', interviewDate: '17.12.2026', status: 'RNR', role: 'Line Quality' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 7, name: 'Veeramani Kannan', contactNo: '6380616963', status: 'RNR', role: 'Line Quality' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 8, name: 'Ashok Kumar K R', contactNo: '9025420790', overallExp: '1 yr (quality, injection molding)', previousCtc: '29k', ectc: 'As per company', interviewDate: 'Next week 26th', status: 'INTERVIEW SCHEDULED', role: 'Line Quality', feedback: 'Not relevant' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 9, name: 'Ganesh Kumar', contactNo: 'Not listed', status: 'RNR', role: 'Line Quality' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 10, name: 'K. Pandian', contactNo: '9578895510', status: 'Retired person', role: 'Line Quality', feedback: 'Age is high' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 11, name: 'Abi Krishnan', contactNo: '9363360670', overallExp: '3 yrs (2 yrs assembly)', location: 'Perambur', previousCtc: '25k', ectc: '30k', interviewDate: '19.12.26', status: 'INTERVIEW SCHEDULED', role: 'Line Quality / Supervisor' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 12, name: 'Sengalakaruppasamy', contactNo: '9360197283', overallExp: '7 yrs (sheet metal, heavy fabrication)', location: 'Thiruvallur (TRL)', previousCtc: '40k - 38k', ectc: '50k', interviewDate: '18.12.26', status: 'INTERVIEW SCHEDULED', role: 'Production Supervisor', departmentOverride: 'Production' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 13, name: 'Dilli Raj M', contactNo: '8667845591', overallExp: '6 yrs', experienceDetail: 'Admin and purchase (2 wheeler)', location: 'Periyapalayam', previousCtc: '36,500', ectc: '20% hike', interviewDate: '17.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Purchase' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 14, name: 'Jagadeeswaran M', contactNo: '8608476378', status: 'RNR' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 15, name: 'D. Vignesh', contactNo: '7845473647', status: 'RNR', role: 'Accounts' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 16, name: 'M. Shanmugam', contactNo: '9866326104', overallExp: '7 yrs', location: 'Gummidipoondi', previousCtc: '28k', ectc: '32k', interviewDate: '18.12.2026', status: 'INTERVIEW SCHEDULED', role: 'PPC' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 17, name: 'Nagarajan Padmanaban', contactNo: '81909 14331', location: 'Mandaveli', previousCtc: '20k', ectc: '26k', interviewDate: 'Candidate not okay with location', status: 'RNR', feedback: 'Not okay with location' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 18, name: 'Md Kaif', contactNo: '8637612533', status: 'RNR' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 19, name: 'Santhosh G', contactNo: 'Not listed', status: 'RNR' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 20, name: 'Madhan', contactNo: 'Not listed', ectc: '20k', interviewDate: 'Attended Interview', status: 'WILL JOIN', role: 'Laser Operator', feedback: 'Will join after 20th', colorFlag: 'green' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 21, name: 'Ponnapudi Durga Prasad', contactNo: '8074205940', status: 'RNR', role: 'Robo Welding' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 22, name: 'Jishnu Meethal', contactNo: '95671 85030', overallExp: '1 yr', experienceDetail: 'AMR', location: 'Chennai (Tambaram)', previousCtc: '2 LPA', ectc: '4 LPA', interviewDate: '15.12.2026', status: 'RNR', role: 'Robo Welding' },
  { date: '2026-12-14', dateLabel: '14.12.2026', sNo: 23, name: 'Divyash', contactNo: 'Not listed', status: 'RNR' },

  // ================= 16.12.2026 =================
  { date: '2026-12-16', dateLabel: '16.12.2026', sNo: 1, name: 'Girisankar', contactNo: '8248441514', overallExp: 'Fresher', experienceDetail: 'Modelling, assembly, SolidWorks', location: 'Ambattur', ectc: '20k', interviewDate: '18.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Design Engineer', sourceType: 'Own Source' },
  { date: '2026-12-16', dateLabel: '16.12.2026', sNo: 2, name: 'Visuvakanth', contactNo: '7604931946', overallExp: 'Fresher', location: 'Vadapalani', ectc: 'As per industry standard', interviewDate: 'Yet to confirm date', status: 'RNR', role: 'CNC / VMC (Jayam)', sourceType: 'Indeed', companyOverride: 'Jayam Industry' },
  { date: '2026-12-16', dateLabel: '16.12.2026', sNo: 3, name: 'Jishnu Meethal', contactNo: '95671 85030', status: 'RNR' },
  { date: '2026-12-16', dateLabel: '16.12.2026', sNo: 4, name: 'Rajasekar Surendran', contactNo: '7094717738', overallExp: 'Fresher', location: 'Chennai (Perungalathur)', ectc: '3–3.5 LPA', interviewDate: '14.12.2026', status: 'RNR', role: 'Purchase Executive' },
  { date: '2026-12-16', dateLabel: '16.12.2026', sNo: 5, name: 'Saran Balaji', contactNo: '861 054 9468', location: 'Tiruttani', previousCtc: '19k', interviewDate: '16.12.26', status: 'INTERVIEW SCHEDULED', role: 'Data Entry (Jayam)', sourceType: 'Indeed', feedback: 'Waiting List', colorFlag: 'amber', companyOverride: 'Jayam Industry' },

  // ================= 17.12.2026 =================
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 1, name: 'Arun', contactNo: '7397 611 872', overallExp: '4+ yrs quality', location: 'Tirumullaivoyal', ectc: '20-25K', interviewDate: '17.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Quality' },
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 2, name: 'Manikandan Parthasarathy', contactNo: '9952202651', overallExp: '4.5 yrs', experienceDetail: '2 yrs fabrication, 1.5 yrs PPC', location: 'Thiruvallur (TRL)', previousCtc: '29k', ectc: '30K', status: 'INTERVIEW SCHEDULED', role: 'PPC / Fabrication', departmentOverride: 'PPC & Billing' },
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 3, name: 'Sreemathi', contactNo: '9790719728', overallExp: '10 yrs (purchase)', experienceDetail: 'Tally ERP', location: 'Kolumedu', previousCtc: '38k - 36k', ectc: '45k', interviewDate: '18.12.26', status: 'HIGH SALARY', role: 'Purchase' },
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 4, name: 'Nithish Kumar S', contactNo: '6382175470', status: 'RNR' },
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 5, name: 'Jayaprakash B', contactNo: '8098525746', overallExp: '6 yrs', experienceDetail: 'Press shop (hydraulic)', location: 'Arakkonam (AJJ)', previousCtc: '24k', ectc: '25k', interviewDate: '18.12.2026', status: 'INTERVIEW SCHEDULED', role: 'Production' },
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 6, name: 'Thirumani Ganesan', contactNo: '9791679179', status: 'RNR' },
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 7, name: 'Saravanan', contactNo: '7358462830', overallExp: '1.5 yrs injection molding, 6m CNC', location: 'Poonamallee', previousCtc: '20k', ectc: '20k', status: 'RNR', role: 'CNC Operator', departmentOverride: 'Laser & CNC' },
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 8, name: 'Nithish Kumar R', contactNo: '96294 72241', overallExp: '1 yr', experienceDetail: 'Sheet metal designing', location: 'Coimbatore', previousCtc: '22k', ectc: '25-28k', interviewDate: '17.12.2026', status: 'Yet to confirm virtual interview timing', role: 'Design Engineer' },
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 9, name: 'Sakthivel R', contactNo: '80157 12284', overallExp: 'Fresher (Veltech refer)', location: 'Madurai', ectc: 'As per industry', status: 'YET TO CONFIRM INTERVIEW DATE', role: 'Design Engineer' },
  { date: '2026-12-17', dateLabel: '17.12.2026', sNo: 10, name: 'Abdulameedh', contactNo: '5203279, 7904500000', status: 'Pending Confirmation' },
];

export const INITIAL_CANDIDATES: Candidate[] = RAW_CANDIDATES.map((raw, idx) => {
  const role = raw.role || 'General / Unassigned';
  const status = raw.status || 'Pending Confirmation';
  const department =
    raw.departmentOverride || inferDepartment(role, raw.overallExp || '', raw.experienceDetail || '');
  const company = raw.companyOverride || inferCompany(role, raw.feedback || '');
  const { channel, recruiter } = normalizeSourceChannel(raw.sourceType || '');
  const statusGroup = inferStatusGroup(
    status,
    raw.interviewStatus || '',
    raw.feedback || '',
    raw.interviewDate || ''
  );
  const stageProgress = computeStageProgress(
    statusGroup,
    raw.interviewStatus || '',
    raw.interviewDate || ''
  );

  return {
    id: `cand-${raw.date}-${raw.sNo}-${idx + 1}`,
    date: raw.date,
    dateLabel: raw.dateLabel,
    sNo: raw.sNo,
    name: raw.name,
    contactNo: raw.contactNo,
    overallExp: raw.overallExp || '—',
    experienceDetail: raw.experienceDetail || '—',
    location: raw.location || '—',
    previousCtc: raw.previousCtc || '—',
    ectc: raw.ectc || '—',
    interviewDate: raw.interviewDate || '—',
    status,
    statusGroup,
    role,
    department,
    company,
    sourceType: raw.sourceType || 'Direct',
    sourceChannel: channel,
    recruiter,
    interviewStatus: raw.interviewStatus || '—',
    feedback: raw.feedback || '—',
    colorFlag: raw.colorFlag || 'none',
    stageProgress,
  };
});

// Sheet 2: Recruitment Details of SVJ Lasertech and Jayam Industry
export const INITIAL_POSITIONS: OpenPosition[] = [
  {
    id: 'pos-svj-1',
    company: 'SVJ Lasertech',
    role: 'Line Supervisor',
    department: 'Production',
    openings: 2,
    filled: 0,
    experience: 'Not specified',
    priority: 'High',
    notes: 'Shop-floor shift coordination, production planning & operator oversight',
  },
  {
    id: 'pos-svj-2',
    company: 'SVJ Lasertech',
    role: 'PPC Documentation',
    department: 'PPC & Billing',
    openings: 2,
    filled: 0,
    experience: 'Not specified',
    priority: 'High',
    notes: 'Production planning & control tracking sheets and dispatch paperwork',
  },
  {
    id: 'pos-svj-3',
    company: 'SVJ Lasertech',
    role: 'Design Engineer',
    department: 'Design Eng.',
    openings: 1,
    filled: 0,
    experience: 'Experience',
    priority: 'Medium',
    notes: 'Sheet metal designing, AutoCAD & SolidWorks proficiency required',
  },
  {
    id: 'pos-jayam-1',
    company: 'Jayam Industry',
    role: 'Line Supervisor',
    department: 'Production',
    openings: 2,
    filled: 0,
    experience: 'Fresher - Experience',
    priority: 'High',
    notes: 'Manufacturing line supervision and attendance coordination',
  },
  {
    id: 'pos-jayam-2',
    company: 'Jayam Industry',
    role: 'Line Quality',
    department: 'Quality',
    openings: 2,
    filled: 0,
    experience: 'Fresher - Experience',
    priority: 'High',
    notes: 'In-line inspection, PDI checks, and sheet metal quality compliance',
  },
];

// Sheet 3: Day to Day Activities of HR (07.12.2026 - 14.12.2026)
interface RawActivity {
  date: string;
  dateLabel: string;
  task: string;
  category: ActivityCategory;
  company?: AssignedCompany;
}

const RAW_ACTIVITIES: RawActivity[] = [
  // 07.12.2026
  { date: '2026-12-07', dateLabel: '07.12.2026', task: 'Understand the company profile, manufacturing activities, and business operations.', category: 'Operations' },
  { date: '2026-12-07', dateLabel: '07.12.2026', task: 'Conduct shop-floor visits to understand actual production activities.', category: 'Operations' },
  { date: '2026-12-07', dateLabel: '07.12.2026', task: 'Understand manpower strength and workforce allocation in each department.', category: 'Operations' },
  { date: '2026-12-07', dateLabel: '07.12.2026', task: 'Identify vacant positions and manpower shortages across teams.', category: 'Operations' },
  { date: '2026-12-07', dateLabel: '07.12.2026', task: 'Observe employee working conditions, shift arrangements, and operational requirements.', category: 'Operations' },
  { date: '2026-12-07', dateLabel: '07.12.2026', task: 'Review and identify immediate and future manpower requirements separately for SVJ and Jayam.', category: 'Meetings' },
  { date: '2026-12-07', dateLabel: '07.12.2026', task: 'Identify the skills and technical knowledge required for different production roles.', category: 'Documentation' },
  { date: '2026-12-07', dateLabel: '07.12.2026', task: 'Source candidates through LinkedIn, Apna, Indeed, and other recruitment platforms.', category: 'Sourcing' },

  // 08.12.2026
  { date: '2026-12-08', dateLabel: '08.12.2026', task: 'Candidate Follow-ups: Contacted candidates regarding job opportunities and availability.', category: 'Screening' },
  { date: '2026-12-08', dateLabel: '08.12.2026', task: 'Indeed Follow-ups: Reviewed applications and followed up with applicants.', category: 'Sourcing' },
  { date: '2026-12-08', dateLabel: '08.12.2026', task: 'Email Communication: Sent and responded to recruitment-related emails.', category: 'Documentation' },
  { date: '2026-12-08', dateLabel: '08.12.2026', task: 'Resume Screening: Reviewed resumes and shortlisted suitable candidates.', category: 'Screening' },
  { date: '2026-12-08', dateLabel: '08.12.2026', task: 'Candidate Sourcing: Sourced candidates through Indeed, Apna, Nithra, and other platforms.', category: 'Sourcing' },
  { date: '2026-12-08', dateLabel: '08.12.2026', task: 'Interview Scheduling: Coordinated and scheduled face-to-face interviews.', category: 'Interviews' },
  { date: '2026-12-08', dateLabel: '08.12.2026', task: 'Interview Follow-ups: Confirmed availability of candidates with scheduled interviews.', category: 'Interviews' },
  { date: '2026-12-08', dateLabel: '08.12.2026', task: 'Call Letter: Prepared and sent call letters to shortlisted candidates.', category: 'Documentation' },

  // 09.12.2026
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Interview Follow-ups: Confirmed availability for scheduled candidates.', category: 'Interviews' },
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Mail & Job Board Review: Checked emails and reviewed job portal applications.', category: 'Sourcing' },
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Job Posting: Created and posted job vacancies on recruitment platforms.', category: 'Sourcing' },
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Skill Set Identification: Identified required skills and qualifications for vacant positions.', category: 'Documentation' },
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Job Description Preparation: Created and updated JDs based on company requirements.', category: 'Documentation' },
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Candidate Profile Review: Reviewed candidate profiles and resumes for required positions.', category: 'Screening' },
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Candidate Screening: Shortlisted suitable candidates based on skills and experience.', category: 'Screening' },
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Cross-checked employee overtime (OT) details for SVJ against attendance and shift timings.', category: 'Payroll / OT', company: 'SVJ Lasertech' },
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Verified daily attendance and working hours; identified discrepancies in OT entries.', category: 'Payroll / OT', company: 'SVJ Lasertech' },
  { date: '2026-12-09', dateLabel: '09.12.2026', task: 'Coordinated with concerned departments for clarifications and updated OT details for payroll.', category: 'Payroll / OT', company: 'SVJ Lasertech' },

  // 10.12.2026
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Followed up with candidates regarding interview schedules and job opportunities.', category: 'Interviews' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Posted job vacancies on various job portals.', category: 'Sourcing' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Conducted cold calls for candidate sourcing.', category: 'Sourcing' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Screened candidate resumes and shortlisted suitable profiles.', category: 'Screening' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Conducted initial candidate screening interviews.', category: 'Screening' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Coordinated salary-related discussions and verification work.', category: 'Payroll / OT' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Scheduled interviews for shortlisted candidates.', category: 'Interviews' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Prepared role-specific screening questionnaires for each job position.', category: 'Documentation' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Attended a meeting with the MD from 12:20 PM to 1:30 PM.', category: 'Meetings' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Discussed and noted manpower requirements for Jayam Engineering Industries and SVJ Lasertech.', category: 'Meetings' },
  { date: '2026-12-10', dateLabel: '10.12.2026', task: 'Created job posts for the newly identified manpower requirements.', category: 'Sourcing' },

  // 11.12.2026
  { date: '2026-12-11', dateLabel: '11.12.2026', task: 'Screened and reviewed resumes for Production Supervisor and manufacturing roles.', category: 'Screening' },
  { date: '2026-12-11', dateLabel: '11.12.2026', task: 'Evaluated candidate profiles based on experience, technical skills, and job requirements.', category: 'Screening' },
  { date: '2026-12-11', dateLabel: '11.12.2026', task: 'Identified suitable candidates for Production, PPC, Planning, and Quality positions.', category: 'Sourcing' },
  { date: '2026-12-11', dateLabel: '11.12.2026', task: 'Prepared screening and technical interview questions for the Production Supervisor role.', category: 'Documentation' },
  { date: '2026-12-11', dateLabel: '11.12.2026', task: 'Prepared and shared face-to-face interview invitation format for shortlisted candidates.', category: 'Interviews' },
  { date: '2026-12-11', dateLabel: '11.12.2026', task: 'Coordinated interview requirements including updated CV and last three months salary slips.', category: 'Interviews' },
  { date: '2026-12-11', dateLabel: '11.12.2026', task: 'Reviewed accommodation requirements and willingness to stay in company-provided housing.', category: 'Operations' },
  { date: '2026-12-11', dateLabel: '11.12.2026', task: 'Prepared Job Description for Quality Engineer / Quality Inspector positions at SVJ Lasertech.', category: 'Documentation', company: 'SVJ Lasertech' },
  { date: '2026-12-11', dateLabel: '11.12.2026', task: 'Identified key technical skills for Sheet Metal, Fabrication, Machine Shop, and PDI Quality.', category: 'Documentation' },

  // 12.12.2026
  { date: '2026-12-12', dateLabel: '12.12.2026', task: 'Attended the morning meeting with the MD and team to discuss HR and recruitment priorities.', category: 'Meetings' },
  { date: '2026-12-12', dateLabel: '12.12.2026', task: 'Followed up with candidates scheduled for interviews and confirmed availability.', category: 'Interviews' },
  { date: '2026-12-12', dateLabel: '12.12.2026', task: 'Conducted cold calls to potential candidates for current job openings.', category: 'Sourcing' },
  { date: '2026-12-12', dateLabel: '12.12.2026', task: 'Screened and shortlisted candidate profiles based on job requirements.', category: 'Screening' },
  { date: '2026-12-12', dateLabel: '12.12.2026', task: 'Arranged and organized candidate profiles for different departments and positions.', category: 'Documentation' },
  { date: '2026-12-12', dateLabel: '12.12.2026', task: 'Updated and maintained the recruitment Excel tracker with candidate details and status.', category: 'Documentation' },
  { date: '2026-12-12', dateLabel: '12.12.2026', task: 'Coordinated recruitment activities and followed up on pending candidate responses.', category: 'Screening' },

  // 13.12.2026
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Followed up with candidates regarding interview schedules and job opportunities.', category: 'Interviews' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Posted job vacancies on various job portals.', category: 'Sourcing' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Conducted cold calls for candidate sourcing.', category: 'Sourcing' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Screened candidate resumes and shortlisted suitable profiles.', category: 'Screening' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Conducted initial candidate screening interviews.', category: 'Screening' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Coordinated salary-related discussions.', category: 'Payroll / OT' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Scheduled interviews for shortlisted candidates.', category: 'Interviews' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Prepared role-specific screening questionnaires for each job position.', category: 'Documentation' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Attended a meeting with the MD from 12:20 PM to 1:30 PM.', category: 'Meetings' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Reviewed manpower requirements for Jayam Engineering Industries and SVJ Lasertech.', category: 'Meetings' },
  { date: '2026-12-13', dateLabel: '13.12.2026', task: 'Created job posts for the identified manpower requirements.', category: 'Sourcing' },

  // 14.12.2026
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Attended morning meeting with HR Head to discuss daily activities and recruitment priorities.', category: 'Meetings' },
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Participated in meeting with MD regarding manpower requirements and HR operations.', category: 'Meetings' },
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Sourced candidates through various job portals and recruitment platforms.', category: 'Sourcing' },
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Screened resumes and shortlisted suitable candidates based on job requirements.', category: 'Screening' },
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Conducted initial HR screening and candidate follow-ups.', category: 'Screening' },
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Scheduled interviews for shortlisted candidates.', category: 'Interviews' },
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Created and posted job vacancies on various job boards.', category: 'Sourcing' },
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Attended HR meetings and discussed ongoing HR activities and administrative processes.', category: 'Meetings' },
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Discussed employee discipline, punctuality, and attendance management.', category: 'Operations' },
  { date: '2026-12-14', dateLabel: '14.12.2026', task: 'Reviewed overall HR processes and discussed improvements in HR operations and coordination.', category: 'Operations' },
];

export const INITIAL_ACTIVITIES: DailyActivity[] = RAW_ACTIVITIES.map((a, idx) => ({
  id: `act-${a.date}-${idx + 1}`,
  date: a.date,
  dateLabel: a.dateLabel,
  task: a.task,
  category: a.category,
  owner: 'HR Lead',
  company: a.company || 'Shared',
  completed: true,
}));

export const DEFAULT_CUSTOM_OPTIONS = {
  statuses: [
    'INTERVIEW SCHEDULED',
    'SHORTLISTED',
    'WILL JOIN',
    'CONFIRM THE JOINING DATE',
    'YET TO CONFIRM INTERVIEW DATE',
    'Pending Confirmation',
    'CALLBACK',
    'RNR',
    'HIGH SALARY',
    'LOCATION FAR',
    'NO RELEVANT EXP',
    'NOT INTERESTED',
    'NOT LOOKING FOR JOB',
  ],
  companies: ['SVJ Lasertech', 'Jayam Industry', 'Shared'],
  departments: [
    'Quality',
    'Laser & CNC',
    'Design Eng.',
    'Production',
    'PPC & Billing',
    'Purchase & Accts',
  ],
  activityCategories: [
    'Sourcing',
    'Screening',
    'Interviews',
    'Meetings',
    'Documentation',
    'Operations',
    'Payroll / OT',
  ],
};

export const EMPTY_CUSTOM_OPTIONS = {
  statuses: [
    'INTERVIEW SCHEDULED',
    'SHORTLISTED',
    'WILL JOIN',
    'Pending Confirmation',
    'RNR',
    'NOT INTERESTED',
  ],
  companies: ['My Company'],
  departments: ['Engineering', 'Operations', 'Sales', 'HR'],
  activityCategories: ['Sourcing', 'Screening', 'Interviews', 'Meetings', 'Admin'],
};

const PALETTE_SWATCHES = [
  { hex: '#4B45A8', soft: 'bg-indigo-100 dark:bg-indigo-950/60', text: 'text-indigo-800 dark:text-indigo-200' },
  { hex: '#06B6D4', soft: 'bg-cyan-100 dark:bg-cyan-950/60', text: 'text-cyan-800 dark:text-cyan-200' },
  { hex: '#FF8A65', soft: 'bg-orange-100 dark:bg-orange-950/60', text: 'text-orange-800 dark:text-orange-200' },
  { hex: '#10B981', soft: 'bg-emerald-100 dark:bg-emerald-950/60', text: 'text-emerald-800 dark:text-emerald-200' },
  { hex: '#8B5CF6', soft: 'bg-violet-100 dark:bg-violet-950/60', text: 'text-violet-800 dark:text-violet-200' },
  { hex: '#EC4899', soft: 'bg-pink-100 dark:bg-pink-950/60', text: 'text-pink-800 dark:text-pink-200' },
];

export function getDeptColor(index: number) {
  return PALETTE_SWATCHES[index % PALETTE_SWATCHES.length];
}

