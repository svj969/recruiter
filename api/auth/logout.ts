import type { ApiRequest, ApiResponse } from '../_lib/http.js';
import { clearSessionCookie, verifyCsrf } from '../_lib/security.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!verifyCsrf(req)) {
    return res.status(403).json({ error: 'Invalid request origin.' });
  }

  clearSessionCookie(res);
  return res.status(200).json({ ok: true });
}
