import { createRemoteJWKSet, jwtVerify } from 'jose';
import { firebase } from '../config.js';

// Shared by the server functions in cloud-functions/. The AI key stays here on the server.
const BASE = 'https://ai-gateway.edgeone.link/v1';
// EdgeOne changes its built-in models now and then, so each job has backups. Set AI_GATEWAY_MODEL to choose your own.
const CHAT = ['@makers/deepseek-v4-flash', '@makers/deepseek-flash', '@makers/minimax-m2.7'];

export const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export class Fail extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }

// A light brake on spam. It counts per running copy of the function, so it slows abuse but does not stop it.
const hits = new Map();
export const address = context => 'ip:' + String(context.clientIp || 'unknown');
export function brake(who, max, ms = 10 * 60e3) {
  const now = Date.now(), ip = who;
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > ms) hits.delete(k);
  const seen = (hits.get(ip) || []).filter(t => now - t < ms); if (seen.length >= max) throw new Fail('rate_limited', 429); seen.push(now); hits.set(ip, seen);
}

// When accounts are on, only signed-in people with a confirmed email can use the AI. Google's public keys prove the sign-in is real.
let keys;
export async function person(context) {
  if (!firebase.projectId) return null; // accounts are off
  const t = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(context.request.headers.get('authorization') || '')?.[1]; if (!t) throw new Fail('sign_in', 401);
  keys ||= createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
  let p; try { p = (await jwtVerify(t, keys, { issuer: 'https://securetoken.google.com/' + firebase.projectId, audience: firebase.projectId, algorithms: ['RS256'] })).payload; } catch (e) { console.error('sign-in check failed', e?.code); throw new Fail(String(e?.code).startsWith('ERR_JW') && e.code !== 'ERR_JWKS_TIMEOUT' ? 'sign_in' : 'ai_down', 401); }
  if (typeof p.sub !== 'string' || !p.sub) throw new Fail('sign_in', 401); if (p.email_verified !== true) throw new Fail('confirm_email', 403);
  return p.sub;
}

export async function readBody(request, limit) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') throw new Fail('bad_request', 403);
  if (!(request.headers.get('content-type') || '').includes('application/json')) throw new Fail('bad_request', 415);
  const text = await request.text(); if (text.length > limit) throw new Fail('too_large', 413);
  let body; try { body = JSON.parse(text); } catch { throw new Fail('bad_request', 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Fail('bad_request', 400);
  return body;
}

export async function ask(env, payload) {
  const key = env.AI_GATEWAY_API_KEY || env.MAKERS_MODELS_KEY; if (!key) throw new Fail('not_set', 503);
  const base = (env.AI_GATEWAY_BASE_URL || BASE).replace(/\/+$/, ''), own = env.AI_GATEWAY_MODEL;
  for (const model of own ? [own] : CHAT) {
    let r; try { r = await fetch(base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify({ model, ...payload }), signal: AbortSignal.timeout(80e3) }); }
    catch (e) { console.error('ai request failed', model, e?.name); throw new Fail('ai_down', 502); }
    if (r.ok) { const d = await r.json().catch(() => null), m = d?.choices?.[0]?.message; if (!m) throw new Fail('ai_down', 502); return m; }
    const why = (await r.text().catch(() => '')).slice(0, 300); console.error('ai error', model, r.status, why); // see it in the EdgeOne logs
    if (r.status === 401 || r.status === 403) throw new Fail('bad_key', 503);
    if (r.status === 429) throw new Fail('rate_limited', 429);
    if (r.status !== 400 && r.status !== 404) throw new Fail('ai_down', 502);
  }
  throw new Fail('no_model', 503);
}

export const guard = run => async context => { try { return reply(await run(context)); } catch (e) { if (!(e instanceof Fail)) console.error(e); return reply({ error: e instanceof Fail ? e.code : 'server' }, e instanceof Fail ? e.status : 500); } };
