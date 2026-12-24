import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import type { HrUser } from '../types';
import {
  authenticateHrUser,
  confirmPasswordResetWithOtp,
  requestPasswordResetOtp,
  signUpUser,
} from '../utils/auth';

type AuthMode = 'signin' | 'signup' | 'forgot';

interface LoginPageProps {
  onLoginSuccess: (user: HrUser, remember: boolean) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  initialAccountsCount: number;
  isRemoteMode: boolean;
}

export function LoginPage({
  onLoginSuccess,
  darkMode,
  onToggleDarkMode,
  initialAccountsCount,
  isRemoteMode,
}: LoginPageProps) {
  const [mode, setMode] = useState<AuthMode>(initialAccountsCount === 0 ? 'signup' : 'signin');

  // Shared / Sign In / Sign Up fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [remember, setRemember] = useState(true);

  // Forgot Password (2-step email OTP) flow
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Status feedback
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setTimeout(() => setResendCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError('');
    setSuccessMsg('');
    setOtpSent(false);
    setOtpCode('');
    setResendCountdown(0);
    setNewPassword('');
    setConfirmNewPassword('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setShowNewPassword(false);
    setShowConfirmNewPassword(false);
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setBusy(true);
    try {
      const res = await authenticateHrUser(email, password, remember);
      if (!res.ok) {
        setError(res.error);
        setBusy(false);
        return;
      }
      onLoginSuccess(res.user, remember);
    } catch {
      setError('Unable to verify credentials right now. Please try again.');
      setBusy(false);
    }
  }

  async function handleSignUp(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await signUpUser(username, email, password, remember);
      if (!res.ok) {
        setError(res.error);
        setBusy(false);
        return;
      }
      onLoginSuccess(res.user, remember);
    } catch {
      setError('Unable to create account right now. Please try again.');
      setBusy(false);
    }
  }

  async function handleSendOtp() {
    setError('');
    setSuccessMsg('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await requestPasswordResetOtp(email);
      if (!res.ok) {
        setError(res.error);
        if (res.retryAfterSeconds) {
          setResendCountdown(res.retryAfterSeconds);
        }
        setBusy(false);
        return;
      }
      setOtpSent(true);
      setOtpCode('');
      setResendCountdown(res.cooldownSeconds);
      setSuccessMsg(
        `A 6-digit verification code has been sent to ${email.trim().toLowerCase()}. It expires in 10 minutes.`
      );
    } catch {
      setError('Unable to send verification code right now. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    if (!otpSent) {
      await handleSendOtp();
      return;
    }

    setError('');
    setSuccessMsg('');

    const cleanedCode = otpCode.trim().replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanedCode)) {
      setError('Please enter the 6-digit verification code from your email.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const res = await confirmPasswordResetWithOtp(email, cleanedCode, newPassword);
      if (!res.ok) {
        setError(res.error);
        setBusy(false);
        return;
      }
      setOtpSent(false);
      setOtpCode('');
      setResendCountdown(0);
      setPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setMode('signin');
      setSuccessMsg('Password updated successfully. You can sign in now.');
    } catch {
      setError('Unable to reset password right now. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#ECEFF6] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
      {/* Dark mode switch */}
      <button
        type="button"
        onClick={onToggleDarkMode}
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed top-5 right-5 z-20 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm cursor-pointer"
      >
        {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        <span>{darkMode ? 'Light' : 'Dark'}</span>
      </button>

      {/* Main Split Card styled in airy indigo-violet aesthetic */}
      <div className="w-full max-w-5xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Featured Indigo Panel */}
        <div className="lg:col-span-5 relative bg-[#4B45A8] text-white p-8 lg:p-10 flex flex-col justify-between overflow-hidden min-h-[260px]">
          <svg
            aria-hidden="true"
            viewBox="0 0 320 320"
            className="pointer-events-none absolute -bottom-16 -right-16 w-72 h-72 opacity-25"
          >
            <circle cx="210" cy="210" r="140" fill="none" stroke="#7BE3F6" strokeWidth="2.5" />
            <circle cx="210" cy="210" r="95" fill="none" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="210" cy="210" r="55" fill="none" stroke="#FF8A65" strokeWidth="2" />
          </svg>

          <div className="relative z-10 flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Recruiter logo"
              className="w-11 h-11 rounded-xl object-cover shadow-md bg-white/90 shrink-0"
            />
            <span className="font-display text-xl font-bold tracking-tight">Recruiter</span>
          </div>

          <div className="relative z-10 my-8 lg:my-0">
            <h1 className="font-display text-3xl lg:text-4xl font-bold leading-tight text-balance">
              Streamline hiring, pipelines, and daily HR work
            </h1>
            <p className="text-sm text-indigo-100/90 leading-relaxed mt-4">
              Track candidates, manage open positions, log daily activities, monitor recruiter KPIs, and export custom date-range reports from one workspace.
            </p>
          </div>

          <div className="relative z-10 pt-6 border-t border-white/15 grid grid-cols-3 gap-4 text-xs">
            <div>
              <div className="font-semibold text-[#7BE3F6]">Pipelines</div>
              <div className="text-indigo-100/80 mt-0.5">Custom stages</div>
            </div>
            <div>
              <div className="font-semibold text-[#FFAB91]">Analytics</div>
              <div className="text-indigo-100/80 mt-0.5">Live KPI charts</div>
            </div>
            <div>
              <div className="font-semibold text-white">Reports</div>
              <div className="text-indigo-100/80 mt-0.5">Excel &amp; PDF</div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
          {/* Mode Switcher Tabs (Sign In / Sign Up) */}
          {mode !== 'forgot' ? (
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit mb-6">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white dark:bg-slate-900 text-[#4B45A8] dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-slate-900 text-[#4B45A8] dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B45A8] dark:text-indigo-300 hover:underline w-fit mb-6 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </button>
          )}

          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {mode === 'signin'
                ? 'Welcome back'
                : mode === 'signup'
                ? 'Create your account'
                : 'Reset your password'}
            </h2>
            {mode === 'signin' && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                Enter your email and password to open your dashboard.
              </p>
            )}
            {mode === 'forgot' && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                {otpSent
                  ? 'Enter the 6-digit code sent to your email and choose a new password.'
                  : 'Enter your registered email to receive a 6-digit verification code.'}
              </p>
            )}
          </div>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* SIGN IN FORM */}
          {mode === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4" noValidate>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30 focus:border-[#4B45A8]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-[#4B45A8] dark:text-indigo-300 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30 focus:border-[#4B45A8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-slate-300 text-[#4B45A8] focus:ring-[#4B45A8]"
                />
                <span>Keep me signed in</span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>{busy ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* SIGN UP FORM */}
          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4" noValidate>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Username / Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. Karthik M"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((p) => !p)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded border-slate-300 text-[#4B45A8]"
                  />
                  <span>Keep me signed in</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>{busy ? 'Creating workspace...' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD (2-STEP EMAIL OTP) FORM */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4" noValidate>
              {!isRemoteMode && (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
                  Real email OTP codes are sent once deployed on Vercel with{' '}
                  <span className="font-mono font-semibold">MONGODB_URI</span>,{' '}
                  <span className="font-mono font-semibold">AUTH_SECRET</span>, and{' '}
                  <span className="font-mono font-semibold">RESEND_API_KEY</span> set.
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Registered Email Address
                  </label>
                  {otpSent && (
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode('');
                        setError('');
                        setSuccessMsg('');
                      }}
                      className="text-xs font-semibold text-[#4B45A8] dark:text-indigo-300 hover:underline cursor-pointer"
                    >
                      Change email
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    disabled={otpSent}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter the email you signed up with"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30"
                  />
                </div>
              </div>

              {otpSent && (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        6-Digit Verification Code
                      </label>
                      <button
                        type="button"
                        disabled={busy || resendCountdown > 0}
                        onClick={handleSendOtp}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4B45A8] dark:text-indigo-300 disabled:text-slate-400 disabled:no-underline hover:underline cursor-pointer disabled:cursor-not-allowed"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>
                          {resendCountdown > 0
                            ? `Resend in ${resendCountdown}s`
                            : 'Resend code'}
                        </span>
                      </button>
                    </div>
                    <div className="relative">
                      <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="w-full pl-10 pr-4 py-2.5 text-base font-mono font-semibold tracking-[0.4em] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        New Password
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((p) => !p)}
                          aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showConfirmNewPassword ? 'text' : 'password'}
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Repeat new password"
                          className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#4B45A8]/30"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmNewPassword((p) => !p)}
                          aria-label={showConfirmNewPassword ? 'Hide confirm password' : 'Show confirm password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {otpSent
                    ? busy
                      ? 'Verifying & updating...'
                      : 'Verify Code & Reset Password'
                    : busy
                    ? 'Sending code...'
                    : 'Send Verification Code'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
