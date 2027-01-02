/* ==========================================================================
   ChuiCat 隨貓隨影 (chuicat.com) — Top-3 Leaderboard Worker API
   Static assets are served directly by Cloudflare for FREE without invoking
   this Worker; only /api/leaderboard requests run here.
   ========================================================================== */

const ALLOWED_GAMES = new Set(['xmas-match', 'coin-pusher', 'market-rush', 'hk-cat-racing', 'dragon-striker', 'cat-quandi']);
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

/* ==========================================================================
   ChuiCat 貓屋 (/api/cat-house) — KV Room Storage & Friend Visits
   Uses the existing LEADERBOARD_KV binding so no extra Cloudflare setup is
   required. All inputs are strictly validated and sanitized.
   ========================================================================== */
const HOUSE_THEMES = new Set(['cream', 'mint', 'tatami', 'starry']);
const HOUSE_TIME_MODES = new Set(['day', 'sunset', 'night']);
const HOUSE_CAT_IDS = new Set(['naihuangbao', 'chuicat', 'momo', 'huahua', 'dousha', 'zhima']);
const HOUSE_SLOTS = ['left', 'center', 'right', 'front', 'toy', 'wall'];
const HOUSE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const HOUSE_DIR_LIMIT = 16;
const HOUSE_GUESTBOOK_LIMIT = 20;
const HOUSE_VISIT_COOLDOWN_MS = 180000; // 3 minutes anti-spam cooldown per visitor per room
const HOUSE_PRESET_NOTES = {
  tuna: '送你一個吞拿魚罐罐！',
  good_nhb: '奶黃包好乖好得意呀！',
  brows: '隨貓隨影條粗眉好搞笑！',
  cozy_room: '間貓屋佈置得好靚好溫馨！',
  nap: '啲貓貓瞓到好甜呀～',
  visit_me: '多謝招待！得閒嚟探我啲貓！',
};
const visitRateCache = new Map();

function sanitizeText(raw, maxLen) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/https?:\/\/\S+|www\.\S+/gi, '')
    .trim()
    .slice(0, maxLen);
}

async function getVisitorFingerprint(request, body) {
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
    '';
  const clientId = typeof body.visitorId === 'string' ? body.visitorId.slice(0, 32) : '';
  const raw = ip || clientId || 'anon';
  const buf = new TextEncoder().encode(`chuicat-visit-v1:${raw}`);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function pruneRecentVisitors(rawMap, now) {
  const out = {};
  if (!rawMap || typeof rawMap !== 'object') return out;
  const keys = Object.keys(rawMap);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const ts = Number(rawMap[k]);
    if (Number.isFinite(ts) && now - ts < HOUSE_VISIT_COOLDOWN_MS) {
      out[k] = ts;
    }
  }
  return out;
}

function normalizeRoomCode(raw) {
  if (typeof raw !== 'string') return '';
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return clean.length >= 4 ? clean : '';
}

function generateRoomCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += HOUSE_CODE_ALPHABET[bytes[i] % HOUSE_CODE_ALPHABET.length];
  }
  return out;
}

