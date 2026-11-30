(async () => {
'use strict';
const C = window.LSLOL_CARDS, W = window.LSLOL_WIKI || {};
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PREFIX = /^(ByARC|BYARC|ARC|SM5|SN5|NRG|TNS|Spite|SPT|MMA|MKA|RNG|NW|CDC|CHN|APOLL|ATLAS|MNS|DST)\s+/i;
const nick = s => String(s).split('#')[0].split(' / ')[0].trim();
const base = n => nick(n).replace(PREFIX, '').trim() || nick(n);
const slug = s => String(s).split('#')[0].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
const ALIAS = {}; (W.people || []).forEach(g => { const id = slug(base(g[0])); g.forEach(n => ALIAS[slug(base(n))] = id); });
const pid = n => { const s = slug(base(n)); return ALIAS[s] || s; };
const show = n => (W.mainNick || {})[pid(n)] || base(n);
const COLORS = { 'teams-6a964dc0': '#8a55f0', 'teams-992ac40c': '#e9edf2', 'teams-d20fa3b8': '#3a7fe0', 'teams-d1e43c78': '#c1933a', 'teams-938aade6': '#e0482a', 'teams-e609bb84': '#e02b2b', 'teams-4a8ae38e': '#6fc3ee', 'teams-a114ae30': '#f08a1a', 'teams-1a4c86cf': '#e0344f' };
const ROLE = { TOP: 'TOP', JUNGLE: 'JG', MIDDLE: 'MID', BOTTOM: 'ADC', UTILITY: 'SUP' };
const ROLE_ORDER = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
const ROLE_NAME = { TOP: 'TOPO', JUNGLE: 'SELVA', MIDDLE: 'MEIO', BOTTOM: 'ATIRADOR', UTILITY: 'SUPORTE' };

const getJSON = u => fetch(u, { cache: 'no-store' }).then(r => { if (!r.ok) throw r.status; return r.json(); });
const hour = Math.floor(Date.now() / 36e5);
const [stats, adjFile, adjDb, profRes, CUT] = await Promise.all([
  getJSON('assets/stats/regional.json?h=' + hour).catch(() => null),
  getJSON('assets/stats/cartinhas-ajustes.json?h=' + hour).catch(() => ({})),
  getJSON('/api/cards/adjust').catch(() => ({})),
  getJSON('/api/profiles').catch(() => ({})),
  getJSON('assets/cartinhas/cut.json?h=' + hour).catch(() => ({})),
]);
const PROF = profRes?.profiles || profRes || {};
// notas ajustadas: arquivo antigo + o que a organização mudou no admin (o admin vale mais)
const adjust = {};
for (const src of [adjFile || {}, adjDb || {}]) for (const [r, m] of Object.entries(src)) Object.assign(adjust[r] = adjust[r] || {}, m);
// foto da carta: foto de perfil do site (ou da wiki); se tiver recorte bom dessa mesma foto, usa o recorte
const photoOf = id => {
  const src = PROF[id]?.photo || (W.faces || {})[id] || '';
  if (!src) return null;
  const c = CUT[id];
  return c && c.ok && c.src === src ? { src: c.cut, cut: true } : { src, cut: false };
};
const app = $('ct-app');
if (!stats?.gameRows?.length) { app.innerHTML = '<p class="st-cover">As cartinhas aparecem quando houver partidas registradas.</p>'; return; }
const TEAMS = stats.teams || {};
const ROUNDS = C.compute(stats.gameRows, adjust || {});
const tname = id => TEAMS[id]?.name || '';
const tlogo = id => TEAMS[id]?.logo || '';

// nota da rodada anterior (para a seta)
const PREV = new Map();
ROUNDS.forEach((R, i) => { const m = new Map(); for (let j = i - 1; j >= 0; j--) for (const p of ROUNDS[j].players) if (!m.has(p.name)) m.set(p.name, p.note); PREV.set(R.id, m); });
const ROLE2 = { TOP: 'TOP', JUNGLE: 'JG', MIDDLE: 'MID', BOTTOM: 'ADC', UTILITY: 'SUP' };
function card(p, opts = {}) {
  const id = pid(p.name), ph = photoOf(id), dd = p.champ === 'Fiddlesticks' ? 'FiddleSticks' : p.champ;
  const type = ph ? (ph.cut ? 'cut' : 'full') : 'champ';
  const photo = ph ? ph.src : `https://ddragon.leagueoflegends.com/cdn/img/champion/tiles/${dd}_0.jpg`;
  const tier = p.note < 60 ? 'bagre' : p.note < 70 ? 'mediano' : p.note < 80 ? 'bom' : p.note < 90 ? 'craque' : 'god';
  const prev = PREV.get(cur?.id || '')?.get(p.name), trend = prev == null || prev === p.note ? 'same' : p.note > prev ? 'up' : 'down';
  const tt = { up: ['▲', `Subiu ${Math.abs(p.note - (prev ?? p.note))}`], down: ['▼', `Caiu ${Math.abs(p.note - (prev ?? p.note))}`], same: ['■', prev == null ? 'Primeira carta' : 'Sem alteração'] }[trend];
  const logo = tlogo(p.team), kda = ((p.k + p.a) / Math.max(1, p.d)).toFixed(2).replace('.', ',');
  return `<button type="button" class="ct-card player-card${opts.big ? ' big' : ''}" data-tier="${tier}" style="--team:${COLORS[p.team] || '#566a67'};--i:${opts.i || 0}" data-k="${esc(p.team + '|' + p.name)}" aria-label="${esc(show(p.name))}, nota ${p.note}">
   <span class="card-shell"></span>
   <span class="card-body">
    ${logo ? `<img class="card-watermark" src="${esc(logo)}" alt="">` : ''}
    <span class="card-portrait photo-${type}"><img src="${esc(photo)}" alt="" loading="lazy" decoding="async"${type === 'champ' ? ` onerror="this.onerror=null;this.src='assets/lol-champs/${esc(p.champ)}.webp'"` : ''}></span>
    <span class="portrait-shade"></span>
    <span class="card-caption"><strong class="card-name">${esc(show(p.name))}</strong><span class="card-summary">KDA <b>${kda}</b><i>·</i>${p.g} ${p.g === 1 ? 'jogo' : 'jogos'}</span></span>
    <span class="card-seal">LSLOL · ${tier.toUpperCase()}${p.adjusted ? ' · AJ' : ''}</span>
   </span>
   <span class="card-crown"></span><span class="card-corner"></span>
   <span class="card-rail"><span class="card-note">${p.note}</span><span class="card-role">${ROLE2[p.role] || ''}</span><span class="card-trend" data-trend="${trend}" title="${esc(tt[1])}">${tt[0]}</span>${logo ? `<img class="card-team" src="${esc(logo)}" alt="">` : ''}</span>
   <span class="card-reflection"></span>
  </button>`;
}

let cur = ROUNDS[ROUNDS.length - 1];
const fromUrl = new URLSearchParams(location.search).get('r');
if (fromUrl && ROUNDS.some(r => r.id === fromUrl)) cur = ROUNDS.find(r => r.id === fromUrl);

function render() {
  const R = cur;
  // seleção: melhor nota de cada rota (desempate: mais jogos)
  const best = ROLE_ORDER.map(role => R.players.filter(p => p.role === role).sort((a, b) => b.note - a.note || b.g - a.g)[0]).filter(Boolean);
  const mvp = [...best].sort((a, b) => b.note - a.note || b.g - a.g)[0];
  const lanes = ps => {
    const solo = ps.filter(p => ['TOP', 'JUNGLE', 'MIDDLE'].includes(p.role)), bot = ps.filter(p => ['BOTTOM', 'UTILITY'].includes(p.role));
    const sort = a => a.sort((x, y) => ROLE_ORDER.indexOf(x.role) - ROLE_ORDER.indexOf(y.role) || y.g - x.g);
    return `<div class="ct-lanes">${solo.length ? `<div class="ct-lane"><h4>SOLO LANERS</h4><div class="ct-row">${sort(solo).map((p, i) => card(p, { i })).join('')}</div></div>` : ''}${bot.length ? `<div class="ct-lane"><h4>BOT LANE</h4><div class="ct-row">${sort(bot).map((p, i) => card(p, { i: i + 3 })).join('')}</div></div>` : ''}</div>`;
  };
  app.innerHTML = `
  <section class="ct-sec ct-deal" aria-labelledby="ct-h-sel"><h2 class="st-h" id="ct-h-sel">SELEÇÃO DA <em>RODADA</em> <small>${esc(R.label)} · ${esc(R.sub)} · ${Math.round(R.players.reduce((s, p) => s + p.g, 0) / 10)} jogos</small></h2>
    <div class="ct-sel">${mvp ? `<div class="ct-mvp"><b>★ MVP DA RODADA</b>${card(mvp, {})}</div>` : ''}
      <div class="ct-five">${best.map((p, i) => `<figure>${card(p, { i })}<figcaption>${ROLE_NAME[p.role]}</figcaption></figure>`).join('')}</div></div></section>
  <section class="ct-sec" aria-labelledby="ct-h-teams"><h2 class="st-h" id="ct-h-teams">CARTAS DOS <em>TIMES</em> <small>nota do time = média das cartas</small></h2>
    <div class="ct-teams">${R.teams.map(t => { const tier = C.tierOf(t.note).id; return `<article class="ct-team ct-deal t-${tier}" style="--team:${COLORS[t.id] || '#46d68c'}">
      <div class="ct-th">${tlogo(t.id) ? `<img src="${esc(tlogo(t.id))}" alt="">` : ''}<div><h3>${esc(tname(t.id))}</h3><small>${t.players.reduce((s, p) => Math.max(s, p.g), 0)} jogos na rodada</small></div>
      <div class="ct-tn"><b>${t.note.toFixed(1).replace('.', ',')}</b><span>NOTA DO TIME</span></div></div>${lanes(t.players)}</article>`; }).join('')}</div></section>
  <section class="ct-sec" aria-labelledby="ct-h-rank"><h2 class="st-h" id="ct-h-rank">RANKING DA <em>RODADA</em> <small>todas as notas, por rota</small></h2>
    <div class="ct-rank">${ROLE_ORDER.map(role => `<div class="ct-col"><h4>${ROLE_NAME[role]}</h4><ol>${R.players.filter(p => p.role === role).sort((a, b) => b.note - a.note).map(p => `<li class="t-${p.tier}" data-k="${esc(p.team + '|' + p.name)}">${tlogo(p.team) ? `<img src="${esc(tlogo(p.team))}" alt="">` : ''}<span>${esc(show(p.name))}</span><b>${p.note}</b></li>`).join('')}</ol></div>`).join('')}</div></section>
  <p class="ct-how"><b>Como sai a nota?</b> Cada partida da transmissão vira uma nota comparando o jogador com quem joga na mesma rota no campeonato: KDA, participação nos abates, farm por minuto, ouro por minuto, mortes por minuto e vitória (suporte não é cobrado por farm). A nota da rodada é a média das partidas dele na semana. A organização pode ajustar uma nota; cartas ajustadas têm a marca <b>AJ</b>. Faixas: 0–59 Bagre · 60–69 Mediano · 70–79 Bom · 80–89 Craque · 90+ GOD.</p>`;
  document.querySelectorAll('#ct-rounds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === R.id));
}

$('ct-rounds').innerHTML = ROUNDS.map(r => `<button type="button" data-r="${r.id}"><span>${esc(r.label)}</span><small>${esc(r.sub.replace(/^Fase de pontos · /, ''))}</small></button>`).join('');
$('ct-rounds').addEventListener('click', e => {
  const b = e.target.closest('button[data-r]'); if (!b) return;
  cur = ROUNDS.find(r => r.id === b.dataset.r); history.replaceState(null, '', '?r=' + cur.id); render();
});
$('ct-legend').innerHTML = [...C.TIERS].reverse().map(t => `<span class="t-${t.id}"><i></i>${t.name}<small>${t.min}${t.id === 'god' ? '+' : '–' + (t.min === 0 ? 59 : t.min + 9)}</small></span>`).join('');
render();
// a seleção atual fica visível ao abrir
const on = document.querySelector('#ct-rounds [aria-pressed=true]'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 20;

// carta aberta
const modal = $('ct-modal'), mbox = $('ct-mbox');
function open(k) {
  const p = cur.players.find(x => x.team + '|' + x.name === k); if (!p) return;
  const t = C.tierOf(p.note), kda = ((p.k + p.a) / Math.max(1, p.d)).toFixed(2).replace('.', ',');
  mbox.className = 'ct-mbox t-' + p.tier;
  mbox.innerHTML = `${card(p, { big: true })}<div><h3>${esc(show(p.name))}</h3><div style="color:var(--muted,#8ba99b);font:600 13px 'Space Grotesk',sans-serif">${esc(tname(p.team))} · ${ROLE_NAME[p.role]}</div>
    <span class="ct-tierchip">${t.name.toUpperCase()} · ${p.note}</span>
    <dl><dt>Rodada</dt><dd>${esc(cur.label)} (${esc(cur.sub)})</dd><dt>Jogos</dt><dd>${p.g} (${p.w} ${p.w === 1 ? 'vitória' : 'vitórias'})</dd><dt>KDA médio</dt><dd>${kda} (${p.k}/${p.d}/${p.a} somando os jogos)</dd><dt>Campeão</dt><dd>${esc(stats.champNames?.[p.champ] || p.champ)}</dd>${p.adjusted ? `<dt>Nota da fórmula</dt><dd>${p.auto} (ajustada para ${p.note})</dd>` : ''}</dl>
    <div class="ct-acts"><a href="/wiki#/jogador/${esc(pid(p.name))}">Perfil na wiki ↗</a><a href="/estatisticas">Estatísticas ↗</a></div></div>`;
  modal.hidden = false; $('ct-close').focus();
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-k]'); if (c && !c.closest('#ct-mbox')) { open(c.dataset.k); return; }
  if (e.target === modal || e.target.closest('#ct-close')) modal.hidden = true;
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') modal.hidden = true; });
// leve inclinação 3D seguindo o mouse
if (matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.addEventListener('pointermove', e => {
    const c = e.target.closest?.('.ct-card'); if (!c) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.setProperty('--ry', (x * 14).toFixed(1) + 'deg'); c.style.setProperty('--rx', (-y * 14).toFixed(1) + 'deg');
  }, { passive: true });
  document.addEventListener('pointerout', e => { const c = e.target.closest?.('.ct-card'); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
}
})();
