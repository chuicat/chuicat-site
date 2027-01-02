/* ==========================================================================
   ChuiCat Top-3 Leaderboard Client Helper
   Shared by xmas-match & coin-pusher
   ========================================================================== */

(function (global) {
  'use strict';

  var NAME_KEY = 'chuicat_player_nickname';

  function localKey(game) {
    return 'chuicat_top3_cache_' + game;
  }

  function readLocal(game) {
    try {
      var parsed = JSON.parse(localStorage.getItem(localKey(game)) || '[]');
      return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocal(game, list) {
    try {
      localStorage.setItem(localKey(game), JSON.stringify((list || []).slice(0, 3)));
    } catch (_) {}
  }

  function getSavedName() {
    try {
      return localStorage.getItem(NAME_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function setSavedName(name) {
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch (_) {}
  }

  function qualifiesForTop3(score, list) {
    if (!score || score <= 0) return false;
    if (!list || list.length < 3) return true;
    return score > list[list.length - 1].score;
  }

  async function fetchTop3(game) {
    try {
      var res = await fetch('/api/leaderboard?game=' + encodeURIComponent(game), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      if (data && data.ok && Array.isArray(data.top3)) {
        saveLocal(game, data.top3);
        return { top3: data.top3, persistent: !!data.persistent, online: true };
      }
    } catch (_) {
      // Fallback to local cache when offline / local file preview
    }
    return { top3: readLocal(game), persistent: false, online: false };
  }

  async function submitScore(game, name, score, note) {
    var cleanName = String(name || '').trim().slice(0, 12);
    if (!cleanName) return { ok: false, error: 'name_required' };
    setSavedName(cleanName);

    try {
      var res = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          game: game,
          name: cleanName,
          score: Math.floor(score),
          note: note || '',
        }),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      if (data && data.ok) {
        saveLocal(game, data.top3);
        return {
          ok: true,
          madeTop3: !!data.madeTop3,
          rank: data.rank,
          top3: data.top3 || [],
          persistent: !!data.persistent,
          online: true,
        };
      }
    } catch (_) {
      // Local fallback save if offline
      var list = readLocal(game);
      var today = new Date().toISOString().slice(0, 10);
      var entry = { name: cleanName, score: Math.floor(score), note: note || '', date: today };
      list.push(entry);
      list.sort(function (a, b) { return b.score - a.score; });
      list = list.slice(0, 3);
      saveLocal(game, list);
      var idx = list.indexOf(entry);
      return { ok: true, madeTop3: idx !== -1, rank: idx !== -1 ? idx + 1 : null, top3: list, persistent: false, online: false };
    }
    return { ok: false, error: 'unknown' };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderTop3Html(list, emptyText) {
    if (!list || !list.length) {
      return '<p class="lb-empty">' + escapeHtml(emptyText || '暫時未有紀錄，快啲成為第一位冠軍！🐱🏆') + '</p>';
    }
    var medals = ['🥇', '🥈', '🥉'];
    return (
      '<ol class="lb-list">' +
      list
        .slice(0, 3)
        .map(function (item, idx) {
          var meta = item.note ? '<span class="lb-note" style="display:block;font-size:.8em;opacity:.75">' + escapeHtml(item.note) + '</span>' : '';
          return (
            '<li class="lb-row lb-rank-' + (idx + 1) + '" style="display:flex;align-items:center;gap:.5em">' +
            '<span class="lb-medal" aria-hidden="true">' + medals[idx] + '</span>' +
            '<div class="lb-who"><span class="lb-name">' + escapeHtml(item.name) + '</span>' + meta + '</div>' +
            '<span class="lb-score">' + Number(item.score).toLocaleString() + '</span>' +
            '</li>'
          );
        })
        .join('') +
      '</ol>'
    );
  }

  global.ChuiCatLeaderboard = {
    fetchTop3: fetchTop3,
    submitScore: submitScore,
    qualifiesForTop3: qualifiesForTop3,
    getSavedName: getSavedName,
    renderTop3Html: renderTop3Html,
  };
})(window);
