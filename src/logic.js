import { ALL_TEAMS, LEAGUE_NAMES, NATIONAL } from './teams.js';

export const MAXP = 8;
export const STARS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

export const fmt = (n) => String(Number(n.toFixed(2))).replace('.', ',');
export const stars = (s) => '★'.repeat(Math.floor(s)) + (s % 1 ? '½' : '');
export const pname = (t, i) => ((t.players[i] || '').trim()) || 'Oyuncu ' + (i + 1);
export const numPlayers = (t) => (t.matches.length ? t.fxN : t.n);
export const isReady = (m) => m.sa != null && m.sb != null;

export function newTournament(count) {
  const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return {
    id,
    name: 'Turnuva ' + count,
    n: 4,
    fxN: 0,
    players: Array.from({ length: MAXP }, (_, i) => 'Oyuncu ' + (i + 1)),
    perPair: 2,
    mode: 'bonus',
    k: 1,
    teamMode: 'pick',
    leagues: ['Premier League', 'La Liga', 'Serie A', 'Bundesliga', 'Ligue 1'],
    minStar: 3.5,
    maxDiff: '1',
    unique: true,
    matches: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    rev: 0,
  };
}

// Çember yöntemiyle lig fikstürü: her turda herkes en fazla bir maç yapar.
export function buildFixture(t) {
  const n = t.n;
  const ids = [...Array(n).keys()];
  if (n % 2) ids.push(-1);
  const m = ids.length;
  const rounds = [];
  let arr = ids.slice();
  for (let r = 0; r < m - 1; r++) {
    const pairs = [];
    for (let i = 0; i < m / 2; i++) {
      const a = arr[i];
      const b = arr[m - 1 - i];
      if (a >= 0 && b >= 0) pairs.push([a, b]);
    }
    rounds.push(pairs);
    arr = [arr[0], arr[m - 1], ...arr.slice(1, m - 1)];
  }
  const out = [];
  let rn = 0;
  for (let c = 0; c < t.perPair; c++) {
    rounds.forEach((pairs, ri) => {
      rn++;
      pairs.forEach((p) => {
        const swap = (c + ri) % 2 === 1;
        out.push({
          id: out.length, round: rn,
          a: swap ? p[1] : p[0], b: swap ? p[0] : p[1],
          na: '', nb: '', sa: null, sb: null, ca: false, cb: false,
          ga: null, gb: null, done: false,
        });
      });
    });
  }
  return { matches: out, fxN: n };
}

export function result(t, m) {
  const d = Math.abs(m.sa - m.sb);
  const b = d * t.k;
  const on = t.mode === 'bonus';
  let pa = 0, pb = 0, ba = 0, bb = 0;
  if (m.ga > m.gb) { pa = 3; if (on && m.sa < m.sb) ba = b; }
  else if (m.ga < m.gb) { pb = 3; if (on && m.sb < m.sa) bb = b; }
  else {
    pa = 1; pb = 1;
    if (on) { if (m.sa < m.sb) ba = b / 2; else if (m.sb < m.sa) bb = b / 2; }
  }
  return { pa: pa + ba, pb: pb + bb, ba, bb };
}

export function standings(t) {
  const rows = [...Array(numPlayers(t)).keys()].map((i) => ({ i, o: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, bonus: 0 }));
  t.matches.filter((m) => m.done).forEach((m) => {
    const r = result(t, m), A = rows[m.a], B = rows[m.b];
    A.o++; B.o++;
    A.gf += m.ga; A.ga += m.gb; B.gf += m.gb; B.ga += m.ga;
    A.pts += r.pa; B.pts += r.pb; A.bonus += r.ba; B.bonus += r.bb;
    if (m.ga > m.gb) { A.w++; B.l++; } else if (m.ga < m.gb) { B.w++; A.l++; } else { A.d++; B.d++; }
  });
  return rows.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
}

export const leaguesOf = (t) => t.leagues || LEAGUE_NAMES.filter((l) => l !== NATIONAL);
export const teamPool = (t) => ALL_TEAMS.filter((x) => leaguesOf(t).includes(x.l));

// Maçın iki tarafına havuzdan, yıldız farkı sınırına uyan rastgele takım atar.
export function drawMatch(t, m) {
  const all = teamPool(t).filter((x) => x.s >= t.minStar);
  const used = new Set();
  t.matches.forEach((x) => {
    if (x.id !== m.id) { if (x.na) used.add(x.na); if (x.nb) used.add(x.nb); }
  });
  let avail = t.unique ? all.filter((x) => !used.has(x.n)) : all;
  if (avail.length < 2) avail = all;
  const md = t.maxDiff === 'any' ? Infinity : parseFloat(t.maxDiff);
  for (let i = 0; i < 60; i++) {
    const a = avail[Math.floor(Math.random() * avail.length)];
    if (!a) return false;
    const bs = avail.filter((x) => x.n !== a.n && Math.abs(x.s - a.s) <= md);
    if (bs.length) {
      const b = bs[Math.floor(Math.random() * bs.length)];
      m.na = a.n; m.sa = a.s; m.ca = false;
      m.nb = b.n; m.sb = b.s; m.cb = false;
      return true;
    }
  }
  return false;
}
