import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { getDb, isMongoConfigured } from './_lib/db.js';
import {
  asCleanString,
  parseSessionCookie,
  readJsonBody,
  verifyCsrf,
} from './_lib/security.js';
import {
  DEFAULT_CUSTOM_OPTIONS,
  EMPTY_CUSTOM_OPTIONS,
} from '../src/data/recruitmentData.js';

function sanitizeStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 200);
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (!isMongoConfigured()) {
    return res.status(503).json({
      error: 'Database not configured. Add MONGODB_URI in Vercel Environment Variables.',
    });
  }

  const session = parseSessionCookie(req);
  if (!session) {
    return res.status(401).json({ error: 'Please sign in to access your workspace.' });
  }

  try {
    const db = await getDb();
    const workspacesCol = db.collection('workspaces');

    if (req.method === 'GET') {
      const doc = await workspacesCol.findOne(
        { userId: session.id },
        { projection: { _id: 0 } }
      );

      if (!doc) {
        return res.status(200).json({
          candidates: [],
          positions: [],
          activities: [],
          options: session.hasSeededData ? DEFAULT_CUSTOM_OPTIONS : EMPTY_CUSTOM_OPTIONS,
          organizationName: `${session.name}'s Workspace`,
        });
      }

      return res.status(200).json({
        candidates: Array.isArray(doc.candidates) ? doc.candidates : [],
        positions: Array.isArray(doc.positions) ? doc.positions : [],
        activities: Array.isArray(doc.activities) ? doc.activities : [],
        options: doc.options || (session.hasSeededData ? DEFAULT_CUSTOM_OPTIONS : EMPTY_CUSTOM_OPTIONS),
        organizationName:
          typeof doc.organizationName === 'string' && doc.organizationName.trim()
            ? doc.organizationName
            : `${session.name}'s Workspace`,
      });
    }

    if (req.method === 'PUT') {
      if (!verifyCsrf(req)) {
        return res.status(403).json({ error: 'Invalid request origin.' });
      }

      const body = readJsonBody(req);
      const rawOptions =
        body.options && typeof body.options === 'object' && !Array.isArray(body.options)
          ? (body.options as Record<string, unknown>)
          : {};

      const candidates = Array.isArray(body.candidates) ? body.candidates.slice(0, 5000) : [];
      const positions = Array.isArray(body.positions) ? body.positions.slice(0, 1000) : [];
      const activities = Array.isArray(body.activities) ? body.activities.slice(0, 5000) : [];
      const options = {
        statuses: sanitizeStringArray(rawOptions.statuses, []),
        companies: sanitizeStringArray(rawOptions.companies, []),
        departments: sanitizeStringArray(rawOptions.departments, []),
        activityCategories: sanitizeStringArray(rawOptions.activityCategories, []),
      };
      const organizationName =
        asCleanString(body.organizationName, 120) || `${session.name}'s Workspace`;

      await workspacesCol.updateOne(
        { userId: session.id },
        {
          $set: {
            userId: session.id,
            candidates,
            positions,
            activities,
            options,
            organizationName,
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      );

      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('Workspace API error:', err);
    return res.status(500).json({ error: 'Unable to sync workspace data right now.' });
  }
}
