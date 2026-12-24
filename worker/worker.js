// FlowScape's own small helper on Cloudflare. It lets people without a key of their own have Claude look at their room now and then, with Sam's.
//
//   POST /   { jpeg: base64 }   one photo, as text/plain   → Claude's answer
//   GET  /                                                 → how things stand for whoever asks: { open, left, opens }
//
// The key stays here. All anybody can send is one photo of at most 1280 pixels: the question is put together here, from the same js/ask.js the app uses with a key of its own, so this is of no use for anything but planning a show for a room.
// How much there is for everybody is counted in one place, the Gate, which can't be hurried into counting wrong: so many looks a person a day, so many an hour and a day for all together (wrangler.toml). When the day's are gone it is closed until nine the next morning, Eastern time.
// The photo is passed on and forgotten. Who asked is kept as a number made from their address and the date, which can't be turned back, and only until the day is over.
import { DurableObject } from 'cloudflare:workers';
import { request, MODEL, WIDE } from '../js/ask.js';

const HOME = 'https://api.anthropic.com/v1/messages', VERSION = '2026-10-21', MOST = 1.6e6;
const num = (v, d) => Number.isFinite(+v) && v !== undefined && v !== '' ? +v : d, limits = env => ({ each: num(env.LOOKS_PER_PERSON, 3), hour: num(env.LOOKS_PER_HOUR, 12), day: num(env.LOOKS_PER_DAY, 30) });

// a day begins at nine in the morning, Eastern time
const east = t => Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(t)).map(p => [p.type, p.value]));
export const dayOf = t => { const p = east(t - 9 * 36e5); return `${p.year}-${p.month}-${p.day}`; };
export const opensIn = t => { const p = east(t), s = ((9 - p.hour + 24) % 24) * 3600 - p.minute * 60 - +p.second; return (s <= 0 ? s + 86400 : s) * 1000; };

export class Gate extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.blockConcurrencyWhile(async () => { this.B = (await ctx.storage.get('book')) || {}; }); }
  // the page for now
  page(now) { const d = dayOf(now), h = Math.floor(now / 36e5), B = this.B; if (B.day !== d) this.B = { day: d, used: 0, hour: h, hourly: 0, who: {} }; else if (B.hour !== h) { B.hour = h; B.hourly = 0; } return this.B; }
  stand(who, now = Date.now()) { const L = limits(this.env), B = this.page(now), mine = L.each - (B.who[who] || 0), all = L.day - B.used, soon = L.hour - B.hourly; return { open: all > 0, left: Math.max(0, Math.min(mine, all)), busy: all > 0 && soon <= 0, opens: opensIn(now) }; }
  // one look, if there is one
  async take(who) { const L = limits(this.env), now = Date.now(), B = this.page(now); if (B.used >= L.day) return 'spent'; if ((B.who[who] || 0) >= L.each) return 'enough'; if (B.hourly >= L.hour) return 'wait'; B.used++; B.hourly++; B.who[who] = (B.who[who] || 0) + 1; await this.ctx.storage.put('book', B); return ''; }
  // nothing came of it, so it doesn't count
  async back(who) { const B = this.page(Date.now()); if (!B.who[who]) return; B.who[who]--; B.used = Math.max(0, B.used - 1); B.hourly = Math.max(0, B.hourly - 1); await this.ctx.storage.put('book', B); }
}

// how large a JPEG really is, whatever anybody says about it; null for anything that isn't one
export function sizeOf(b) { if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null; for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b[i + 5] << 8 | b[i + 6], w: b[i + 7] << 8 | b[i + 8] }; if (m === 0xd9 || m === 0xda) return null; i += 2 + (b[i + 2] << 8 | b[i + 3]); } return null; }
const bytes = s => { try { const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; } catch { return null; } };
async function person(req) { const t = `${dayOf(Date.now())}|flowscape|${req.headers.get('cf-connecting-ip') || 'nobody'}`, h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(h).slice(0, 9)].map(v => v.toString(16).padStart(2, '0')).join(''); }

export default {
  async fetch(req, env) {
    const from = req.headers.get('origin') || '', ok = (env.ALLOWED_ORIGINS || 'https://linglab.org,https://samuelling.github.io').split(',').map(s => s.trim()).includes(from), head = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin', ...(ok ? { 'access-control-allow-origin': from, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } : {}) };
    const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: head }), no = (type, status) => say({ type: 'error', error: { type } }, status);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head }); if (!ok) return no('permission_error', 403); const gate = env.GATE.get(env.GATE.idFromName('all')), who = await person(req);
    if (req.method === 'GET') { const s = await gate.stand(who); return say(env.ANTHROPIC_API_KEY ? s : { ...s, open: false, left: 0 }); } if (req.method !== 'POST') return no('garbled', 405); if (!env.ANTHROPIC_API_KEY) return no('closed', 503);
    if (num(req.headers.get('content-length'), 0) > MOST) return no('garbled', 413); const text = await req.text(); if (text.length > MOST) return no('garbled', 413); let q; try { q = JSON.parse(text); } catch { return no('garbled', 400); } const b = typeof q?.jpeg === 'string' && bytes(q.jpeg), z = b && sizeOf(b); if (!z || !(z.w >= 64 && z.h >= 64) || Math.max(z.w, z.h) > WIDE) return no('garbled', 400);
    const why = await gate.take(who); if (why) return no(why, 429); let r, A; try { r = await fetch(env.CLAUDE_URL || HOME, { method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': VERSION, 'content-type': 'application/json' }, body: JSON.stringify({ ...request(q.jpeg, z.w, z.h), model: env.MODEL || MODEL }), signal: AbortSignal.timeout(110000) }); A = await r.json(); } catch (e) { console.error('claude', String(e)); await gate.back(who); return no('overloaded_error', 502); }
    // what is wrong with Sam's account is for his log, not for a visitor
    if (!r.ok) { console.error('claude', r.status, A?.error?.type, A?.error?.message); await gate.back(who); return no(r.status === 429 || r.status >= 500 ? 'overloaded_error' : 'closed', 503); }
    console.log('look', z.w, z.h, A.usage?.input_tokens, A.usage?.output_tokens); return say({ type: 'message', stop_reason: A.stop_reason, content: (A.content || []).filter(c => c.type === 'text').map(c => ({ type: 'text', text: c.text })) });
  },
};
