import { randomInt } from 'node:crypto';
import * as G from '../lib/game.js';
import * as db from '../lib/store.js';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ', bad = (m, status = 400) => Object.assign(new Error(m), { status });
export async function handle(b, store = db, clock = Date.now) {
  const key = String(b?.key ?? ''); if (!/^[a-z0-9]{16,40}$/.test(key)) throw bad('Please reload the page.'); const now = clock();
  if (b.op === 'create') { for (let i = 0; i < 6; i++) { const code = Array.from({ length: 4 }, () => ABC[randomInt(ABC.length)]).join(''), r = G.newRoom(code, key, b.name, now); if (await store.create(code, r, now)) return G.view(r, key, now); } throw bad('Could not make a room. Try again.', 503); }
  const code = String(b.code ?? '').toUpperCase(); if (!/^[A-Z]{4}$/.test(code)) throw bad('A room code has four letters.');
  for (let i = 0; i < 6; i++) { const got = await store.get(code); if (!got) throw bad('No room has that code.', 404); const r = got.room; let change = G.tick(r, now); if (b.op !== 'state') { ({ join: () => G.join(r, key, b.name), start: () => G.start(r, key, now), say: () => G.say(r, key, b.line), accuse: () => G.accuse(r, key, b.id), next: () => G.next(r, key, now) })[Object.hasOwn({ join: 1, start: 1, say: 1, accuse: 1, next: 1 }, b.op) ? b.op : (() => { throw bad('Unknown move.'); })()](); change = true; } if (!change || (await store.put(code, got.v, r, now))) return G.view(r, key, now); }
  throw bad('Everyone tapped at once. Try again.', 409);
}
export default async function (req, res) { res.setHeader('Cache-Control', 'no-store'); if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' }); try { res.status(200).json(await handle(req.body)); } catch (e) { if (!e.status) console.error(e.message); res.status(e.status ?? 500).json({ error: e.status ? e.message : 'The chits blew away. Try again.' }); } }