async function hashOwnerKey(key) {
  const clean = sanitizeText(key, 64);
  if (!clean) return '';
  const buf = new TextEncoder().encode(`chuicat-house-v1:${clean}`);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function kvGetJson(env, key) {
  if (env && env.LEADERBOARD_KV) {
    try {
      return await env.LEADERBOARD_KV.get(key, { type: 'json' });
    } catch (_) {
      return null;
    }
  }
  return memoryStore.get(key) || null;
}

async function kvPutJson(env, key, value) {
  if (env && env.LEADERBOARD_KV) {
    await env.LEADERBOARD_KV.put(key, JSON.stringify(value));
    return true;
  }
  memoryStore.set(key, value);
  return false;
}

function sanitizeSlots(rawSlots) {
  const out = {};
  const src = rawSlots && typeof rawSlots === 'object' ? rawSlots : {};
  for (const slot of HOUSE_SLOTS) {
    const v = typeof src[slot] === 'string' ? src[slot].replace(/[^a-z0-9_]/g, '').slice(0, 28) : '';
    out[slot] = v || 'none';
  }
  return out;
}

function sanitizeCats(rawCats) {
  if (!Array.isArray(rawCats)) return ['naihuangbao', 'chuicat'];
  const uniq = [];
  for (const c of rawCats) {
    if (typeof c === 'string' && HOUSE_CAT_IDS.has(c) && !uniq.includes(c)) {
      uniq.push(c);
      if (uniq.length >= 4) break;
    }
  }
  return uniq.length ? uniq : ['naihuangbao'];
}

function toPublicRoom(room, isOwner) {
  return {
    code: room.code,
    title: room.title,
    ownerName: room.ownerName,
    theme: room.theme,
    timeMode: room.timeMode,
    isPublic: Boolean(room.isPublic),
    cats: room.cats,
    slots: room.slots,
    treats: room.treats || 0,
    pets: room.pets || 0,
    visits: room.visits || 0,
    guestbook: Array.isArray(room.guestbook) ? room.guestbook.slice(0, HOUSE_GUESTBOOK_LIMIT) : [],
    updatedAt: room.updatedAt || Date.now(),
    isOwner: Boolean(isOwner),
    pendingReward: isOwner ? (room.pendingReward || 0) : 0,
  };
}

async function updateDirectory(env, room) {
  const dirKey = 'cathouse:directory';
  const current = await kvGetJson(env, dirKey);
  const list = Array.isArray(current) ? current.filter((item) => item && item.code !== room.code) : [];
  if (room.isPublic) {
    list.unshift({
      code: room.code,
      title: room.title,
      ownerName: room.ownerName,
      theme: room.theme,
      catCount: room.cats.length,
      cats: room.cats.slice(0, 4),
      treats: room.treats || 0,
      updatedAt: room.updatedAt,
    });
  }
  await kvPutJson(env, dirKey, list.slice(0, HOUSE_DIR_LIMIT));
}

async function handleCatHouse(request, env, url) {
  const persistent = Boolean(env && env.LEADERBOARD_KV);

  if (request.method === 'GET') {
    if (url.searchParams.get('list') === '1') {
      const dir = await kvGetJson(env, 'cathouse:directory');
      const rooms = Array.isArray(dir) ? dir.slice(0, HOUSE_DIR_LIMIT) : [];
      return jsonResponse({ ok: true, rooms, persistent }, 200, 15);
    }

    const code = normalizeRoomCode(url.searchParams.get('room') || '');
    if (!code) {
      return jsonResponse({ ok: false, error: 'invalid_room_code' }, 400);
    }

    const room = await kvGetJson(env, `cathouse:room:${code}`);
    if (!room) {
      return jsonResponse({ ok: false, error: 'room_not_found' }, 404);
    }

    const ownerKey = url.searchParams.get('ownerKey') || request.headers.get('X-Owner-Key') || '';
    const ownerHash = ownerKey ? await hashOwnerKey(ownerKey) : '';
    const isOwner = Boolean(ownerHash && room.ownerKeyHash && ownerHash === room.ownerKeyHash);

    return jsonResponse({ ok: true, room: toPublicRoom(room, isOwner), persistent }, 200, isOwner ? 0 : 10);
  }

  if (request.method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch (_) {
      return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
    }

    const action = typeof body.action === 'string' ? body.action : '';

    if (action === 'save') {
      const ownerKey = sanitizeText(body.ownerKey, 64);
      if (ownerKey.length < 6) {
        return jsonResponse({ ok: false, error: 'owner_key_required' }, 400);
      }
      const ownerHash = await hashOwnerKey(ownerKey);

      let code = normalizeRoomCode(body.code || '');
      let existing = code ? await kvGetJson(env, `cathouse:room:${code}`) : null;

      if (existing) {
        if (existing.ownerKeyHash !== ownerHash) {
          return jsonResponse({ ok: false, error: 'forbidden_owner' }, 403);
        }
      } else {
        if (!code) {
          for (let tries = 0; tries < 5; tries++) {
            const candidate = generateRoomCode();
            const taken = await kvGetJson(env, `cathouse:room:${candidate}`);
            if (!taken) {
              code = candidate;
              break;
            }
          }
          if (!code) code = generateRoomCode();
        }
      }

      const title = sanitizeText(body.title, 18) || '我嘅 ChuiCat 貓屋';
      const ownerName = sanitizeText(body.ownerName, 12) || '貓奴';
      const theme = HOUSE_THEMES.has(body.theme) ? body.theme : 'cream';
      const timeMode = HOUSE_TIME_MODES.has(body.timeMode) ? body.timeMode : 'day';
      const isPublic = body.isPublic !== false;
      const cats = sanitizeCats(body.cats);
      const slots = sanitizeSlots(body.slots);

      const claimedReward = body.claimReward && existing ? (existing.pendingReward || 0) : 0;
      const nextPending = body.claimReward ? 0 : (existing ? (existing.pendingReward || 0) : 0);

      const now = Date.now();
      const nextRoom = {
        code,
        ownerKeyHash: ownerHash,
        title,
        ownerName,
        theme,
        timeMode,
        isPublic,
        cats,
        slots,
        treats: existing ? (existing.treats || 0) : 0,
        pets: existing ? (existing.pets || 0) : 0,
        visits: existing ? (existing.visits || 0) : 0,
        pendingReward: nextPending,
        guestbook: existing && Array.isArray(existing.guestbook) ? existing.guestbook.slice(0, HOUSE_GUESTBOOK_LIMIT) : [],
        recentVisitors: existing ? pruneRecentVisitors(existing.recentVisitors, now) : {},
        updatedAt: now,
      };

      await kvPutJson(env, `cathouse:room:${code}`, nextRoom);
      await updateDirectory(env, nextRoom);

      return jsonResponse({
        ok: true,
        room: toPublicRoom(nextRoom, true),
        claimedReward,
        persistent,
      });
    }

    if (action === 'visit') {
      const code = normalizeRoomCode(body.code || '');
      if (!code) {
        return jsonResponse({ ok: false, error: 'invalid_room_code' }, 400);
      }

      const now = Date.now();
      const fp = await getVisitorFingerprint(request, body);
      const rateKey = `${code}:${fp}`;

      // Fast isolate-level rate check before reading KV
      const memLast = visitRateCache.get(rateKey) || 0;
      if (now - memLast < HOUSE_VISIT_COOLDOWN_MS) {
        const retryAfterSec = Math.max(1, Math.ceil((HOUSE_VISIT_COOLDOWN_MS - (now - memLast)) / 1000));
        return jsonResponse({ ok: false, error: 'cooldown_active', retryAfterSec }, 429);
      }

      const room = await kvGetJson(env, `cathouse:room:${code}`);
      if (!room) {
        return jsonResponse({ ok: false, error: 'room_not_found' }, 404);
      }

      // Cross-edge persistent rate check inside room record (zero extra KV calls)
      const recent = pruneRecentVisitors(room.recentVisitors, now);
      if (recent[fp] && now - recent[fp] < HOUSE_VISIT_COOLDOWN_MS) {
        const retryAfterSec = Math.max(1, Math.ceil((HOUSE_VISIT_COOLDOWN_MS - (now - recent[fp])) / 1000));
        visitRateCache.set(rateKey, recent[fp]);
        return jsonResponse({ ok: false, error: 'cooldown_active', retryAfterSec }, 429);
      }

      const kind = typeof body.kind === 'string' ? body.kind : 'treat';
      const visitorName = sanitizeText(body.visitorName, 10) || '路過貓友';
      const presetId = typeof body.presetId === 'string' ? body.presetId : '';
      let finalMsg = '';

      if (kind === 'treat') {
        room.treats = (room.treats || 0) + 1;
        room.visits = (room.visits || 0) + 1;
        room.pendingReward = Math.min(999, (room.pendingReward || 0) + 15);
        finalMsg = HOUSE_PRESET_NOTES.tuna;
      } else if (kind === 'pet') {
        room.pets = (room.pets || 0) + 1;
        room.visits = (room.visits || 0) + 1;
        room.pendingReward = Math.min(999, (room.pendingReward || 0) + 5);
        finalMsg = '摸咗貓咪一下，好軟熟！';
      } else if (kind === 'note') {
        if (!Object.prototype.hasOwnProperty.call(HOUSE_PRESET_NOTES, presetId)) {
          return jsonResponse({ ok: false, error: 'invalid_preset' }, 400);
        }
        room.visits = (room.visits || 0) + 1;
        finalMsg = HOUSE_PRESET_NOTES[presetId];
      } else {
        return jsonResponse({ ok: false, error: 'invalid_kind' }, 400);
      }

      const entry = {
        id: `${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: visitorName,
        msg: finalMsg,
        kind,
        ts: now,
      };
      const prevBook = Array.isArray(room.guestbook) ? room.guestbook : [];
      room.guestbook = [entry].concat(prevBook).slice(0, HOUSE_GUESTBOOK_LIMIT);
      recent[fp] = now;
      room.recentVisitors = recent;
      room.updatedAt = now;
      visitRateCache.set(rateKey, now);

      await kvPutJson(env, `cathouse:room:${code}`, room);
      if (room.isPublic && kind === 'treat') {
        await updateDirectory(env, room);
      }

      return jsonResponse({
        ok: true,
        room: toPublicRoom(room, false),
        entry,
        cooldownSec: Math.floor(HOUSE_VISIT_COOLDOWN_MS / 1000),
        persistent,
      });
    }

    return jsonResponse({ ok: false, error: 'invalid_action' }, 400);
  }

  return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/cat-house') {
      return handleCatHouse(request, env, url);
    }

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
