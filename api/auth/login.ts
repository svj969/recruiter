import type { ApiRequest, ApiResponse } from '../_lib/http.js';
import { getDb, isMongoConfigured } from '../_lib/db.js';
import {
  asCleanString,
  createSessionToken,
  isValidEmail,
  readJsonBody,
  setSessionCookie,
  verifyCsrf,
  verifyPassword,
} from '../_lib/security.js';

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
  const email = asCleanString(body.email, 254).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const remember = body.remember === true;

  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ error: 'Please enter both a valid email and password.' });
  }

  try {
    const db = await getDb();
    const userDoc = await db.collection('users').findOne({ email });

    if (!userDoc || typeof userDoc.passwordHash !== 'string') {
      return res.status(401).json({ error: 'Wrong email address or account not found.' });
    }

    if (!verifyPassword(password, userDoc.passwordHash)) {
      return res.status(401).json({
        error: 'Incorrect password. Please try again or use Forgot Password.',
      });
    }

    const publicUser = {
      id: String(userDoc.id),
      name: String(userDoc.name),
      email: String(userDoc.email),
      role: String(userDoc.role || 'Recruiter'),
      department: String(userDoc.department || 'Human Resources'),
      hasSeededData: Boolean(userDoc.hasSeededData),
    };

    const token = createSessionToken(publicUser, remember);
    setSessionCookie(res, token, remember);

    return res.status(200).json({ ok: true, user: publicUser });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
  }
}
