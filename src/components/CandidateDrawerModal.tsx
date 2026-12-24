import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  computeStageProgress,
  inferStatusGroup,
  normalizeSourceChannel,
} from '../data/recruitmentData';
import type {
  Candidate,
  ColorFlag,
  CustomOptionLists,
} from '../types';
import { CustomSelectWithAdd } from './CustomSelectWithAdd';

interface CandidateDrawerModalProps {
  open: boolean;
  candidate: Candidate | null;
  onClose: () => void;
  onSave: (candidate: Candidate, isNew: boolean) => void;
  onDelete: (id: string) => void;
  nextSNo: number;
  options: CustomOptionLists;
  onAddStatus: (val: string) => void;
  onAddCompany: (val: string) => void;
  onAddDepartment: (val: string) => void;
}

const FLAG_OPTIONS: Array<{ value: ColorFlag; label: string; dot: string }> = [
  { value: 'none', label: 'None', dot: 'bg-slate-300 dark:bg-slate-600' },
  { value: 'green', label: 'Positive / Joining', dot: 'bg-emerald-500' },
  { value: 'amber', label: 'Waiting / Follow-up', dot: 'bg-amber-400' },
  { value: 'orange', label: 'Pending / Issue', dot: 'bg-orange-500' },
  { value: 'red', label: 'Rejected / Mismatch', dot: 'bg-red-500' },
];

