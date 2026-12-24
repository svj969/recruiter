import {
  DEFAULT_CUSTOM_OPTIONS,
  EMPTY_CUSTOM_OPTIONS,
  INITIAL_ACTIVITIES,
  INITIAL_CANDIDATES,
  INITIAL_POSITIONS,
} from '../data/recruitmentData';
import type { HrUser, WorkspaceData } from '../types';

export type AuthBackendMode = 'remote' | 'local';

interface StoredAccount {
  user: HrUser;
  salt: string;
  passwordHash: string;
}

const ACCOUNTS_KEY = 'recruiter_accounts_v2';
const SESSION_KEY = 'recruiter_session_v2';
const FIRST_OWNER_KEY = 'recruiter_first_owner_v2';
const WORKSPACE_PREFIX = 'recruiter_workspace_v2_';

let currentMode: AuthBackendMode = 'local';

export function getAuthBackendMode(): AuthBackendMode {
  return currentMode;
}

const API_HEADERS: HeadersInit = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'fetch',
};

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  return ct.toLowerCase().includes('application/json');
}

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function loadLocalAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts: StoredAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function loadLocalWorkspace(user: HrUser): WorkspaceData {
  try {
    const raw = localStorage.getItem(`${WORKSPACE_PREFIX}${user.id}`);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceData;
      return {
        candidates: Array.isArray(parsed.candidates) ? parsed.candidates : [],
        positions: Array.isArray(parsed.positions) ? parsed.positions : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        options:
          parsed.options || (user.hasSeededData ? DEFAULT_CUSTOM_OPTIONS : EMPTY_CUSTOM_OPTIONS),
        organizationName: parsed.organizationName || `${user.name}'s Workspace`,
      };
    }
  } catch {
    // fallback below
  }

  if (user.hasSeededData) {
    return {
      candidates: INITIAL_CANDIDATES,
      positions: INITIAL_POSITIONS,
      activities: INITIAL_ACTIVITIES,
      options: DEFAULT_CUSTOM_OPTIONS,
      organizationName: 'Recruitment Workspace',
    };
  }
  return {
    candidates: [],
    positions: [],
    activities: [],
    options: EMPTY_CUSTOM_OPTIONS,
    organizationName: `${user.name}'s Workspace`,
  };
}

function saveLocalWorkspace(userId: string, data: WorkspaceData): void {
  try {
    localStorage.setItem(`${WORKSPACE_PREFIX}${userId}`, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function loadStoredSession(): HrUser | null {
  if (currentMode === 'remote') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HrUser;
    if (parsed && parsed.id && parsed.email && parsed.name) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveSession(user: HrUser, remember: boolean): void {
  if (currentMode === 'remote') {
    // Remote sessions are stored exclusively in the signed HttpOnly cookie.
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    return;
  }
  const payload = JSON.stringify(user);
  if (remember) {
    localStorage.setItem(SESSION_KEY, payload);
    sessionStorage.removeItem(SESSION_KEY);
  } else {
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.removeItem(SESSION_KEY);
  }
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

/**
 * Checks whether the Vercel serverless API + MongoDB backend is active.
 * Falls back cleanly to browser localStorage only when running inside a
 * pure static Vite preview without /api routes configured.
 */
export async function initializeAuth(): Promise<{
  mode: AuthBackendMode;
  user: HrUser | null;
  accountsCount: number;
}> {
  try {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      headers: { 'X-Requested-With': 'fetch' },
    });

    if (res.ok && isJsonResponse(res)) {
      const data = (await res.json()) as {
        configured?: boolean;
        user?: HrUser | null;
        accountsCount?: number;
      };
      if (data.configured === true) {
        currentMode = 'remote';
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
        return {
          mode: 'remote',
          user: data.user || null,
          accountsCount: typeof data.accountsCount === 'number' ? data.accountsCount : 0,
        };
      }
    }
  } catch {
    // Pure static preview without backend API
  }

  currentMode = 'local';
  return {
    mode: 'local',
    user: loadStoredSession(),
    accountsCount: loadLocalAccounts().length,
  };
}

export function getRegisteredAccountsCount(): number {
  return currentMode === 'local' ? loadLocalAccounts().length : 0;
}

export async function signUpUser(
  fullName: string,
  emailInput: string,
  passwordInput: string,
  remember = true
): Promise<{ ok: true; user: HrUser; isFirstUser: boolean } | { ok: false; error: string }> {
  const name = fullName.trim();
  const email = emailInput.trim().toLowerCase();
  const password = passwordInput;

  if (!name) return { ok: false, error: 'Please enter your username / full name.' };
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters long.' };
  }

  if (currentMode === 'remote') {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      credentials: 'include',
      headers: API_HEADERS,
      body: JSON.stringify({ name, email, password, remember }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: HrUser;
      isFirstUser?: boolean;
      error?: string;
    };
    if (!res.ok || !data.user) {
      return { ok: false, error: data.error || 'Unable to create account right now.' };
    }
    return { ok: true, user: data.user, isFirstUser: Boolean(data.isFirstUser) };
  }

  const accounts = loadLocalAccounts();
  if (accounts.some((a) => a.user.email.toLowerCase() === email)) {
    return { ok: false, error: 'An account with this email already exists. Please sign in.' };
  }

  const existingFirstOwner = localStorage.getItem(FIRST_OWNER_KEY);
  const isFirstUser = !existingFirstOwner && accounts.length === 0;

  const salt = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const passwordHash = await sha256Hex(`${salt}:${password}`);

  const newUser: HrUser = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    email,
    role: isFirstUser ? 'Workspace Admin' : 'Recruiter',
    department: 'Human Resources',
    hasSeededData: isFirstUser,
  };

  accounts.push({ user: newUser, salt, passwordHash });
  saveLocalAccounts(accounts);

  if (isFirstUser) {
    localStorage.setItem(FIRST_OWNER_KEY, newUser.id);
    saveLocalWorkspace(newUser.id, {
      candidates: INITIAL_CANDIDATES,
      positions: INITIAL_POSITIONS,
      activities: INITIAL_ACTIVITIES,
      options: DEFAULT_CUSTOM_OPTIONS,
      organizationName: 'Recruitment Workspace',
    });
  } else {
    saveLocalWorkspace(newUser.id, {
      candidates: [],
      positions: [],
      activities: [],
      options: EMPTY_CUSTOM_OPTIONS,
      organizationName: `${name}'s Workspace`,
    });
  }

  return { ok: true, user: newUser, isFirstUser };
}

export async function authenticateHrUser(
  emailInput: string,
  passwordInput: string,
  remember = true
): Promise<{ ok: true; user: HrUser } | { ok: false; error: string }> {
  const email = emailInput.trim().toLowerCase();
  const password = passwordInput;
  if (!email || !password) {
    return { ok: false, error: 'Please enter both your email and password.' };
  }

  if (currentMode === 'remote') {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: API_HEADERS,
      body: JSON.stringify({ email, password, remember }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: HrUser;
      error?: string;
    };
    if (!res.ok || !data.user) {
      return { ok: false, error: data.error || 'Invalid email or password.' };
    }
    return { ok: true, user: data.user };
  }

  const accounts = loadLocalAccounts();
  const found = accounts.find((a) => a.user.email.toLowerCase() === email);
  if (!found) {
    return {
      ok: false,
      error:
        accounts.length === 0
          ? 'No account registered yet. Please switch to Sign Up to create your workspace.'
          : 'Wrong email address or account not found.',
    };
  }

  const providedHash = await sha256Hex(`${found.salt}:${password}`);
  if (providedHash !== found.passwordHash) {
    return { ok: false, error: 'Incorrect password. Please try again or use Forgot Password.' };
  }

  return { ok: true, user: found.user };
}

export async function logoutHrUser(): Promise<void> {
  if (currentMode === 'remote') {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: API_HEADERS,
      });
    } catch {
      // Clear local state regardless
    }
  }
  clearSession();
}

