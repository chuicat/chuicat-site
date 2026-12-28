/* ==========================================================================
   ChuiCat 隨貓隨影 (chuicat.com) — Top-3 Leaderboard Worker API
   Static assets are served directly by Cloudflare for FREE without invoking
   this Worker; only /api/leaderboard requests run here.
   ========================================================================== */

const ALLOWED_GAMES = new Set(['xmas-match', 'coin-pusher', 'market-rush']);
const MAX_SCORE = 999999;
const TOP_LIMIT = 3;

// Graceful in-memory fallback when LEADERBOARD_KV is not yet attached
const memoryStore = new Map();

function jsonResponse(payload, status = 200, cacheSeconds = 0) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheSeconds > 0 ? `public, max-age=${cacheSeconds}` : 'no-store',
  };
  return new Response(JSON.stringify(payload), { status, headers });
}

function sanitizeName(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, 12);
}

async function readTop3(env, game) {
  const key = `lb:${game}`;
  if (env && env.LEADERBOARD_KV) {
    try {
      const data = await env.LEADERBOARD_KV.get(key, { type: 'json' });
      if (Array.isArray(data)) return data.slice(0, TOP_LIMIT);
      return [];
    } catch (_) {
      return [];
    }
  }
  return (memoryStore.get(key) || []).slice(0, TOP_LIMIT);
}

async function writeTop3(env, game, list) {
  const key = `lb:${game}`;
  const trimmed = list.slice(0, TOP_LIMIT);
  if (env && env.LEADERBOARD_KV) {
    await env.LEADERBOARD_KV.put(key, JSON.stringify(trimmed));
    return true;
  }
  memoryStore.set(key, trimmed);
  return false;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/leaderboard') {
      const persistent = Boolean(env && env.LEADERBOARD_KV);

      if (request.method === 'GET') {
        const game = url.searchParams.get('game') || '';
        if (!ALLOWED_GAMES.has(game)) {
          return jsonResponse({ ok: false, error: 'invalid_game' }, 400);
        }
        const top3 = await readTop3(env, game);
        return jsonResponse({ ok: true, game, top3, persistent }, 200, 15);
      }

      if (request.method === 'POST') {
        let body;
        try {
          body = await request.json();
        } catch (_) {
          return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
        }

        const game = typeof body.game === 'string' ? body.game : '';
        if (!ALLOWED_GAMES.has(game)) {
          return jsonResponse({ ok: false, error: 'invalid_game' }, 400);
        }

        const name = sanitizeName(body.name);
        if (!name) {
          return jsonResponse({ ok: false, error: 'name_required' }, 400);
        }

        const score = Math.floor(Number(body.score));
        if (!Number.isFinite(score) || score <= 0 || score > MAX_SCORE) {
          return jsonResponse({ ok: false, error: 'invalid_score' }, 400);
        }

        const note = sanitizeName(typeof body.note === 'string' ? body.note : '').slice(0, 16);
        const current = await readTop3(env, game);

        const now = new Date();
        const dateStr = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;

        const entry = {
          name,
          score,
          note,
          date: dateStr,
          ts: Date.now(),
        };

        const merged = current.concat([entry]).sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          return (a.ts || 0) - (b.ts || 0);
        });

        const nextTop3 = merged.slice(0, TOP_LIMIT);
        const rankIdx = nextTop3.findIndex((item) => item.ts === entry.ts && item.name === entry.name && item.score === entry.score);
        const madeTop3 = rankIdx !== -1;

        if (madeTop3) {
          await writeTop3(env, game, nextTop3);
        }

        return jsonResponse({
          ok: true,
          game,
          madeTop3,
          rank: madeTop3 ? rankIdx + 1 : null,
          top3: nextTop3.map(({ name: n, score: s, note: nt, date: d }) => ({
            name: n,
            score: s,
            note: nt || '',
            date: d || '',
          })),
          persistent,
        });
      }

      return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405);
    }

    // Fallback to static assets (including custom 404.html)
    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not found', { status: 404 });
  },
};
