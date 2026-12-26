// Raja Mantri Chor Sipahi. The server keeps the chits; players only ever see what view() gives them.
export const ROUNDS = 5, SEATS = 4, MOST = 6, ASK = 75000, POINTS = { raja: 1000, mantri: 800, sipahi: 500, praja: 300, chor: 0 };
export const LINES = ['I am the Mantri. Obviously.', 'Look at my face. Is this a Chor face?', 'It is not me, I swear on my phone battery.', 'Why is everyone looking at me?', 'Ask the other one. Just ask.', 'I was in the bathroom.', 'Trust me, Sipahi ji.', 'I cannot lie, I am bad at it.', 'You are wasting time. It is them.', 'Fine, I am the Chor. Happy?'];
const NERVOUS = [2, 3, 5, 8, 9], CALM = [0, 1, 4, 6, 7], BOTS = ['Golu', 'Pinky', 'Montu', 'Chhoti', 'Babloo'];
const fail = (m) => { throw Object.assign(new Error(m), { status: 400 }); }, name = (n) => { const x = String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 16); return x || fail('Type your name first.'); };
export const newRoom = (code, key, who, now) => ({ code, stage: 'lobby', round: 0, players: [{ id: 1, key, name: name(who), score: 0 }], made: now, until: 0, log: [], plan: [] });
const me = (r, key) => r.players.find((p) => p.key === key && !p.bot) ?? fail('You are not in this game.');
export function join(r, key, who) { if (r.players.some((p) => p.key === key)) return; if (r.stage !== 'lobby') fail('This game has already started.'); if (r.players.length >= MOST) fail('This game is full.'); const n = name(who); if (r.players.some((p) => p.name.toLowerCase() === n.toLowerCase())) fail('Someone here already has that name.'); r.players.push({ id: Math.max(...r.players.map((p) => p.id)) + 1, key, name: n, score: 0 }); }
const by = (r, role) => r.players.find((p) => p.role === role), pick = (a, rand) => a[Math.floor(rand() * a.length)];
export const suspects = (r) => r.players.filter((p) => ['mantri', 'chor', 'praja'].includes(p.role));
export function start(r, key, now, rand = Math.random) {
  const p = me(r, key); if (p !== r.players.find((x) => !x.bot)) fail('Only the host can start.'); if (r.stage !== 'lobby' && r.stage !== 'over') fail('The game is already going.'); if (r.stage === 'over') { r.round = 0; for (const x of r.players) x.score = 0; }
  for (const b of BOTS) if (r.players.length < SEATS && !r.players.some((x) => x.name === b)) r.players.push({ id: Math.max(...r.players.map((x) => x.id)) + 1, name: b, bot: true, score: 0 }); deal(r, now, rand);
}
function deal(r, now, rand) {
  const roles = ['raja', 'mantri', 'chor', 'sipahi', 'praja', 'praja'].slice(0, r.players.length); for (let i = roles.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [roles[i], roles[j]] = [roles[j], roles[i]]; } r.players.forEach((p, i) => { p.role = roles[i]; p.got = 0; }); r.round++; r.stage = 'doubt'; r.until = now + ASK; r.log = []; r.accused = null; r.plan = [];
  for (const p of suspects(r)) if (p.bot) { const n = 1 + Math.floor(rand() * 2); for (let k = 0; k < n; k++) r.plan.push({ at: now + 2500 + k * 9000 + rand() * 7000, id: p.id, line: pick(rand() < (p.role === 'chor' ? 0.7 : 0.3) ? NERVOUS : CALM, rand) }); } const s = by(r, 'sipahi'); if (s.bot) r.plan.push({ at: now + 24000 + rand() * 9000, id: s.id, guess: true }); r.plan.sort((a, b) => a.at - b.at);
}
export function say(r, key, line) { const p = me(r, key); if (r.stage !== 'doubt') fail('Not now.'); if (!suspects(r).includes(p)) fail('Only suspects can plead.'); if (!LINES[line]) fail('Pick a line.'); if (r.log.filter((l) => l.id === p.id).length >= 4) fail('You have said enough.'); r.log.push({ id: p.id, line }); }
function verdict(r, id) { const c = by(r, 'chor'), s = by(r, 'sipahi'); r.accused = id; for (const p of r.players) p.got = POINTS[p.role]; if (id !== c.id) { s.got = 0; c.got = 500; } for (const p of r.players) p.score += p.got; r.stage = r.round >= ROUNDS ? 'over' : 'reveal'; r.until = 0; r.plan = []; }
export function accuse(r, key, id) { const p = me(r, key); if (r.stage !== 'doubt' || p.role !== 'sipahi') fail('Only the Sipahi can do that.'); if (!suspects(r).some((x) => x.id === id)) fail('Pick one of the suspects.'); verdict(r, id); }
export function next(r, key, now, rand = Math.random) { me(r, key); if (r.stage !== 'reveal') return; deal(r, now, rand); }
// Things that happen because time has passed. Returns true if anything changed.
export function tick(r, now, rand = Math.random) {
  if (r.stage !== 'doubt') return false; let hit = false; while (r.stage === 'doubt' && r.plan.length && r.plan[0].at <= now) { const e = r.plan.shift(); hit = true; if (e.guess) { const all = suspects(r), sus = (p) => r.log.filter((l) => l.id === p.id && NERVOUS.includes(l.line)).length + rand() * 1.2; verdict(r, [...all].map((p) => [sus(p), p.id]).sort((a, b) => b[0] - a[0])[0][1]); } else r.log.push({ id: e.id, line: e.line }); } if (r.stage === 'doubt' && now >= r.until) { verdict(r, pick(suspects(r), rand).id); r.late = true; hit = true; } return hit;
}
export function view(r, key, now) {
  const mine = me(r, key), open = r.stage === 'reveal' || r.stage === 'over'; return { code: r.code, stage: r.stage, round: r.round, rounds: ROUNDS, left: r.until ? Math.max(0, Math.ceil((r.until - now) / 1000)) : 0, you: mine.id, host: r.players.find((x) => !x.bot).id, role: mine.role ?? null, log: r.log, accused: r.accused ?? null, players: r.players.map((p) => ({ id: p.id, name: p.name, bot: !!p.bot, score: p.score, got: open ? p.got : null, role: open || p === mine || p.role === 'raja' || p.role === 'sipahi' ? p.role ?? null : null })) };
}
