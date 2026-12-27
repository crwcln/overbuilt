// Shared by the server functions in cloud-functions/. The AI key stays here on the server.
const BASE = 'https://ai-gateway.edgeone.link/v1';
// EdgeOne changes its built-in models now and then, so each job has backups. Set AI_GATEWAY_MODEL or AI_VISION_MODEL to choose your own.
const CHAT = ['@makers/deepseek-v4-flash', '@makers/deepseek-flash', '@makers/minimax-m2.7'];
const VISION = ['@makers/kimi-k2.6'];

export const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export class Fail extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }

// A light brake on spam. It counts per running copy of the function, so it slows abuse but does not stop it.
const hits = new Map();
export function brake(context, max, ms = 10 * 60e3) {
  const now = Date.now(), ip = String(context.clientIp || context.request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > ms) hits.delete(k);
  const seen = (hits.get(ip) || []).filter(t => now - t < ms); if (seen.length >= max) throw new Fail('rate_limited', 429); seen.push(now); hits.set(ip, seen);
}

export async function readBody(request, limit) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') throw new Fail('bad_request', 403);
  if (!(request.headers.get('content-type') || '').includes('application/json')) throw new Fail('bad_request', 415);
  const text = await request.text(); if (text.length > limit) throw new Fail('too_large', 413);
  let body; try { body = JSON.parse(text); } catch { throw new Fail('bad_request', 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Fail('bad_request', 400);
  return body;
}

export async function ask(env, kind, payload) {
  const key = env.AI_GATEWAY_API_KEY || env.MAKERS_MODELS_KEY; if (!key) throw new Fail('not_set', 503);
  const base = (env.AI_GATEWAY_BASE_URL || BASE).replace(/\/+$/, ''), own = kind === 'vision' ? env.AI_VISION_MODEL : env.AI_GATEWAY_MODEL;
  for (const model of own ? [own] : kind === 'vision' ? VISION : CHAT) {
    let r; try { r = await fetch(base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify({ model, ...payload }), signal: AbortSignal.timeout(80e3) }); }
    catch (e) { console.error('ai request failed', kind, model, e?.name); throw new Fail('ai_down', 502); }
    if (r.ok) { const d = await r.json().catch(() => null), m = d?.choices?.[0]?.message; if (!m) throw new Fail('ai_down', 502); return m; }
    const why = (await r.text().catch(() => '')).slice(0, 300); console.error('ai error', kind, model, r.status, why); // see it in the EdgeOne logs
    if (r.status === 401 || r.status === 403) throw new Fail('bad_key', 503);
    if (r.status === 429) throw new Fail('rate_limited', 429);
    if (r.status !== 400 && r.status !== 404) throw new Fail('ai_down', 502);
  }
  throw new Fail('no_model', 503);
}

export const guard = run => async context => { try { return reply(await run(context)); } catch (e) { if (!(e instanceof Fail)) console.error(e); return reply({ error: e instanceof Fail ? e.code : 'server' }, e instanceof Fail ? e.status : 500); } };
