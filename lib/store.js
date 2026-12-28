// One small table in Turso, reached over plain HTTP. A version number stops two moves overwriting each other.
const arg = (v) => (typeof v === 'number' ? { type: 'integer', value: String(v) } : { type: 'text', value: v });
async function sql(...list) { return ask(6000, list); }
async function ask(wait, list) {
  const url = process.env.TURSO_DATABASE_URL.replace('libsql://', 'https://'), r = await fetch(url + '/v2/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.TURSO_AUTH_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ requests: [...list.map(([q, ...a]) => ({ type: 'execute', stmt: { sql: q, args: a.map(arg) } })), { type: 'close' }] }), signal: AbortSignal.timeout(wait) });
  if (!r.ok) throw new Error('Database said ' + r.status); return (await r.json()).results.slice(0, list.length).map((x) => { if (x.type === 'error') throw new Error(x.error.message); return x.response.result; });
}
let ready; const setup = () => (ready ??= sql(['CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, v INTEGER NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL)']).catch((e) => { ready = null; throw e; }));
export async function get(code) { await setup(); const q = [['SELECT v, body FROM rooms WHERE code = ?', code]], [r] = await ask(1200, q).catch(() => ask(4000, q)); /* a stuck read is asked again */ return r.rows[0] ? { v: Number(r.rows[0][0].value), room: JSON.parse(r.rows[0][1].value) } : null; }
export async function create(code, room, now) { await setup(); const [, r] = await sql(['DELETE FROM rooms WHERE at < ?', now - 86400000], ['INSERT INTO rooms (code, v, body, at) VALUES (?, 1, ?, ?) ON CONFLICT DO NOTHING', code, JSON.stringify(room), now]); return r.affected_row_count === 1; }
export async function put(code, v, room, now) { const [r] = await sql(['UPDATE rooms SET v = v + 1, body = ?, at = ? WHERE code = ? AND v = ?', JSON.stringify(room), now, code, v]); return r.affected_row_count === 1; }
