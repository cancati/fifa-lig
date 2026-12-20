import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_TEAMS, LEAGUE_NAMES, findTeam } from './teams.js';
import {
  MAXP, STARS, fmt, stars, pname, numPlayers, isReady,
  newTournament, buildFixture, result, standings, teamPool, drawMatch, leaguesOf,
} from './logic.js';

const KEY = 'league-creator:tournaments:v1';

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [list, setList] = useState(load);
  const [openId, setOpenId] = useState(null);
  const [tab, setTab] = useState('matches');
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* depolama dolu/kapalı */ }
  }, [list]);

  const say = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  };

  const t = list.find((x) => x.id === openId) || null;

  const update = (id, fn) =>
    setList((cur) =>
      cur.map((x) => {
        if (x.id !== id) return x;
        const c = structuredClone(x);
        fn(c);
        c.updatedAt = Date.now();
        c.rev = (c.rev || 0) + 1;
        return c;
      })
    );

  const create = () => {
    const nt = newTournament(list.length + 1);
    setList((cur) => [nt, ...cur]);
    setOpenId(nt.id);
    setTab('settings');
  };

  const remove = (id) => {
    setList((cur) => cur.filter((x) => x.id !== id));
    if (openId === id) setOpenId(null);
  };

  return (
    <div className="wrap">
      <header>
        <h1>League Creator</h1>
        <p className="sub">
          {t ? t.name : 'Arkadaşlarınla lig kur · yıldız farkı bonuslu puan sistemi'}
        </p>
      </header>

      {!t && <TournamentList list={list} onNew={create} onOpen={(id) => { setOpenId(id); setTab('matches'); }} onDelete={remove} />}

      {t && (
        <>
          <nav role="tablist">
            <button className="btn ghost small" style={{ flex: '0 0 auto' }} onClick={() => setOpenId(null)} aria-label="Turnuva listesine dön">← Liste</button>
            {[['matches', 'Maçlar'], ['table', 'Puan Durumu'], ['settings', 'Ayarlar']].map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>
            ))}
          </nav>
          {tab === 'matches' && <Matches t={t} update={update} goSettings={() => setTab('settings')} />}
          {tab === 'table' && <Table t={t} say={say} />}
          {tab === 'settings' && <Settings t={t} update={update} onStarted={() => setTab('matches')} />}
        </>
      )}

      <footer>Sonuçlar bu tarayıcıda (localStorage) saklanır. Başka cihazda aynı turnuvaları görmek için aynı tarayıcıyı kullan.</footer>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------- Turnuva listesi ---------- */

