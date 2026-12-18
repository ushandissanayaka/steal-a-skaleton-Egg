// Who a joining player is. The client sends its Boxity token; we ask Boxity to verify it and use ONLY
// the returned user id as the account. No token (or a refused one) = a guest, saved under a key made
// from the secret guest id kept in that browser (never an account id from the client).

import crypto from 'node:crypto';
import { BLOXITY, GAME_SLUG } from '../env.js';

const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 32);

export async function verifyPlayer({ token, guestKey } = {}, sessionId) {
  if (token && typeof token === 'string') {
    try {
      const res = await fetch(`${BLOXITY.apiUrl}/v1/auth/game-token/verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameSlug: GAME_SLUG }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json();
        const user = data?.user;
        if (data?.valid !== false && user?._id) {
          // carriedFrom: the Boxity guest ids this browser played as before signing in (CrazyGames)
          const carriedFrom = Array.isArray(data.carriedFrom) ? data.carriedFrom.filter((id) => typeof id === 'string' && id).slice(0, 5) : [];
          return {
            account: true,
            key: `legion_${user._id}`,
            carriedFrom,
            outfitKey: typeof user.outfitKey === 'string' ? user.outfitKey.slice(0, 600) : null,
            name: user.displayName || user.username || 'Player',
            guestKey: typeof guestKey === 'string' && guestKey.length >= 16 ? `guest_${hash(guestKey)}` : null,
          };
        }
      }
    } catch (err) {
      console.warn('[auth] verify failed:', err?.message || err);
    }
  }
  // a guest: their own browser's secret key (so they keep their progress), else one for this session
  const key = typeof guestKey === 'string' && guestKey.length >= 16 ? `guest_${hash(guestKey)}` : `guest_session_${sessionId}`;
  return { account: false, key, name: null, guestKey: null };
}
