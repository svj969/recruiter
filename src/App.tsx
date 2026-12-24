import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  CalendarDays,
  Download,
  Home,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ActivitiesView } from './components/ActivitiesView';
import { BulkUploadModal } from './components/BulkUploadModal';
import { CandidateDrawerModal } from './components/CandidateDrawerModal';
import { CandidatesTableView } from './components/CandidatesTableView';
import { CustomSelectWithAdd } from './components/CustomSelectWithAdd';
import { ExportModal } from './components/ExportModal';
import { LoginPage } from './components/LoginPage';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PositionsView } from './components/PositionsView';
import { RecruiterKpiView } from './components/RecruiterKpiView';
import {
  computeStageProgress,
  DEFAULT_CUSTOM_OPTIONS,
  inferStatusGroup,
} from './data/recruitmentData';
import type {
  ActiveTab,
  Candidate,
  CandidateStatusGroup,
  CustomOptionLists,
  DailyActivity,
  HrUser,
  OpenPosition,
} from './types';
import {
  computeDepartmentStats,
  computeKpiSummary,
  computeRecruiterKpis,
  getInitials,
} from './utils/analytics';
import {
  type AuthBackendMode,
  initializeAuth,
  loadWorkspaceForUser,
  logoutHrUser,
  saveSession,
  saveWorkspaceForUser,
} from './utils/auth';
import type { BulkMergeResult } from './utils/bulkImport';

