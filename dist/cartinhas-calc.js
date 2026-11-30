/* Cartinhas LSLOL — cálculo das notas (0–99) por rodada a partir das partidas da transmissão.
   Usado pela página /cartinhas e testável no Node (module.exports). */
(function (root) {
  'use strict';
  // rodadas do LSLOL Ceará 2026 (datas da organização)
  const ROUNDS = [
    { id: 's1', label: 'Semana 1', sub: 'Fase de pontos · 06 a 10/11', from: '2026-11-06', to: '2026-11-10' },
    { id: 's2', label: 'Semana 2', sub: 'Fase de pontos · 11 a 15/11', from: '2026-11-11', to: '2026-11-15' },
    { id: 's3', label: 'Semana 3', sub: 'Fase de pontos · 16 a 20/11', from: '2026-11-16', to: '2026-11-20' },
    { id: 'p1', label: 'Playoffs 1', sub: 'Quartas e semis · 21 e 22/11', from: '2026-11-21', to: '2026-11-27' },
    { id: 'p2', label: 'Playoffs 2', sub: '28 e 29/11', from: '2026-11-28', to: '2026-12-04' },
    { id: 'p3', label: 'Playoffs 3', sub: '05 e 06/12', from: '2026-12-05', to: '2026-12-11' },
    { id: 'p4', label: 'Finais', sub: '12 e 13/12', from: '2026-12-12', to: '2026-12-31' },
  ];
  const TIERS = [
    { min: 90, id: 'god', name: 'GOD' },
    { min: 80, id: 'craque', name: 'Craque' },
    { min: 70, id: 'bom', name: 'Bom' },
    { min: 60, id: 'mediano', name: 'Mediano' },
    { min: 0, id: 'bagre', name: 'Bagre' },
  ];
  const tierOf = n => TIERS.find(t => n >= t.min);
  // peso do farm e do ouro por rota (suporte não farma, selva farma menos)
  const W_CS = { TOP: 1, JUNGLE: .55, MIDDLE: 1, BOTTOM: 1.1, UTILITY: 0 };
  const W_GOLD = { TOP: .8, JUNGLE: .7, MIDDLE: .9, BOTTOM: 1, UTILITY: .25 };

  const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))) || 1; };

  /* rows: [jogo, data, time, nome, rota, campeão, k, d, a, cs, ouro, duração(s), vitória, abates do time] */
  function compute(rows, adjust) {
    const G = rows.map(r => {
      const [g, date, team, name, role, champ, k, d, a, cs, gold, dur, win, tk] = r, min = Math.max(dur, 600) / 60;
      return { g, date, team, name, role, champ, k, d, a, win: !!win,
        kda: Math.log1p((k + a) / Math.max(1, d)), kp: (k + a) / Math.max(1, tk),
        csm: cs == null ? null : cs / min, gpm: gold / min, dpm: d / min };
    });
    // referência por rota (todas as partidas do campeonato)
    const ref = {};
    for (const role of Object.keys(W_CS)) {
      const R = G.filter(x => x.role === role), z = {};
      for (const f of ['kda', 'kp', 'csm', 'gpm', 'dpm']) { const v = R.map(x => x[f]).filter(x => x != null); z[f] = [mean(v), sd(v)]; }
      ref[role] = z;
    }
    const zf = (x, f) => { const r = ref[x.role]?.[f]; return x[f] == null || !r ? 0 : (x[f] - r[0]) / r[1]; };
    for (const x of G) {
      x.s = 1.0 * zf(x, 'kda') + .7 * zf(x, 'kp') + .55 * (W_CS[x.role] ?? 1) * zf(x, 'csm')
          + .45 * (W_GOLD[x.role] ?? 1) * zf(x, 'gpm') - .35 * zf(x, 'dpm') + (x.win ? .55 : -.55);
    }
    const S = sd(G.map(x => x.s));
    const toNote = s => Math.max(30, Math.min(99, Math.round(69 + 11.5 * s / S)));
    const out = [];
    for (const R of ROUNDS) {
      const games = G.filter(x => x.date && x.date >= R.from && x.date <= R.to);
      if (!games.length) continue;
      const by = new Map();
      for (const x of games) { const key = x.team + '|' + x.name; (by.get(key) || by.set(key, []).get(key)).push(x); }
      const players = [];
      for (const [key, xs] of by) {
        const [team, name] = key.split('|');
        const roleC = {}, champC = {};
        xs.forEach(x => { roleC[x.role] = (roleC[x.role] || 0) + 1; champC[x.champ] = (champC[x.champ] || 0) + 1; });
        const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0][0];
        const auto = toNote(mean(xs.map(x => x.s)));
        const fix = adjust?.[R.id]?.[name];
        const note = Number.isFinite(fix) ? Math.max(0, Math.min(99, Math.round(fix))) : auto;
        const K = xs.reduce((s, x) => s + x.k, 0), D = xs.reduce((s, x) => s + x.d, 0), A = xs.reduce((s, x) => s + x.a, 0);
        players.push({ name, team, role: top(roleC), champ: top(champC), note, auto, adjusted: note !== auto,
          g: xs.length, w: xs.filter(x => x.win).length, k: K, d: D, a: A, tier: tierOf(note).id });
      }
      const teams = {};
      for (const p of players) (teams[p.team] = teams[p.team] || []).push(p);
      const teamList = Object.entries(teams).map(([id, ps]) => ({ id, players: ps, note: Math.round(10 * mean(ps.map(p => p.note))) / 10 }))
        .sort((a, b) => b.note - a.note);
      out.push({ ...R, games: new Set(games.map(x => x.g)).size, players, teams: teamList });
    }
    return out;
  }
  const api = { ROUNDS, TIERS, tierOf, compute };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LSLOL_CARDS = api;
})(this);
