import type { ApiRequest, ApiResponse } from '../_lib/http.js';
import { getDb, isMongoConfigured } from '../_lib/db.js';
import {
  asCleanString,
  getAuthSecret,
  hashOtp,
  hashPassword,
  isValidEmail,
  OTP_MAX_ATTEMPTS,
  readJsonBody,
  safeEqualHex,
  verifyCsrf,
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
      error: 'Database not configured. Add MONGODB_URI in Vercel Environment Variables.',
    });
  }
  if (!getAuthSecret().configured) {
    return res.status(503).json({
      error: 'AUTH_SECRET is not configured in Vercel Environment Variables.',
    });
  }

  const body = readJsonBody(req);
  const email = asCleanString(body.email, 254).toLowerCase();
  const code = asCleanString(body.code, 10).replace(/\s+/g, '');
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
  }

  try {
    const db = await getDb();
    const resetsCol = db.collection('password_resets');
    const record = await resetsCol.findOne(
      { email, used: { $ne: true } },
      { sort: { createdAt: -1 } }
    );

    if (!record) {
      return res.status(400).json({
        error: 'No active verification code found. Please request a new code.',
      });
    }

    const now = new Date();
    if (!(record.expiresAt instanceof Date) || record.expiresAt.getTime() <= now.getTime()) {
      await resetsCol.deleteMany({ email });
      return res.status(400).json({
        error: 'This verification code has expired. Please request a new code.',
      });
    }

    const attempts = Number(record.attempts || 0);
    if (attempts >= OTP_MAX_ATTEMPTS) {
      await resetsCol.deleteMany({ email });
      return res.status(429).json({
        error: 'Too many invalid attempts. Please request a new verification code.',
      });
    }

    const incomingHash = hashOtp(email, code);
    const storedHash = typeof record.codeHash === 'string' ? record.codeHash : '';

    if (!safeEqualHex(incomingHash, storedHash)) {
      const nextAttempts = attempts + 1;
      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        await resetsCol.deleteMany({ email });
        return res.status(429).json({
          error: 'Too many invalid attempts. This code has been cancelled — request a new one.',
        });
      }
      await resetsCol.updateOne({ _id: record._id }, { $inc: { attempts: 1 } });
      const left = OTP_MAX_ATTEMPTS - nextAttempts;
      return res.status(400).json({
        error: `Invalid verification code. ${left} ${left === 1 ? 'attempt' : 'attempts'} remaining.`,
      });
    }

    const newHash = hashPassword(newPassword);
    const updateRes = await db.collection('users').updateOne(
      { email },
      { $set: { passwordHash: newHash, passwordUpdatedAt: now } }
    );

    // Clear all reset codes for this email immediately after use
    await resetsCol.deleteMany({ email });

    if (updateRes.matchedCount === 0) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({
      error: 'Unable to reset password right now. Please try again.',
    });
  }
}
