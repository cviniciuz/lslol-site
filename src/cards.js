// Cartinhas: notas ajustadas pela organização.
// GET  /api/cards/adjust          → público: {rodada: {jogador: nota}}
// PUT  /api/admin/cards/adjust    → admin (Cloudflare Access): {round, player, note} ; note null = volta para a fórmula
const reply = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });

export async function adjustments(db) {
  const { results } = await db.prepare('SELECT round, player, note FROM card_adjustments').all();
  const out = {};
  for (const r of results || []) (out[r.round] = out[r.round] || {})[r.player] = r.note;
  return out;
}

export async function cards(request, env, user) {
  const url = new URL(request.url), path = url.pathname;
  if (!env.DB) return reply({ error: 'Banco não configurado.' }, 503);
  try {
    if (path === '/api/cards/adjust' && request.method === 'GET')
      return reply(await adjustments(env.DB), 200, { 'Cache-Control': 'public, max-age=30' });
    if (path === '/api/admin/cards/adjust') {
      if (!user) return reply({ error: 'Acesso restrito.' }, 401);
      if (request.method === 'GET') return reply(await adjustments(env.DB));
      if (request.method !== 'PUT') return reply({ error: 'Método não permitido.' }, 405, { Allow: 'GET, PUT' });
      if (request.headers.get('Origin') !== url.origin) return reply({ error: 'Origem não autorizada.' }, 403);
      const raw = await request.text(); if (raw.length > 2000) return reply({ error: 'Dados grandes demais.' }, 413);
      let b; try { b = JSON.parse(raw); } catch { return reply({ error: 'JSON inválido.' }, 400); }
      const round = String(b?.round || ''), player = String(b?.player || '').trim();
      if (!/^[a-z0-9]{1,8}$/.test(round) || !player || player.length > 60) return reply({ error: 'Rodada ou jogador inválido.' }, 400);
      if (b.note === null || b.note === '') {
        await env.DB.prepare('DELETE FROM card_adjustments WHERE round = ? AND player = ?').bind(round, player).run();
      } else {
        const note = Number(b.note);
        if (!Number.isInteger(note) || note < 0 || note > 99) return reply({ error: 'A nota precisa ser um número inteiro de 0 a 99.' }, 400);
        await env.DB.prepare(`INSERT INTO card_adjustments (round, player, note, updated_by, updated_at) VALUES (?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
          ON CONFLICT(round, player) DO UPDATE SET note = excluded.note, updated_by = excluded.updated_by, updated_at = excluded.updated_at`).bind(round, player, note, user.email).run();
      }
      return reply(await adjustments(env.DB));
    }
    return null;
  } catch (e) {
    console.error('cards', e.message);
    return reply({ error: 'Não foi possível acessar as notas. Confira a migração 0018 do D1.' }, 503);
  }
}