function TournamentList({ list, onNew, onOpen, onDelete }) {
  const [confirm, setConfirm] = useState(null);
  return (
    <>
      <button className="btn" onClick={onNew} style={{ width: '100%', marginBottom: 14 }}>+ Yeni turnuva</button>
      {list.length === 0 && <p className="hint">Henüz turnuva yok. Yeni bir tane başlat.</p>}
      {list.map((x) => {
        const total = x.matches.length;
        const done = x.matches.filter((m) => m.done).length;
        const started = total > 0;
        const finished = started && done === total;
        return (
          <div className="tcard" key={x.id}>
            <div className="row between">
              <div className="nm">{x.name}</div>
              <span className={'badge' + (started && !finished ? ' live' : '')}>
                {!started ? 'Hazırlık' : finished ? 'Bitti' : 'Devam ediyor'}
              </span>
            </div>
            <div className="meta">
              {numPlayers(x)} oyuncu · çiftler arası {x.perPair} maç · {started ? `${done}/${total} maç oynandı` : 'başlamadı'}
            </div>
            {started && <div className="bar"><div style={{ width: `${(done / total) * 100}%` }} /></div>}
            <div className="actions">
              <button className="btn small" onClick={() => onOpen(x.id)}>Aç</button>
              {confirm === x.id ? (
                <>
                  <button className="btn small danger" onClick={() => onDelete(x.id)}>Evet, sil</button>
                  <button className="btn small ghost" onClick={() => setConfirm(null)}>Vazgeç</button>
                </>
              ) : (
                <button className="btn small ghost" onClick={() => setConfirm(x.id)}>Sil</button>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ---------- Maçlar ---------- */

function Matches({ t, update, goSettings }) {
  if (!t.matches.length) {
    return (
      <div className="panel">
        <h2>Fikstür yok</h2>
        <p className="hint">Önce Ayarlar sekmesinden oyuncuları gir ve turnuvayı başlat.</p>
        <div className="actions"><button className="btn" onClick={goSettings}>Ayarlara git</button></div>
      </div>
    );
  }
  const done = t.matches.filter((m) => m.done).length;
  const rounds = [...new Set(t.matches.map((m) => m.round))];
  return (
    <>
      <div className="panel">
        <div className="row between"><b>{done} / {t.matches.length} maç oynandı</b></div>
        <div className="bar"><div style={{ width: `${(done / t.matches.length) * 100}%` }} /></div>
        <div className="rule">
          {t.mode === 'bonus'
            ? `Galibiyet 3, beraberlik 1 puan. Düşük yıldızlı takım kazanırsa yıldız farkı × ${fmt(t.k)} bonus alır; beraberlikte bunun yarısı.`
            : 'Yıldız bonusu kapalı: galibiyet 3, beraberlik 1 puan.'}
        </div>
      </div>
      {rounds.map((r) => (
        <div key={r}>
          <div className="round">{r}. Tur</div>
          {t.matches.filter((m) => m.round === r).map((m) => (
            <MatchCard key={m.id} t={t} m={m} update={update} />
          ))}
        </div>
      ))}
    </>
  );
}

function TeamSide({ t, m, side, update, right }) {
  const idx = side === 'a' ? m.a : m.b;
  const nk = side === 'a' ? 'na' : 'nb';
  const sk = side === 'a' ? 'sa' : 'sb';
  const ck = side === 'a' ? 'ca' : 'cb';
  const name = m[nk];
  const star = m[sk];
  const set = (fn) => update(t.id, (c) => fn(c.matches.find((x) => x.id === m.id)));
  const pool = useMemo(() => teamPool(t), [t.leagues]);
  const inPool = pool.some((x) => x.n === name);
  const custom = t.teamMode === 'manual' || m[ck];

  const select = (e) => {
    const v = e.target.value;
    if (v === '__custom') return set((x) => { x[ck] = true; });
    if (v === '') return set((x) => { x[nk] = ''; x[sk] = null; x[ck] = false; });
    const tm = findTeam(v);
    set((x) => { x[nk] = tm.n; x[sk] = tm.s; x[ck] = false; });
  };

  return (
    <div className={'side' + (right ? ' r' : '')}>
      <div className="pname">{pname(t, idx)}</div>
      {m.done ? (
        <>
          <div className="team">{name || '—'}</div>
          <div className="stars">{star != null ? stars(star) : ''}</div>
        </>
      ) : custom ? (
        <>
          <input type="text" placeholder="Takım adı" aria-label={`${pname(t, idx)} takım adı`} value={name}
            onChange={(e) => set((x) => { x[nk] = e.target.value; })} />
          <select aria-label={`${pname(t, idx)} yıldız`} value={star ?? ''}
            onChange={(e) => set((x) => { x[sk] = e.target.value === '' ? null : parseFloat(e.target.value); })}>
            <option value="">Yıldız</option>
            {STARS.map((s) => <option key={s} value={s}>{stars(s)} ({fmt(s)})</option>)}
          </select>
          {t.teamMode === 'pick' && (
            <button className="btn ghost small" onClick={() => set((x) => { x[ck] = false; })}>Listeden seç</button>
          )}
        </>
      ) : (
        <>
          <select aria-label={`${pname(t, idx)} takım`} value={name} onChange={select}>
            <option value="">Takım seç…</option>
            {name && !inPool && <option value={name}>{name}</option>}
            {LEAGUE_NAMES.filter((l) => leaguesOf(t).includes(l)).map((l) => (
              <optgroup key={l} label={l}>
                {ALL_TEAMS.filter((x) => x.l === l).map((x) => (
                  <option key={x.n} value={x.n}>{x.n} {stars(x.s)}</option>
                ))}
              </optgroup>
            ))}
            <option value="__custom">✎ Listede yok</option>
          </select>
          <div className="stars">{star != null ? stars(star) : ''}</div>
        </>
      )}
    </div>
  );
}

function MatchCard({ t, m, update }) {
  const [ga, setGa] = useState(m.ga ?? '');
  const [gb, setGb] = useState(m.gb ?? '');
  const set = (fn) => update(t.id, (c) => fn(c.matches.find((x) => x.id === m.id)));
  const ready = isReady(m) && m.na.trim() && m.nb.trim();
  const valid = ga !== '' && gb !== '' && Number(ga) >= 0 && Number(gb) >= 0;
  const res = m.done ? result(t, m) : null;

  const draw = () => set((x) => { drawMatch(t, x); });
  const save = () => set((x) => { x.ga = parseInt(ga, 10); x.gb = parseInt(gb, 10); x.done = true; });
  const edit = () => set((x) => { x.done = false; });
  const clear = () => {
    setGa(''); setGb('');
    set((x) => { x.ga = null; x.gb = null; x.done = false; });
  };

  return (
    <div className={'match' + (m.done ? ' done' : '')}>
      <div className="teams">
        <TeamSide t={t} m={m} side="a" update={update} />
        <div className="mid">
          {m.done ? (
            <div className="final">{m.ga} – {m.gb}</div>
          ) : (
            <div className="score">
              <input type="number" inputMode="numeric" min="0" aria-label="Sol skor" value={ga} onChange={(e) => setGa(e.target.value)} />
              <span>–</span>
              <input type="number" inputMode="numeric" min="0" aria-label="Sağ skor" value={gb} onChange={(e) => setGb(e.target.value)} />
            </div>
          )}
        </div>
        <TeamSide t={t} m={m} side="b" update={update} right />
      </div>
      {m.done && res && t.mode === 'bonus' && (res.ba > 0 || res.bb > 0) && (
        <div className="info">
          Yıldız bonusu: <b>{res.ba > 0 ? `${pname(t, m.a)} +${fmt(res.ba)}` : `${pname(t, m.b)} +${fmt(res.bb)}`}</b>
        </div>
      )}
      {m.done && res && (
        <div className="info">Puan: {pname(t, m.a)} {fmt(res.pa)} · {pname(t, m.b)} {fmt(res.pb)}</div>
      )}
      <div className="actions">
        {!m.done && t.teamMode === 'pick' && <button className="btn ghost small" onClick={draw}>🎲 Rastgele takım</button>}
        {!m.done && <button className="btn small" disabled={!ready || !valid} onClick={save}>Sonucu kaydet</button>}
        {m.done && <button className="btn ghost small" onClick={edit}>Düzenle</button>}
        {(m.done || m.ga != null) && <button className="btn ghost small" onClick={clear}>Sıfırla</button>}
      </div>
      {!m.done && !ready && <p className="hint">Skoru girmek için iki tarafın takımını ve yıldızını seç.</p>}
    </div>
  );
}

/* ---------- Puan durumu ---------- */

function Table({ t, say }) {
  if (!t.matches.length) return <div className="panel"><p className="hint">Turnuva henüz başlamadı.</p></div>;
  const rows = standings(t);
  const done = t.matches.filter((m) => m.done).length;
  const finished = done === t.matches.length;
  const showBonus = t.mode === 'bonus';

  const copy = async () => {
    const lines = rows.map((r, i) =>
      `${i + 1}. ${pname(t, r.i)} — ${fmt(r.pts)} puan (${r.o} maç, ${r.w}G ${r.d}B ${r.l}M, averaj ${r.gf - r.ga})`
    );
    try {
      await navigator.clipboard.writeText(`${t.name}\n${lines.join('\n')}`);
      say('Tablo kopyalandı');
    } catch {
      say('Kopyalanamadı');
    }
  };

  return (
    <>
      {finished && (
        <div className="champ">
          <div>Şampiyon</div>
          <div className="t">🏆 {pname(t, rows[0].i)}</div>
          <div>{fmt(rows[0].pts)} puan</div>
        </div>
      )}
      <div className="tablebox">
        <table>
          <thead>
            <tr>
              <th>#</th><th className="n">Oyuncu</th><th>O</th><th>G</th><th>B</th><th>M</th>
              <th>AV</th>{showBonus && <th>Bonus</th>}<th>Puan</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.i} className={i === 0 ? 'lead' : ''}>
                <td>{i + 1}</td>
                <td className="n">{pname(t, r.i)}</td>
                <td>{r.o}</td><td>{r.w}</td><td>{r.d}</td><td>{r.l}</td>
                <td>{r.gf - r.ga > 0 ? '+' : ''}{r.gf - r.ga}</td>
                {showBonus && <td className="bn">{r.bonus ? '+' + fmt(r.bonus) : '–'}</td>}
                <td className="pts">{fmt(r.pts)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">Sıralama: puan, averaj, atılan gol. {done}/{t.matches.length} maç oynandı.</p>
      <div className="actions"><button className="btn ghost small" onClick={copy}>Tabloyu kopyala</button></div>
    </>
  );
}

/* ---------- Ayarlar ---------- */

function Settings({ t, update, onStarted }) {
  const [confirmRestart, setConfirmRestart] = useState(false);
  const started = t.matches.length > 0;
  const set = (fn) => update(t.id, fn);
  const count = started ? t.fxN : t.n;

  const start = () =>
    set((c) => {
      const f = buildFixture(c);
      c.matches = f.matches;
      c.fxN = f.fxN;
    });

  const restart = () => {
    set((c) => { c.matches = []; c.fxN = 0; });
    setConfirmRestart(false);
  };

  const toggleLeague = (l) =>
    set((c) => {
      const cur = new Set(leaguesOf(c));
      cur.has(l) ? cur.delete(l) : cur.add(l);
      c.leagues = LEAGUE_NAMES.filter((x) => cur.has(x));
    });

  const poolSize = teamPool(t).filter((x) => x.s >= t.minStar).length;

  return (
    <div className="stack">
      <section className="panel">
        <h2>Turnuva</h2>
        <div className="stack">
          <div>
            <label htmlFor="tn">Turnuva adı</label>
            <input id="tn" type="text" value={t.name} onChange={(e) => set((c) => { c.name = e.target.value; })} />
          </div>
          <div className="grid2">
            <div>
              <label htmlFor="np">Oyuncu sayısı</label>
              <select id="np" value={t.n} disabled={started} onChange={(e) => set((c) => { c.n = parseInt(e.target.value, 10); })}>
                {Array.from({ length: MAXP - 1 }, (_, i) => i + 2).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pp">Çiftler arası maç</label>
              <select id="pp" value={t.perPair} onChange={(e) => set((c) => { c.perPair = parseInt(e.target.value, 10); })}>
                {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
          {started && <p className="hint">Oyuncu sayısı ve maç sayısı değişikliği, turnuva yeniden başlatılınca uygulanır.</p>}
          <div>
            <label>Oyuncu isimleri</label>
            <div className="grid2">
              {Array.from({ length: count }, (_, i) => (
                <input key={i} type="text" aria-label={`Oyuncu ${i + 1} adı`} value={t.players[i] || ''}
                  onChange={(e) => set((c) => { c.players[i] = e.target.value; })} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Puanlama</h2>
        <div className="grid2">
          <div>
            <label htmlFor="md">Yıldız bonusu</label>
            <select id="md" value={t.mode} onChange={(e) => set((c) => { c.mode = e.target.value; })}>
              <option value="bonus">Açık</option>
              <option value="off">Kapalı</option>
            </select>
          </div>
          <div>
            <label htmlFor="kk">Bonus çarpanı</label>
            <select id="kk" value={t.k} disabled={t.mode === 'off'} onChange={(e) => set((c) => { c.k = parseFloat(e.target.value); })}>
              {[0.5, 1, 1.5, 2].map((k) => <option key={k} value={k}>× {fmt(k)}</option>)}
            </select>
          </div>
        </div>
        <div className="rule">
          Galibiyet 3, beraberlik 1 puan. Düşük yıldızlı takım kazanırsa (yıldız farkı × çarpan) bonus alır; beraberlikte bunun yarısı.
        </div>
      </section>

      <section className="panel">
        <h2>Takım seçimi</h2>
        <div className="stack">
          <div>
            <label htmlFor="tm">Takımlar nasıl girilecek?</label>
            <select id="tm" value={t.teamMode} onChange={(e) => set((c) => { c.teamMode = e.target.value; })}>
              <option value="pick">Listeden seç / rastgele çek</option>
              <option value="manual">Elle yaz (ad + yıldız)</option>
            </select>
          </div>
          {t.teamMode === 'pick' && (
            <>
              <div>
                <label>Ligler</label>
                <div className="stack" style={{ gap: 8 }}>
                  {LEAGUE_NAMES.map((l) => (
                    <label className="check" key={l}>
                      <input type="checkbox" checked={leaguesOf(t).includes(l)} onChange={() => toggleLeague(l)} />
                      {l}
                    </label>
                  ))}
                </div>
              </div>
              <div className="grid2">
                <div>
                  <label htmlFor="ms">Rastgele çekimde min. yıldız</label>
                  <select id="ms" value={t.minStar} onChange={(e) => set((c) => { c.minStar = parseFloat(e.target.value); })}>
                    {STARS.map((s) => <option key={s} value={s}>{stars(s)} ({fmt(s)})</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="mx">Maks. yıldız farkı</label>
                  <select id="mx" value={t.maxDiff} onChange={(e) => set((c) => { c.maxDiff = e.target.value; })}>
                    <option value="0">Eşit yıldız</option>
                    <option value="0.5">0,5</option>
                    <option value="1">1</option>
                    <option value="1.5">1,5</option>
                    <option value="2">2</option>
                    <option value="any">Sınırsız</option>
                  </select>
                </div>
              </div>
              <label className="check">
                <input type="checkbox" checked={t.unique} onChange={(e) => set((c) => { c.unique = e.target.checked; })} />
                Aynı takım turnuvada tekrar çıkmasın
              </label>
              <p className="hint">Rastgele çekim havuzunda şu an {poolSize} takım var. Yıldızlar yaklaşık değerlerdir; oyundakiyle farklıysa "Listede yok" ile elle gir.</p>
            </>
          )}
        </div>
      </section>

      <section className="panel">
        <h2>{started ? 'Yeniden başlat' : 'Başlat'}</h2>
        {!started ? (
          <div className="actions">
            <button className="btn" onClick={() => { start(); onStarted(); }}>Turnuvayı başlat</button>
          </div>
        ) : confirmRestart ? (
          <>
            <p className="hint">Tüm fikstür ve girilmiş sonuçlar silinecek. Emin misin?</p>
            <div className="actions">
              <button className="btn danger" onClick={restart}>Evet, sıfırla</button>
              <button className="btn ghost" onClick={() => setConfirmRestart(false)}>Vazgeç</button>
            </div>
          </>
        ) : (
          <div className="actions">
            <button className="btn ghost" onClick={() => setConfirmRestart(true)}>Turnuvayı yeniden başlat</button>
          </div>
        )}
      </section>
    </div>
  );
}
