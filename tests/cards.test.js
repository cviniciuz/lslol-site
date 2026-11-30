import test from 'node:test';
import assert from 'node:assert/strict';
import { cards } from '../src/cards.js';

// D1 falso: guarda as linhas de card_adjustments num Map
function fakeDB() {
  const rows = new Map();
  return {
    rows,
    prepare(sql) {
      let args = [];
      const st = {
        bind: (...a) => { args = a; return st; },
        async all() { return { results: [...rows.values()] }; },
        async run() {
          if (sql.startsWith('DELETE')) rows.delete(args[0] + '|' + args[1]);
          else rows.set(args[0] + '|' + args[1], { round: args[0], player: args[1], note: args[2], updated_by: args[3] });
          return {};
        },
      };
      return st;
    },
  };
}
const ORIGIN = 'https://lslol.com.br';
const put = (body, origin = ORIGIN) => new Request(ORIGIN + '/api/admin/cards/adjust', { method: 'PUT', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const admin = { email: 'org@lslol' };

test('admin salva, troca e apaga nota; público lê', async () => {
  const env = { DB: fakeDB() };
  let r = await cards(put({ round: 's1', player: 'ByARC Carloz', note: 80 }), env, admin);
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { s1: { 'ByARC Carloz': 80 } });
  r = await cards(put({ round: 's1', player: 'ByARC Carloz', note: 77 }), env, admin);
  assert.deepEqual(await r.json(), { s1: { 'ByARC Carloz': 77 } });
  r = await cards(new Request(ORIGIN + '/api/cards/adjust'), env, null);
  assert.deepEqual(await r.json(), { s1: { 'ByARC Carloz': 77 } });
  r = await cards(put({ round: 's1', player: 'ByARC Carloz', note: null }), env, admin);
  assert.deepEqual(await r.json(), {});
});

test('recusa nota fora de 0–99, origem estranha e quem não é admin', async () => {
  const env = { DB: fakeDB() };
  for (const note of [100, -1, 7.5, 'abc']) assert.equal((await cards(put({ round: 's1', player: 'x', note }), env, admin)).status, 400);
  assert.equal((await cards(put({ round: 'S 1!', player: 'x', note: 50 }), env, admin)).status, 400);
  assert.equal((await cards(put({ round: 's1', player: 'x', note: 50 }, 'https://evil.com'), env, admin)).status, 403);
  assert.equal((await cards(put({ round: 's1', player: 'x', note: 50 }), env, null)).status, 401);
  assert.equal(env.DB.rows.size, 0);
});