export async function requestPasswordResetOtp(
  emailInput: string
): Promise<
  | { ok: true; expiresInSeconds: number; cooldownSeconds: number }
  | { ok: false; error: string; retryAfterSeconds?: number }
> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  if (currentMode !== 'remote') {
    return {
      ok: false,
      error:
        'Email OTP verification is active once deployed on Vercel with MONGODB_URI, AUTH_SECRET, and RESEND_API_KEY configured.',
    };
  }

  const res = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    credentials: 'include',
    headers: API_HEADERS,
    body: JSON.stringify({ email }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    expiresInSeconds?: number;
    cooldownSeconds?: number;
    retryAfterSeconds?: number;
    error?: string;
  };

  if (!res.ok || !data.ok) {
    return {
      ok: false,
      error: data.error || 'Unable to send verification code right now.',
      retryAfterSeconds: data.retryAfterSeconds,
    };
  }

  return {
    ok: true,
    expiresInSeconds: data.expiresInSeconds || 600,
    cooldownSeconds: data.cooldownSeconds || 60,
  };
}

export async function confirmPasswordResetWithOtp(
  emailInput: string,
  codeInput: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = emailInput.trim().toLowerCase();
  const code = codeInput.trim().replace(/\s+/g, '');

  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: 'Please enter the 6-digit verification code sent to your email.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters long.' };
  }

  if (currentMode !== 'remote') {
    return {
      ok: false,
      error:
        'Email OTP verification is active once deployed on Vercel with MONGODB_URI, AUTH_SECRET, and RESEND_API_KEY configured.',
    };
  }

  const res = await fetch('/api/auth/reset-password', {
    method: 'POST',
    credentials: 'include',
    headers: API_HEADERS,
    body: JSON.stringify({ email, code, newPassword }),
  });

  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  if (!res.ok || !data.ok) {
    return { ok: false, error: data.error || 'Unable to reset password right now.' };
  }

  return { ok: true };
}

export async function loadWorkspaceForUser(user: HrUser): Promise<WorkspaceData> {
  if (currentMode === 'remote') {
    const res = await fetch('/api/workspace', {
      method: 'GET',
      credentials: 'include',
      headers: { 'X-Requested-With': 'fetch' },
    });
    if (res.ok && isJsonResponse(res)) {
      const parsed = (await res.json()) as WorkspaceData;
      return {
        candidates: Array.isArray(parsed.candidates) ? parsed.candidates : [],
        positions: Array.isArray(parsed.positions) ? parsed.positions : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        options:
          parsed.options || (user.hasSeededData ? DEFAULT_CUSTOM_OPTIONS : EMPTY_CUSTOM_OPTIONS),
        organizationName: parsed.organizationName || `${user.name}'s Workspace`,
      };
    }
    throw new Error('Unable to load workspace from server.');
  }

  return loadLocalWorkspace(user);
}

export async function saveWorkspaceForUser(userId: string, data: WorkspaceData): Promise<void> {
  if (currentMode === 'remote') {
    try {
      await fetch('/api/workspace', {
        method: 'PUT',
        credentials: 'include',
        headers: API_HEADERS,
        body: JSON.stringify(data),
      });
    } catch {
      // ignore transient network failures; next edit retries
    }
    return;
  }

  saveLocalWorkspace(userId, data);
}
