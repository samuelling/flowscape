// FlowScape's own small helper on Cloudflare. It lets people without a key of their own have Claude look at their room now and then, with Sam's.
//
//   POST /   { jpeg: base64 }   one photo, as text/plain   → Claude's answer
//   GET  /                                                 → how things stand for whoever asks: { open, left, opens }
//   its address, opened in a browser                       → a page that says whether the key works, and how to put it in (page.js)
//
// The key stays here. All anybody can send is one photo of at most 1280 pixels: the question is put together here, from the same js/ask.js the app uses with a key of its own, so this is of no use for anything but planning a show for a room.
// How much there is for everybody is counted in one place, the Gate, which can't be hurried into counting wrong: so many looks a person a day, so many an hour and a day for all together, and so many dollars a month (wrangler.toml). When the day's are gone it is closed until nine the next morning, Eastern time; when the month's are, until the first.
// The photo is passed on and forgotten. Who asked is kept as a number made from their address and the date, which can't be turned back, and only until the day is over.
import { DurableObject } from 'cloudflare:workers';
import { request, MODEL, WIDE } from '../js/ask.js';
import { page, PAGE } from './page.js';

const HOME = 'https://api.anthropic.com/v1/', VERSION = '2026-10-21', MOST = 1.6e6;
const mark = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).slice(0, 9)].map(v => v.toString(16).padStart(2, '0')).join('');
const num = (v, d) => Number.isFinite(+v) && v !== undefined && v !== '' ? +v : d, limits = env => ({ each: num(env.LOOKS_PER_PERSON, 3), hour: num(env.LOOKS_PER_HOUR, 12), day: num(env.LOOKS_PER_DAY, 30), month: num(env.DOLLARS_PER_MONTH, 75) * 1e6 });
// Money is counted in millionths of a dollar: a token that costs $4 a million is four of them. TOP is the most one look can come to, twenty cents. That much is put aside before it begins, and what it didn't need goes back when it is done, so many at once can't go over either
const TOP = 2e5, price = (env, u) => Math.ceil((u.input_tokens || 0) * num(env.DOLLARS_PER_MILLION_IN, 4) + (u.output_tokens || 0) * num(env.DOLLARS_PER_MILLION_OUT, 20));

// a day begins at nine in the morning, Eastern time
const east = t => Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(t)).map(p => [p.type, p.value]));
export const dayOf = t => { const p = east(t - 9 * 36e5); return `${p.year}-${p.month}-${p.day}`; };
// a month begins on the first at midnight, universal time, as it does for the limits in the Claude Console
export const monthOf = t => new Date(t).toISOString().slice(0, 7), monthIn = t => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - t; };
export const opensIn = t => { const p = east(t), s = ((9 - p.hour + 24) % 24) * 3600 - p.minute * 60 - +p.second; return (s <= 0 ? s + 86400 : s) * 1000; };

export class Gate extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.blockConcurrencyWhile(async () => { this.B = (await ctx.storage.get('book')) || {}; this.K = await ctx.storage.get('key'); }); }
  // Does the key work? Asked once for every key, and again a minute later if it didn't. Listing the models costs nothing. none: there isn't one, unknown: Claude doesn't know it, scope: it can't be used like this, busy: nobody can say just now, good
  async key() { const k = this.env.ANTHROPIC_API_KEY; if (!k) return 'none'; const now = Date.now(), id = await mark(`flowscape|key|${k}`), K = this.K; if (K?.id === id && (K.say === 'good' || now - K.at < 6e4)) return K.say; let say = 'busy'; try { const r = await fetch(`${this.env.CLAUDE_URL || HOME}models?limit=1`, { headers: { 'x-api-key': k, 'anthropic-version': VERSION }, signal: AbortSignal.timeout(8000) }); say = r.ok ? 'good' : r.status === 401 ? 'unknown' : r.status === 429 || r.status >= 500 ? 'busy' : 'scope'; if (!r.ok) console.error('key', r.status, (await r.text()).slice(0, 300)); } catch (e) { console.error('key', String(e)); } if (K?.id !== id && this.B.rest) { delete this.B.rest; await this.ctx.storage.put('book', this.B); } this.K = { id, say, at: now }; await this.ctx.storage.put('key', this.K); return say; }
  // the page for now
  page(now) { const d = dayOf(now), h = Math.floor(now / 36e5), m = monthOf(now), B = this.B; if (B.month !== m) Object.assign(B, { month: m, spent: 0, looks: 0 }); if (B.day !== d) Object.assign(B, { day: d, used: 0, hour: h, hourly: 0, who: {} }); else if (B.hour !== h) { B.hour = h; B.hourly = 0; } return B; }
  stand(who, now = Date.now()) { const L = limits(this.env), B = this.page(now), mine = L.each - (B.who[who] || 0), all = L.day - B.used, soon = L.hour - B.hourly, paid = Math.floor((L.month - B.spent) / TOP), rest = B.rest > now, open = all > 0 && paid > 0 && !rest; return { open, left: Math.max(0, Math.min(mine, all, paid)), busy: open && soon <= 0, month: paid <= 0, rest, opens: paid > 0 ? opensIn(now) : monthIn(now) }; }
  // the month so far, for the page
  sum() { const s = this.stand(''), B = this.B; return { looks: B.looks, part: B.spent / limits(this.env).month, shut: s.month ? 'month' : s.rest ? 'rest' : s.open ? '' : 'day' }; }
  // one look, if there is one: { month } to come back with when it is done, or { no: why not }
  async take(who) { const L = limits(this.env), now = Date.now(), B = this.page(now), no = B.spent + TOP > L.month ? 'month' : B.rest > now ? 'closed' : B.used >= L.day ? 'spent' : (B.who[who] || 0) >= L.each ? 'enough' : B.hourly >= L.hour ? 'wait' : ''; if (no) return { no }; B.used++; B.hourly++; B.who[who] = (B.who[who] || 0) + 1; B.looks++; B.spent += TOP; await this.ctx.storage.put('book', B); return { month: B.month }; }
  // what it came to
  async paid(month, cost) { const B = this.page(Date.now()); B.spent += cost - (B.month === month ? TOP : 0); await this.ctx.storage.put('book', B); return { spent: B.spent, looks: B.looks }; }
  // nothing came of it, so it doesn't count. free: nor did it cost anything. When nobody can say, because the line broke, the money stays counted
  async back(who, month, free) { const B = this.page(Date.now()); if (B.who[who]) { B.who[who]--; B.used = Math.max(0, B.used - 1); B.hourly = Math.max(0, B.hourly - 1); } if (free && B.month === month) { B.spent -= TOP; B.looks--; } await this.ctx.storage.put('book', B); }
  // Claude turned a look down because of the key or the account, not the picture: nobody is offered another until it is worth trying again
  async turned(key) { const now = Date.now(); if (key) { this.K = { ...this.K, say: 'unknown', at: now }; await this.ctx.storage.put('key', this.K); } else { this.B.rest = now + 36e5; await this.ctx.storage.put('book', this.B); } }
}

