import crypto from 'crypto';
import type { ApiRequest, ApiResponse } from '../_lib/http.js';
import { getDb, isMongoConfigured } from '../_lib/db.js';
import {
  asCleanString,
  createSessionToken,
  hashPassword,
  isValidEmail,
  readJsonBody,
  setSessionCookie,
  verifyCsrf,
} from '../_lib/security.js';
import {
  DEFAULT_CUSTOM_OPTIONS,
  EMPTY_CUSTOM_OPTIONS,
  INITIAL_ACTIVITIES,
  INITIAL_CANDIDATES,
  INITIAL_POSITIONS,
} from '../../src/data/recruitmentData.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!verifyCsrf(req)) {
    return res.status(403).json({ error: 'Invalid request origin.' });
  }
  if (!isMongoConfigured()) {
    return res.status(503).json({
      error: 'Database not configured. Add MONGODB_URI and AUTH_SECRET in Vercel Environment Variables.',
    });
  }

  const body = readJsonBody(req);
  const name = asCleanString(body.name, 100);
  const email = asCleanString(body.email, 254).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const remember = body.remember === true;

  if (!name) {
    return res.status(400).json({ error: 'Please enter your username / full name.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
    const db = await getDb();
    const usersCol = db.collection('users');
    const workspacesCol = db.collection('workspaces');

    const existing = await usersCol.findOne({ email }, { projection: { _id: 1 } });
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists. Please sign in.',
      });
    }

    const totalUsers = await usersCol.countDocuments();
    const isFirstUser = totalUsers === 0;
    const userId = `user-${crypto.randomUUID()}`;
    const passwordHash = hashPassword(password);

    const userDoc = {
      id: userId,
      name,
      email,
      passwordHash,
      role: isFirstUser ? 'Workspace Admin' : 'Recruiter',
      department: 'Human Resources',
      hasSeededData: isFirstUser,
      createdAt: new Date(),
    };

    try {
      await usersCol.insertOne(userDoc);
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code === 11000) {
        return res.status(409).json({
          error: 'An account with this email already exists. Please sign in.',
        });
      }
      throw err;
    }

    const workspaceDoc = isFirstUser
      ? {
          userId,
          candidates: INITIAL_CANDIDATES,
          positions: INITIAL_POSITIONS,
          activities: INITIAL_ACTIVITIES,
          options: DEFAULT_CUSTOM_OPTIONS,
          organizationName: 'Recruitment Workspace',
          updatedAt: new Date(),
        }
      : {
          userId,
          candidates: [],
          positions: [],
          activities: [],
          options: EMPTY_CUSTOM_OPTIONS,
          organizationName: `${name}'s Workspace`,
          updatedAt: new Date(),
        };

    await workspacesCol.insertOne(workspaceDoc);

    const publicUser = {
      id: userDoc.id,
      name: userDoc.name,
      email: userDoc.email,
      role: userDoc.role,
      department: userDoc.department,
      hasSeededData: userDoc.hasSeededData,
    };

    const token = createSessionToken(publicUser, remember);
    setSessionCookie(res, token, remember);

    return res.status(201).json({ ok: true, user: publicUser, isFirstUser });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Unable to create account right now. Please try again.' });
  }
}