const STORAGE_THEME_KEY = 'recruiter_theme_v2';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<AuthBackendMode>('local');
  const [initialAccountsCount, setInitialAccountsCount] = useState(0);
  const [user, setUser] = useState<HrUser | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Per-user isolated workspace state
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [positions, setPositions] = useState<OpenPosition[]>([]);
  const [activities, setActivities] = useState<DailyActivity[]>([]);
  const [options, setOptions] = useState<CustomOptionLists>(DEFAULT_CUSTOM_OPTIONS);
  const [orgName, setOrgName] = useState('Recruitment Workspace');
  const [workspaceLoadedFor, setWorkspaceLoadedFor] = useState<string | null>(null);

  // Real-time filters (NO Reset buttons anywhere!)
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All');
  const [statusGroupFilter, setStatusGroupFilter] = useState<CandidateStatusGroup | 'All'>('All');

  // Modals & toast
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem(STORAGE_THEME_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(STORAGE_THEME_KEY, 'light');
    }
  }, [darkMode]);

  // Initialize auth backend (Vercel MongoDB API or static preview localStorage)
  useEffect(() => {
    let active = true;
    initializeAuth()
      .then((state) => {
        if (!active) return;
        setAuthMode(state.mode);
        setInitialAccountsCount(state.accountsCount);
        setUser(state.user);
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load workspace whenever signed-in user changes
  useEffect(() => {
    if (!user) {
      setWorkspaceLoadedFor(null);
      return;
    }
    let active = true;
    loadWorkspaceForUser(user)
      .then((ws) => {
        if (!active) return;
        setCandidates(ws.candidates);
        setPositions(ws.positions);
        setActivities(ws.activities);
        setOptions(ws.options);
        setOrgName(ws.organizationName);
        setCompanyFilter('All');
        setDepartmentFilter('All');
        setDateFilter('All');
        setStatusGroupFilter('All');
        setSearch('');
        setActiveTab('overview');
        setWorkspaceLoadedFor(user.id);
      })
      .catch(() => {
        if (active) setToast('Unable to load workspace data from server.');
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Persist current user's isolated workspace on any change (debounced for remote MongoDB)
  useEffect(() => {
    if (!user || workspaceLoadedFor !== user.id) return;
    const payload = {
      candidates,
      positions,
      activities,
      options,
      organizationName: orgName,
    };
    if (authMode === 'remote') {
      const timer = setTimeout(() => {
        void saveWorkspaceForUser(user.id, payload);
      }, 400);
      return () => clearTimeout(timer);
    }
    void saveWorkspaceForUser(user.id, payload);
  }, [user, workspaceLoadedFor, authMode, candidates, positions, activities, options, orgName]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Helper adders for custom dropdown options (+)
  function addCustomStatus(val: string) {
    setOptions((prev) =>
      prev.statuses.some((s) => s.toLowerCase() === val.toLowerCase())
        ? prev
        : { ...prev, statuses: [val, ...prev.statuses] }
    );
    setToast(`Added status "${val}".`);
  }

  function addCustomCompany(val: string) {
    setOptions((prev) =>
      prev.companies.some((s) => s.toLowerCase() === val.toLowerCase())
        ? prev
        : { ...prev, companies: [...prev.companies, val] }
    );
    setToast(`Added company "${val}".`);
  }

  function addCustomDepartment(val: string) {
    setOptions((prev) =>
      prev.departments.some((s) => s.toLowerCase() === val.toLowerCase())
        ? prev
        : { ...prev, departments: [...prev.departments, val] }
    );
    setToast(`Added department "${val}".`);
  }

  function addCustomActivityCategory(val: string) {
    setOptions((prev) =>
      prev.activityCategories.some((s) => s.toLowerCase() === val.toLowerCase())
        ? prev
        : { ...prev, activityCategories: [...prev.activityCategories, val] }
    );
    setToast(`Added category "${val}".`);
  }

  const allDates = useMemo(
    () => Array.from(new Set(candidates.map((c) => c.date))).sort().reverse(),
    [candidates]
  );

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.filter((c) => {
      if (companyFilter !== 'All' && c.company !== companyFilter && c.company !== 'Shared') {
        return false;
      }
      if (departmentFilter !== 'All' && c.department !== departmentFilter) return false;
      if (dateFilter !== 'All' && c.date !== dateFilter) return false;
      if (statusGroupFilter !== 'All' && c.statusGroup !== statusGroupFilter) return false;
      if (q) {
        const hay =
          `${c.name} ${c.contactNo} ${c.role} ${c.department} ${c.company} ${c.location} ${c.status} ${c.sourceChannel} ${c.feedback}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [candidates, search, companyFilter, departmentFilter, dateFilter, statusGroupFilter]);

  const filteredPositions = useMemo(
    () =>
      positions.filter((p) => {
        if (companyFilter !== 'All' && p.company !== companyFilter) return false;
        if (departmentFilter !== 'All' && p.department !== departmentFilter) return false;
        return true;
      }),
    [positions, companyFilter, departmentFilter]
  );

  const filteredActivities = useMemo(() => {
    if (companyFilter === 'All') return activities;
    return activities.filter((a) => a.company === companyFilter || a.company === 'Shared');
  }, [activities, companyFilter]);

  const printKpi = useMemo(
    () => computeKpiSummary(filteredCandidates, filteredPositions, filteredActivities),
    [filteredCandidates, filteredPositions, filteredActivities]
  );
  const printDepts = useMemo(
    () => computeDepartmentStats(filteredCandidates, filteredPositions, options.departments),
    [filteredCandidates, filteredPositions, options.departments]
  );
  const printRecruiters = useMemo(
    () => computeRecruiterKpis(filteredCandidates),
    [filteredCandidates]
  );

  function handleLoginSuccess(loggedInUser: HrUser, remember: boolean) {
    saveSession(loggedInUser, remember);
    setUser(loggedInUser);
  }

  function handleLogout() {
    void logoutHrUser();
    setUser(null);
  }

  function handleSaveCandidate(saved: Candidate, isNew: boolean) {
    if (isNew) {
      setCandidates((prev) => [saved, ...prev]);
      setToast(`Added ${saved.name}.`);
    } else {
      setCandidates((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
      setToast(`Updated ${saved.name}.`);
    }
  }

  function handleDeleteCandidate(id: string) {
    const found = candidates.find((c) => c.id === id);
    setCandidates((prev) => prev.filter((c) => c.id !== id));
    if (found) setToast(`Removed ${found.name}.`);
  }

  function handleQuickStatusChange(id: string, newStatus: string) {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const statusGroup = inferStatusGroup(newStatus, c.interviewStatus, c.feedback, c.interviewDate);
        const stageProgress = computeStageProgress(statusGroup, c.interviewStatus, c.interviewDate);
        return { ...c, status: newStatus, statusGroup, stageProgress };
      })
    );
    setToast('Status updated.');
  }

  function openNewCandidate() {
    setEditingCandidate(null);
    setDrawerOpen(true);
  }

  function openExistingCandidate(cand: Candidate) {
    setEditingCandidate(cand);
    setDrawerOpen(true);
  }

  function handleApplyBulkImport(result: BulkMergeResult, fileName: string) {
    setCandidates(result.mergedCandidates);
    setPositions(result.mergedPositions);
    setActivities(result.mergedActivities);
    setOptions(result.mergedOptions);
    const { candidatesAdded, candidatesUpdated, candidatesUnchanged } = result.stats;
    setToast(
      `Imported ${fileName}: +${candidatesAdded} new, ${candidatesUpdated} status updated, ${candidatesUnchanged} unchanged.`
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#ECEFF6] dark:bg-[#0B1120] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
          <div className="w-5 h-5 rounded-full border-2 border-[#4B45A8] border-t-transparent animate-spin" />
          <span>Loading Recruiter...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((p) => !p)}
        initialAccountsCount={initialAccountsCount}
        isRemoteMode={authMode === 'remote'}
      />
    );
  }

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof Home }> = [
    { id: 'overview', label: 'Dashboard', icon: Home },
    { id: 'database', label: 'Candidates', icon: Users },
    { id: 'positions', label: 'Open Roles', icon: Briefcase },
    { id: 'activities', label: 'HR Activities', icon: CalendarDays },
    { id: 'kpis', label: 'Recruiter KPIs', icon: BarChart3 },
  ];

  const pageTitles: Record<ActiveTab, string> = {
    overview: 'Hiring Statistics',
    database: 'Candidates Database',
    positions: 'Open Roles',
    activities: 'HR Activities',
    kpis: 'Recruiter KPIs',
  };

  const isBlankWorkspace =
    candidates.length === 0 && positions.length === 0 && activities.length === 0;

  return (
    <div className="min-h-screen bg-[#EEF0F7] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex">
      {/* ================= LEFT SIDEBAR (Image 9 style) ================= */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-40 h-screen w-[240px] shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col justify-between transition-transform lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-8">
          {/* Brand: Recruiter */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setActiveTab('overview');
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-3 cursor-pointer"
            >
              <img
                src="/logo.png"
                alt="Recruiter logo"
                className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0 bg-indigo-50"
              />
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Recruiter
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav className="space-y-1" aria-label="Sidebar navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4B45A8]/10 dark:bg-indigo-500/20 text-[#4B45A8] dark:text-indigo-200 font-semibold'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Secondary Utility Actions */}
          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-1">
            <button
              type="button"
              onClick={() => {
                setExportOpen(true);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Get Report</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((p) => !p)}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
              <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
        </div>

        {/* Bottom Signed-in User Profile (NO photo — clean initials + signup username!) */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
            <div className="w-9 h-9 rounded-full bg-[#4B45A8] text-white font-display text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {user.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user.email}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-rose-600 dark:text-rose-400 bg-rose-50/80 dark:bg-rose-950/35 border border-rose-200/80 dark:border-rose-900/60 hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ================= MAIN CONTENT AREA ================= */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Clean Header Row matching Image 9 */}
        <header className="no-print sticky top-0 z-20 bg-[#EEF0F7]/90 dark:bg-[#0B1120]/90 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/80">
          <div className="px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="lg:hidden p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {pageTitles[activeTab]}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Bulk Upload Excel / PDF (placed cleanly in the circled header zone) */}
              <button
                type="button"
                onClick={() => setBulkUploadOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl border border-[#4B45A8]/35 dark:border-indigo-400/40 bg-indigo-50/80 dark:bg-indigo-950/40 text-[#4B45A8] dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Bulk Upload</span>
              </button>

              {/* Company Filter with + button */}
              <CustomSelectWithAdd
                value={companyFilter}
                onChange={setCompanyFilter}
                options={options.companies}
                onAddOption={addCustomCompany}
                includeAllOption
                allLabel="All Companies"
                ariaLabel="Company"
                placeholder="New company..."
                size="sm"
                className="min-w-[140px]"
              />

              {/* Department Filter with + button */}
              <CustomSelectWithAdd
                value={departmentFilter}
                onChange={setDepartmentFilter}
                options={options.departments}
                onAddOption={addCustomDepartment}
                includeAllOption
                allLabel="All Departments"
                ariaLabel="Department"
                placeholder="New dept..."
                size="sm"
                className="min-w-[145px]"
              />

              <button
                type="button"
                onClick={openNewCandidate}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Entry</span>
              </button>

              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Get Report</span>
              </button>

              {/* Top-right username + initials (NO photo!) */}
              <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-300 dark:border-slate-700">
                <div className="w-8 h-8 rounded-full bg-[#4B45A8] text-white font-display text-xs font-bold flex items-center justify-center">
                  {getInitials(user.name)}
                </div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[110px] truncate">
                  {user.name}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Active View Content */}
        <main className="no-print flex-1 p-4 sm:p-6 max-w-[1480px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewDashboard
              candidates={filteredCandidates}
              allCandidates={candidates}
              positions={filteredPositions}
              activities={filteredActivities}
              allDepartments={options.departments}
              selectedDepartment={departmentFilter}
              onSelectDepartment={setDepartmentFilter}
              onOpenCandidate={openExistingCandidate}
              onAddCandidate={openNewCandidate}
              onNavigateTab={setActiveTab}
              darkMode={darkMode}
              userName={user.name}
              isBlankWorkspace={isBlankWorkspace}
            />
          )}

          {activeTab === 'database' && (
            <CandidatesTableView
              candidates={filteredCandidates}
              allDates={allDates}
              search={search}
              onSearchChange={setSearch}
              selectedDate={dateFilter}
              selectedStatusGroup={statusGroupFilter}
              selectedDepartment={departmentFilter}
              onDateChange={setDateFilter}
              onStatusGroupChange={setStatusGroupFilter}
              onDepartmentChange={setDepartmentFilter}
              onOpenCandidate={openExistingCandidate}
              onAddCandidate={openNewCandidate}
              onQuickStatusChange={handleQuickStatusChange}
              options={options}
              onAddDepartment={addCustomDepartment}
              onAddStatus={addCustomStatus}
            />
          )}

          {activeTab === 'positions' && (
            <PositionsView
              positions={positions}
              candidates={candidates}
              selectedDepartment={departmentFilter}
              onAddPosition={(pos) => {
                setPositions((prev) => [...prev, pos]);
                setToast(`Added role: ${pos.role}.`);
              }}
              onUpdatePosition={(updated) => {
                setPositions((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
              }}
              onDeletePosition={(id) => {
                setPositions((prev) => prev.filter((p) => p.id !== id));
                setToast('Role removed.');
              }}
              options={options}
              onAddCompany={addCustomCompany}
              onAddDepartment={addCustomDepartment}
            />
          )}

          {activeTab === 'activities' && (
            <ActivitiesView
              activities={activities}
              onAddActivity={(act) => {
                setActivities((prev) => [act, ...prev]);
                setToast(`Logged activity for ${act.dateLabel}.`);
              }}
              onToggleActivity={(id) => {
                setActivities((prev) =>
                  prev.map((a) => (a.id === id ? { ...a, completed: !a.completed } : a))
                );
              }}
              onDeleteActivity={(id) => {
                setActivities((prev) => prev.filter((a) => a.id !== id));
                setToast('Activity deleted.');
              }}
              darkMode={darkMode}
              userName={user.name}
              options={options}
              onAddCategory={addCustomActivityCategory}
              onAddCompany={addCustomCompany}
            />
          )}

          {activeTab === 'kpis' && (
            <RecruiterKpiView
              candidates={filteredCandidates}
              positions={filteredPositions}
              activities={filteredActivities}
              darkMode={darkMode}
            />
          )}
        </main>
      </div>

      {/* Printable Report */}
      <section className="print-only p-8 text-slate-900 bg-white">
        <div className="border-b-2 border-slate-900 pb-4 mb-6 flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold">Recruiter</h1>
            <p className="text-sm text-slate-600">Hiring &amp; Operations Summary Report</p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <div>Prepared by: {user.name}</div>
            <div>Generated: {new Date().toLocaleDateString()}</div>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-3 mb-6 text-center">
          <div className="border border-slate-300 p-3">
            <div className="text-xl font-bold">{printKpi.totalCandidates}</div>
            <div className="text-xs text-slate-600">Applications</div>
          </div>
          <div className="border border-slate-300 p-3">
            <div className="text-xl font-bold">{printKpi.totalOpenings}</div>
            <div className="text-xs text-slate-600">Open Roles</div>
          </div>
          <div className="border border-slate-300 p-3">
            <div className="text-xl font-bold">{printKpi.scheduled}</div>
            <div className="text-xs text-slate-600">Scheduled</div>
          </div>
          <div className="border border-slate-300 p-3">
            <div className="text-xl font-bold">{printKpi.joining + printKpi.shortlisted}</div>
            <div className="text-xs text-slate-600">Shortlisted / Join</div>
          </div>
          <div className="border border-slate-300 p-3">
            <div className="text-xl font-bold">{printKpi.scheduleRate}%</div>
            <div className="text-xs text-slate-600">Conv. Rate</div>
          </div>
        </div>
        <h2 className="text-sm font-bold mb-2">Department Summary</h2>
        <table className="w-full text-xs border-collapse border border-slate-300 mb-6">
          <thead className="bg-slate-100">
            <tr>
              <th className="border border-slate-300 p-2 text-left">Department</th>
              <th className="border border-slate-300 p-2 text-right">Candidates</th>
              <th className="border border-slate-300 p-2 text-right">Scheduled</th>
              <th className="border border-slate-300 p-2 text-right">Shortlisted/Join</th>
              <th className="border border-slate-300 p-2 text-right">Openings</th>
              <th className="border border-slate-300 p-2 text-right">Active Rate</th>
            </tr>
          </thead>
          <tbody>
            {printDepts.map((d) => (
              <tr key={d.key}>
                <td className="border border-slate-300 p-2">{d.label}</td>
                <td className="border border-slate-300 p-2 text-right">{d.total}</td>
                <td className="border border-slate-300 p-2 text-right">{d.scheduled}</td>
                <td className="border border-slate-300 p-2 text-right">{d.joining}</td>
                <td className="border border-slate-300 p-2 text-right">{d.openings}</td>
                <td className="border border-slate-300 p-2 text-right">{d.conversionRate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2 className="text-sm font-bold mb-2">Recruiter KPIs</h2>
        <table className="w-full text-xs border-collapse border border-slate-300">
          <thead className="bg-slate-100">
            <tr>
              <th className="border border-slate-300 p-2 text-left">Recruiter</th>
              <th className="border border-slate-300 p-2 text-right">Sourced</th>
              <th className="border border-slate-300 p-2 text-right">Scheduled+</th>
              <th className="border border-slate-300 p-2 text-right">Conv. Rate</th>
              <th className="border border-slate-300 p-2 text-right">RNR Rate</th>
              <th className="border border-slate-300 p-2 text-left">Rating</th>
            </tr>
          </thead>
          <tbody>
            {printRecruiters.map((r) => (
              <tr key={r.recruiter}>
                <td className="border border-slate-300 p-2">{r.recruiter}</td>
                <td className="border border-slate-300 p-2 text-right">{r.sourced}</td>
                <td className="border border-slate-300 p-2 text-right">{r.scheduled}</td>
                <td className="border border-slate-300 p-2 text-right">{r.scheduleRate}%</td>
                <td className="border border-slate-300 p-2 text-right">{r.rnrRate}%</td>
                <td className="border border-slate-300 p-2">{r.scoreLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Modals */}
      <CandidateDrawerModal
        open={drawerOpen}
        candidate={editingCandidate}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSaveCandidate}
        onDelete={handleDeleteCandidate}
        nextSNo={candidates.length + 1}
        options={options}
        onAddStatus={addCustomStatus}
        onAddCompany={addCustomCompany}
        onAddDepartment={addCustomDepartment}
      />

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        allCandidates={candidates}
        positions={positions}
        allActivities={activities}
        allDepartments={options.departments}
        onNotify={(msg) => setToast(msg)}
      />

      <BulkUploadModal
        open={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
        candidates={candidates}
        positions={positions}
        activities={activities}
        options={options}
        onApplyImport={handleApplyBulkImport}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#4B45A8] text-white text-xs font-semibold shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