// how large a JPEG really is, whatever anybody says about it; null for anything that isn't one
export function sizeOf(b) { if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null; for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b[i + 5] << 8 | b[i + 6], w: b[i + 7] << 8 | b[i + 8] }; if (m === 0xd9 || m === 0xda) return null; i += 2 + (b[i + 2] << 8 | b[i + 3]); } return null; }
const bytes = s => { try { const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; } catch { return null; } };
// a home with the newer, long addresses has a whole street of them, one for every device and a new one every day: the first half is the home
export const home = ip => { if (!ip.includes(':')) return ip; const [a, b] = ip.split('::').map(s => s ? s.split(':') : []); return (b ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a).slice(0, 4).map(s => s.replace(/^0+(?=.)/, '')).join(':'); };
const person = req => mark(`${dayOf(Date.now())}|flowscape|${home(req.headers.get('cf-connecting-ip') || 'nobody')}`);

export default {
  async fetch(req, env) {
    const from = req.headers.get('origin') || '', ok = (env.ALLOWED_ORIGINS || 'https://linglab.org,https://samuelling.github.io').split(',').map(s => s.trim()).includes(from), head = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin', ...(ok ? { 'access-control-allow-origin': from, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } : {}) };
    const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: head }), no = (type, status) => say({ type: 'error', error: { type } }, status);
    const gate = env.GATE.get(env.GATE.idFromName('all')); if (req.method === 'GET' && !from && (req.headers.get('accept') || '').includes('text/html')) { const key = await gate.key(), L = limits(env); return new Response(page({ key, each: L.each, dollars: L.month / 1e6, ...(await gate.sum()) }), { headers: PAGE }); }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head }); if (!ok) return no('permission_error', 403); const who = await person(req);
    if (['none', 'unknown', 'scope'].includes(await gate.key())) return no('closed', 503); if (req.method === 'GET') return say(await gate.stand(who)); if (req.method !== 'POST') return no('garbled', 405);
    if (num(req.headers.get('content-length'), 0) > MOST) return no('garbled', 413); const text = await req.text(); if (text.length > MOST) return no('garbled', 413); let q; try { q = JSON.parse(text); } catch { return no('garbled', 400); } const b = typeof q?.jpeg === 'string' && bytes(q.jpeg), z = b && sizeOf(b); if (!z || !(z.w >= 64 && z.h >= 64) || Math.max(z.w, z.h) > WIDE) return no('garbled', 400);
    const T = await gate.take(who); if (T.no) return no(T.no, 429); let r, A; try { r = await fetch(`${env.CLAUDE_URL || HOME}messages`, { method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': VERSION, 'content-type': 'application/json' }, body: JSON.stringify({ ...request(q.jpeg, z.w, z.h), model: env.MODEL || MODEL }), signal: AbortSignal.timeout(110000) }); A = r.ok ? await r.json() : await r.json().catch(() => null); } catch (e) { console.error('claude', String(e)); await gate.back(who, T.month, false); return no('overloaded_error', 502); }
    // what is wrong with Sam's account is for his log, not for a visitor
    if (!r.ok) { const said = `${A?.error?.type}: ${A?.error?.message}`, poor = /credit balance|usage limits|spend/i.test(said), busy = !poor && (r.status === 429 || r.status >= 500), theirs = !poor && (r.status === 400 || r.status === 413); console.error('claude', r.status, said); await gate.back(theirs ? '' : who, T.month, true); if (!busy && !theirs) await gate.turned(r.status === 401); return busy ? no('overloaded_error', 503) : theirs ? no('invalid_request_error', 400) : no('closed', 503); }
    const u = A.usage || {}, cost = u.output_tokens ? price(env, u) : TOP, M = await gate.paid(T.month, cost); console.log(`look ${z.w}x${z.h}, ${u.input_tokens} tokens read and ${u.output_tokens} written, ${(cost / 1e4).toFixed(1)} cents. This month: ${M.looks} looks, $${(M.spent / 1e6).toFixed(2)}`); return say({ type: 'message', stop_reason: A.stop_reason, content: (A.content || []).filter(c => c.type === 'text').map(c => ({ type: 'text', text: c.text })) });
  },
};
