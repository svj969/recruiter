import type { ApiRequest, ApiResponse } from '../_lib/http.js';
import { Resend } from 'resend';
import { getDb, isMongoConfigured } from '../_lib/db.js';
import {
  asCleanString,
  escapeHtml,
  generateSixDigitOtp,
  getAuthSecret,
  hashOtp,
  isValidEmail,
  OTP_COOLDOWN_SECONDS,
  OTP_TTL_SECONDS,
  readJsonBody,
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

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (!resendApiKey) {
    return res.status(503).json({
      error: 'Email service not configured. Add RESEND_API_KEY in Vercel Environment Variables.',
    });
  }

  const body = readJsonBody(req);
  const email = asCleanString(body.email, 254).toLowerCase();

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  try {
    const db = await getDb();
    const userDoc = await db.collection('users').findOne(
      { email },
      { projection: { id: 1, name: 1, email: 1 } }
    );

    if (!userDoc) {
      return res.status(404).json({
        error: 'Wrong email address — no account found with this email in the database.',
      });
    }

    const resetsCol = db.collection('password_resets');
    const latest = await resetsCol.findOne({ email }, { sort: { createdAt: -1 } });
    const now = new Date();

    if (latest && latest.createdAt instanceof Date) {
      const elapsedSeconds = (now.getTime() - latest.createdAt.getTime()) / 1000;
      if (elapsedSeconds < OTP_COOLDOWN_SECONDS) {
        const waitSec = Math.ceil(OTP_COOLDOWN_SECONDS - elapsedSeconds);
        return res.status(429).json({
          error: `Please wait ${waitSec} seconds before requesting another verification code.`,
          retryAfterSeconds: waitSec,
        });
      }
    }

    const code = generateSixDigitOtp();
    const codeHash = hashOtp(email, code);
    const expiresAt = new Date(now.getTime() + OTP_TTL_SECONDS * 1000);

    // Replace any previous reset codes for this email
    await resetsCol.deleteMany({ email });
    await resetsCol.insertOne({
      email,
      codeHash,
      createdAt: now,
      expiresAt,
      attempts: 0,
      used: false,
    });

    const fromAddress =
      process.env.EMAIL_FROM?.trim() || 'Recruiter <onboarding@resend.dev>';
    const safeName = escapeHtml(String(userDoc.name || 'there'));

    const resend = new Resend(resendApiKey);
    const { error: sendError } = await resend.emails.send({
      from: fromAddress,
      to: [email],
      subject: 'Your Recruiter password reset code',
      text: `Hi ${userDoc.name || 'there'},\n\nYour 6-digit password reset verification code is: ${code}\n\nThis code expires in 10 minutes. If you did not request a password reset, you can safely ignore this email.`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 28px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px;">
          <h2 style="margin: 0 0 12px; font-size: 20px; color: #4B45A8;">Recruiter</h2>
          <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">Hi ${safeName},</p>
          <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">Use this 6-digit verification code to reset your password:</p>
          <div style="margin: 20px 0; padding: 16px; background: #f1f5f9; border-radius: 12px; text-align: center; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #1e293b; font-family: monospace;">
            ${code}
          </div>
          <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.5;">
            This code expires in 10 minutes. If you did not request this, you can safely ignore this email.
          </p>
        </div>
      `,
    });

    if (sendError) {
      await resetsCol.deleteMany({ email });
      console.error('Resend send error:', sendError);
      return res.status(502).json({
        error:
          sendError.message ||
          'Failed to send verification email. Check your RESEND_API_KEY and verified EMAIL_FROM domain.',
      });
    }

    return res.status(200).json({
      ok: true,
      expiresInSeconds: OTP_TTL_SECONDS,
      cooldownSeconds: OTP_COOLDOWN_SECONDS,
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({
      error: 'Unable to send verification code right now. Please try again.',
    });
  }
}
