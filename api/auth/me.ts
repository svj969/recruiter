import type { ApiRequest, ApiResponse } from '../_lib/http.js';
import { getDb, isMongoConfigured } from '../_lib/db.js';
import { parseSessionCookie } from '../_lib/security.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  if (!isMongoConfigured()) {
    return res.status(200).json({
      configured: false,
      user: null,
      accountsCount: 0,
    });
  }

  try {
    const session = parseSessionCookie(req);
    const db = await getDb();
    const accountsCount = await db.collection('users').estimatedDocumentCount();

    if (!session) {
      return res.status(200).json({
        configured: true,
        user: null,
        accountsCount,
      });
    }

    const userDoc = await db.collection('users').findOne(
      { id: session.id },
      { projection: { passwordHash: 0, _id: 0 } }
    );

    if (!userDoc) {
      return res.status(200).json({
        configured: true,
        user: null,
        accountsCount,
      });
    }

    return res.status(200).json({
      configured: true,
      user: {
        id: String(userDoc.id),
        name: String(userDoc.name),
        email: String(userDoc.email),
        role: String(userDoc.role || 'Recruiter'),
        department: String(userDoc.department || 'Human Resources'),
        hasSeededData: Boolean(userDoc.hasSeededData),
      },
      accountsCount,
    });
  } catch (err) {
    console.error('Session check error:', err);
    return res.status(500).json({ error: 'Unable to check session right now.' });
  }
}
