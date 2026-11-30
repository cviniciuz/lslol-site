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
const show = n => { const s = slug(base(n)); return (W.mainNick || {})[ALIAS[s] || s] || base(n); };
const COLORS = { 'teams-6a964dc0': '#8a55f0', 'teams-992ac40c': '#e9edf2', 'teams-d20fa3b8': '#3a7fe0', 'teams-d1e43c78': '#c1933a', 'teams-938aade6': '#e0482a', 'teams-e609bb84': '#e02b2b', 'teams-4a8ae38e': '#6fc3ee', 'teams-a114ae30': '#f08a1a', 'teams-1a4c86cf': '#e0344f' };
const ROLE = { TOP: 'Topo', JUNGLE: 'Selva', MIDDLE: 'Meio', BOTTOM: 'Atirador', UTILITY: 'Suporte' };
const ORDER = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];

const toast = (msg, err) => { const t = $('ad-toast'); t.textContent = msg; t.className = 'ad-toast' + (err ? ' err' : ''); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); };
const stats = await fetch('/assets/stats/regional.json?h=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).catch(() => null);
let adj = await fetch('/api/admin/cards/adjust', { cache: 'no-store' }).then(async r => { if (!r.ok) throw (await r.json().catch(() => ({}))).error || r.status; return r.json(); })
  .catch(e => { $('ad-app').innerHTML = `<p class="st-cover">Sem acesso: ${esc(e)}. Entre pelo painel (/admin) com o e-mail autorizado.</p>`; return null; });
if (!adj || !stats?.gameRows) return;
const TEAMS = stats.teams || {};
let rounds = C.compute(stats.gameRows, adj), cur = rounds[rounds.length - 1].id, q = '';

function render() {
  const R = rounds.find(r => r.id === cur);
  $('ad-rounds').innerHTML = rounds.map(r => `<button type="button" data-r="${r.id}" aria-pressed="${r.id === cur}"><span>${esc(r.label)}</span><small>${esc(r.sub.replace(/^Fase de pontos · /, ''))}</small></button>`).join('');
  const qq = q.toLowerCase();
  $('ad-app').innerHTML = R.teams.map(t => {
    const ps = t.players.filter(p => !qq || show(p.name).toLowerCase().includes(qq) || p.name.toLowerCase().includes(qq) || (TEAMS[t.id]?.name || '').toLowerCase().includes(qq))
      .sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role) || b.g - a.g);
    if (!ps.length) return '';
    return `<section class="ad-team" style="--team:${COLORS[t.id] || '#46d68c'}"><h2>${TEAMS[t.id]?.logo ? `<img src="/${esc(TEAMS[t.id].logo.replace(/^\//,''))}" alt="">` : ''}${esc(TEAMS[t.id]?.name || t.id)}</h2>
      <div class="ad-row head"><span>NOTA</span><span>JOGADOR</span><span>J</span><span>K/D/A</span><span>FÓRMULA</span><span>NOVA NOTA</span></div>
      ${ps.map(p => `<div class="ad-row${p.adjusted ? ' adj' : ''}" data-p="${esc(p.name)}"><span class="ad-n t-${p.tier}">${p.note}</span>
        <span class="ad-nm"><b>${esc(show(p.name))}</b><small>${ROLE[p.role] || ''} · ${esc(p.name)}</small></span>
        <span class="ad-c">${p.g}</span><span class="ad-c">${p.k}/${p.d}/${p.a}</span><span class="ad-f">${p.auto}</span>
        <span class="ad-ed"><input type="number" min="0" max="99" inputmode="numeric" value="${p.adjusted ? p.note : ''}" placeholder="${p.auto}" aria-label="Nova nota de ${esc(show(p.name))}"><button type="button" class="save">Salvar</button><button type="button" class="reset"${p.adjusted ? '' : ' disabled'} title="Voltar para a nota da fórmula">Fórmula</button></span></div>`).join('')}</section>`;
  }).join('') || '<p class="st-cover">Ninguém encontrado.</p>';
}

async function save(player, note) {
  const r = await fetch('/api/admin/cards/adjust', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ round: cur, player, note }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { toast(d.error || 'Não foi possível salvar.', true); return; }
  adj = d; rounds = C.compute(stats.gameRows, adj);
  const keep = document.activeElement?.closest?.('.ad-row')?.dataset.p;
  render();
  toast(note === null ? `${show(player)}: voltou para a fórmula` : `${show(player)}: nota ${note} salva`);
  if (keep) document.querySelector(`.ad-row[data-p="${CSS.escape(keep)}"] input`)?.focus();
}
$('ad-rounds').addEventListener('click', e => { const b = e.target.closest('button[data-r]'); if (b) { cur = b.dataset.r; render(); } });
$('ad-q').addEventListener('input', e => { q = e.target.value.trim(); render(); });
$('ad-app').addEventListener('click', e => {
  const row = e.target.closest('.ad-row[data-p]'); if (!row) return;
  if (e.target.closest('.save')) {
    const v = row.querySelector('input').value.trim();
    if (v === '') { toast('Digite a nota (0 a 99) antes de salvar.', true); return; }
    const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > 99) { toast('A nota precisa ser de 0 a 99.', true); return; }
    save(row.dataset.p, n);
  } else if (e.target.closest('.reset')) save(row.dataset.p, null);
});
$('ad-app').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.ad-row input')) e.target.closest('.ad-row').querySelector('.save').click(); });
render();
})();
