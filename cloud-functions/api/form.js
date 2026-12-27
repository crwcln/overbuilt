// POST /api/form: looks at nine still pictures from a workout video. Nothing is saved.
import { ask, brake, guard, readBody, Fail } from '../../lib/ai.js';

const LIFTS = ['Squat', 'Push-up', 'Bowing or picking something up', 'Lunge', 'Pulling to my belly', 'Pushing over my head', 'Chest push', 'Pull-up', 'Hold like a board', 'Something else'];
const prompt = move => `The image holds nine numbered frames, in time order, from a video of someone doing this exercise: ${move}. You are a careful strength coach. Judge only what you can see of the movement: depth, back position, joint paths, balance, range, consistency between frames. Never comment on body shape, size, looks, clothing or identity. Never diagnose. If the frames don't show a person exercising, or the angle hides what matters, set usable to false and say what to film instead in verdict. Be honest: if the form is good, say so and give one refinement. Use very simple words a young child could follow, with no fitness jargon. Reply with JSON only: {"usable":boolean,"verdict":"one plain sentence, under 12 words, naming the main finding","keep":["up to 2 short sentences"],"fix":[{"what":"short name of the issue","cue":"one or two sentences: what you see and what to do on the next set","frame":number}]} with at most 2 fixes, most important first.`;
const text = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';

export const onRequestPost = guard(async context => {
  brake(context, 10);
  const b = await readBody(context.request, 4e6);
  if (!LIFTS.includes(b.move) || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(text(b.image, 4e6))) throw new Fail('bad_request', 400);
  const m = await ask(context.env || {}, 'vision', { max_tokens: 4000, messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: b.image } }, { type: 'text', text: prompt(b.move) }] }] });
  const s = text(m.content, 20000).replace(/<think>[\s\S]*?<\/think>/g, ''); let r; try { r = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch { throw new Fail('ai_down', 502); }
  if (typeof r?.verdict !== 'string') throw new Fail('ai_down', 502);
  return { usable: r.usable !== false, verdict: text(r.verdict, 200), keep: (Array.isArray(r.keep) ? r.keep : []).slice(0, 2).map(k => text(k, 300)).filter(Boolean), fix: (Array.isArray(r.fix) ? r.fix : []).slice(0, 2).map(x => ({ what: text(x?.what, 100), cue: text(x?.cue, 500), frame: Math.min(9, Math.max(0, Math.round(+x?.frame) || 0)) })) };
});