export function CandidateDrawerModal({
  open,
  candidate,
  onClose,
  onSave,
  onDelete,
  nextSNo,
  options,
  onAddStatus,
  onAddCompany,
  onAddDepartment,
}: CandidateDrawerModalProps) {
  const isNew = !candidate;
  const [name, setName] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [company, setCompany] = useState(options.companies[0] || 'My Company');
  const [department, setDepartment] = useState(options.departments[0] || 'Operations');
  const [role, setRole] = useState('');
  const [overallExp, setOverallExp] = useState('');
  const [experienceDetail, setExperienceDetail] = useState('');
  const [location, setLocation] = useState('');
  const [previousCtc, setPreviousCtc] = useState('');
  const [ectc, setEctc] = useState('');
  const [interviewDate, setInterviewDate] = useState('');
  const [status, setStatus] = useState(options.statuses[0] || 'INTERVIEW SCHEDULED');
  const [sourceType, setSourceType] = useState('Indeed');
  const [interviewStatus, setInterviewStatus] = useState('');
  const [feedback, setFeedback] = useState('');
  const [colorFlag, setColorFlag] = useState<ColorFlag>('none');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (candidate) {
      setName(candidate.name);
      setContactNo(candidate.contactNo);
      setDate(candidate.date);
      setCompany(candidate.company);
      setDepartment(candidate.department);
      setRole(candidate.role);
      setOverallExp(candidate.overallExp === '—' ? '' : candidate.overallExp);
      setExperienceDetail(candidate.experienceDetail === '—' ? '' : candidate.experienceDetail);
      setLocation(candidate.location === '—' ? '' : candidate.location);
      setPreviousCtc(candidate.previousCtc === '—' ? '' : candidate.previousCtc);
      setEctc(candidate.ectc === '—' ? '' : candidate.ectc);
      setInterviewDate(candidate.interviewDate === '—' ? '' : candidate.interviewDate);
      setStatus(candidate.status);
      setSourceType(candidate.sourceType);
      setInterviewStatus(candidate.interviewStatus === '—' ? '' : candidate.interviewStatus);
      setFeedback(candidate.feedback === '—' ? '' : candidate.feedback);
      setColorFlag(candidate.colorFlag);
    } else {
      setName('');
      setContactNo('');
      setDate(new Date().toISOString().slice(0, 10));
      setCompany(options.companies[0] || 'My Company');
      setDepartment(options.departments[0] || 'Operations');
      setRole('');
      setOverallExp('');
      setExperienceDetail('');
      setLocation('');
      setPreviousCtc('');
      setEctc('');
      setInterviewDate('');
      setStatus(options.statuses[0] || 'INTERVIEW SCHEDULED');
      setSourceType('Indeed');
      setInterviewStatus('');
      setFeedback('');
      setColorFlag('none');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, candidate]);

  if (!open) return null;

  function formatDateLabel(isoDate: string): string {
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Candidate name is required.');
      return;
    }
    const statusClean = status.trim() || 'Pending Confirmation';
    const intStatusClean = interviewStatus.trim();
    const feedbackClean = feedback.trim();
    const intDateClean = interviewDate.trim();
    const { channel, recruiter } = normalizeSourceChannel(sourceType);
    const statusGroup = inferStatusGroup(statusClean, intStatusClean, feedbackClean, intDateClean);
    const stageProgress = computeStageProgress(statusGroup, intStatusClean, intDateClean);

    const saved: Candidate = {
      id: candidate ? candidate.id : `cand-${Date.now()}`,
      date,
      dateLabel: formatDateLabel(date),
      sNo: candidate ? candidate.sNo : nextSNo,
      name: name.trim(),
      contactNo: contactNo.trim() || 'Not listed',
      overallExp: overallExp.trim() || '-',
      experienceDetail: experienceDetail.trim() || '-',
      location: location.trim() || '-',
      previousCtc: previousCtc.trim() || '-',
      ectc: ectc.trim() || '-',
      interviewDate: intDateClean || '-',
      status: statusClean,
      statusGroup,
      role: role.trim() || 'General',
      department,
      company,
      sourceType: sourceType.trim() || 'Direct',
      sourceChannel: channel,
      recruiter,
      interviewStatus: intStatusClean || '-',
      feedback: feedbackClean || '-',
      colorFlag,
      stageProgress,
    };
    onSave(saved, isNew);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]">
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={isNew ? 'Add Candidate' : `Edit ${candidate?.name}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {isNew ? 'Add Candidate Record' : candidate?.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isNew
                ? 'Use the + buttons beside Status, Company, or Department to create custom entries.'
                : `${candidate?.department} | ${candidate?.company} | Logged ${candidate?.dateLabel}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {formError && (
            <div className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl px-3.5 py-2.5">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Candidate Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Arun Kumar"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Contact Number
              </label>
              <input
                type="text"
                value={contactNo}
                onChange={(e) => setContactNo(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full px-3 py-2 text-sm font-mono-num rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Logged Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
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
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <CustomSelectWithAdd
                value={status}
                onChange={setStatus}
                options={options.statuses}
                onAddOption={onAddStatus}
                ariaLabel="Status"
                placeholder="New status..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Role
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Line Quality"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Source / Referrer
              </label>
              <input
                type="text"
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value)}
                placeholder="Indeed, LinkedIn, Referral..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Overall Experience
              </label>
              <input
                type="text"
                value={overallExp}
                onChange={(e) => setOverallExp(e.target.value)}
                placeholder="e.g. 4 yrs quality"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Chennai"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Previous CTC
              </label>
              <input
                type="text"
                value={previousCtc}
                onChange={(e) => setPreviousCtc(e.target.value)}
                placeholder="e.g. 25k"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Expected CTC (ECTC)
              </label>
              <input
                type="text"
                value={ectc}
                onChange={(e) => setEctc(e.target.value)}
                placeholder="e.g. 30k"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Interview Date
              </label>
              <input
                type="text"
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
                placeholder="e.g. 19.12.2026"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Interview Status
              </label>
              <input
                type="text"
                value={interviewStatus}
                onChange={(e) => setInterviewStatus(e.target.value)}
                placeholder="Call letter sent / Attended"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Technical / Experience Notes
            </label>
            <input
              type="text"
              value={experienceDetail}
              onChange={(e) => setExperienceDetail(e.target.value)}
              placeholder="Skills, software, equipment experience..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              HR Feedback / Remarks
            </label>
            <textarea
              rows={2}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Salary discussion, waiting list notes, joining confirmation..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Row Flag Color
            </label>
            <div className="flex flex-wrap gap-2">
              {FLAG_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setColorFlag(opt.value)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                    colorFlag === opt.value
                      ? 'border-[#4B45A8] bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/50 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-sm ${opt.dot}`} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            {!isNew && candidate ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(candidate.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white cursor-pointer"
              >
                {isNew ? 'Add Candidate' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
