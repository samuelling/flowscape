// The way to Claude, only ever taken when somebody has switched it on. With a key of your own the picture goes from this browser straight to Anthropic, and to nobody else. Without one it goes by way of FlowScape's own small helper (worker/), which has Sam's key and lets everybody have a few looks a day.
import { request, read, WIDE } from './ask.js';
export const HELPER = 'https://flowscape-look.samuelling.workers.dev/';
const HOME = 'https://api.anthropic.com/v1/', VERSION = '2026-10-21', AT = 'gf-claude-key';

// The key stays in this browser: until the tab is closed, or for good if somebody wants that. It is never shown again, never sent to the phone, and never kept with a scan
const box = n => { try { return globalThis[n]; } catch { return null; } }; let mem = '';
export const key = {
  get value() { try { return box('sessionStorage')?.getItem(AT) || box('localStorage')?.getItem(AT) || mem; } catch { return mem; } }, get kept() { try { return !!box('localStorage')?.getItem(AT); } catch { return false; } },
  set(v, keep) { this.forget(); mem = v; try { box(keep ? 'localStorage' : 'sessionStorage')?.setItem(AT, v); } catch { /* a private window: it lasts as long as the page */ } }, forget() { mem = ''; for (const s of ['sessionStorage', 'localStorage']) try { box(s)?.removeItem(AT); } catch { /* fine */ } },
  // the last four, so that somebody with several can tell which it is
  get tail() { return this.value.slice(-4); }, fits: v => /^sk-ant-[\w-]{20,}$/.test(v),
};
// How the shared key stands for whoever is here: { open, left, busy, month: this month’s money is gone, rest: Claude turned the last look down }. null while nobody has asked, or where there is no helper with a key
let stand = null; export const shared = () => stand, way = () => key.value ? 'own' : stand ? 'lent' : '', ready = () => way() === 'own' || !!(stand?.open && stand.left > 0);
const heads = k => ({ 'x-api-key': k, 'anthropic-version': VERSION, 'anthropic-dangerous-direct-browser-access': 'true' });

// what went wrong, for whoever stands there. own: with a key of their own
const WHY = { authentication_error: 'Anthropic doesn’t know that key. Perhaps it was deleted, or has run out.', permission_error: 'That key isn’t allowed to do this. Make one for the Default workspace.', billing_error: 'There is a problem with the billing of that account.', rate_limit_error: 'That account has reached a limit for now.', overloaded_error: 'Claude is very busy just now. Try again in a minute.', api_error: 'Something went wrong at Anthropic. Try again in a minute.', timeout_error: 'Claude took too long. Try again.', refused: 'Claude would rather not plan a show from this picture.', garbled: 'Claude’s answer came back unreadable. Try again.', long: 'Claude’s answer broke off. Try again.', offline: 'Claude can’t be reached. Check the connection.', slow: 'Claude took too long. Try again.', spent: 'Today’s shared looks are used up. They come back tomorrow morning, and a key of your own works at any time.', enough: 'You have had your looks for today. They come back tomorrow morning, and a key of your own works at any time.', month: 'This month’s shared looks are used up. They come back on the first, and a key of your own works at any time.', wait: 'Many people are looking just now. Try again in a few minutes.', closed: 'The shared key is resting. A key of your own works at any time.' };
export const why = e => (e.message === 'invalid_request_error' && /credit balance/i.test(e.said || '') ? 'That account has no credit left. Add some under Billing, then try again.' : e.message === 'invalid_request_error' && /limit/i.test(e.said || '') ? 'That account has reached the spending limit you set.' : WHY[e.message]) || 'Claude could not look just now.';

async function ask(url, o, wait = 120000) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), wait), off = () => stop.abort(); o.signal?.addEventListener('abort', off); let r; try { r = await fetch(url, { ...o, signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); const j = await r.json().catch(() => null); if (!r.ok || !j) { const e = j?.error; throw Object.assign(new Error(e?.type || (r.status === 429 ? 'rate_limit_error' : r.status > 499 ? 'api_error' : 'garbled')), { said: String(e?.message || '').slice(0, 300), status: r.status }); } return j; }
  catch (e) { if (e.name === 'AbortError') throw new Error(o.signal?.aborted ? 'stopped' : 'slow'); if (e instanceof TypeError) throw new Error('offline'); throw e; } finally { clearTimeout(t); o.signal?.removeEventListener('abort', off); }
}
// Is this key good? Listing the models costs nothing
export const test = k => ask(HOME + 'models?limit=1', { headers: heads(k) }, 20000);
export const lent = () => ask(HELPER, { method: 'GET' }, 8000).then(q => stand = typeof q?.left === 'number' ? q : null, () => stand = null);

// a photo as it is sent: no wider than Claude looks at without shrinking it, and with nothing in the file but the picture
async function jpeg({ data, w, h }) { const k = Math.min(1, WIDE / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k), a = Object.assign(document.createElement('canvas'), { width: w, height: h }), b = Object.assign(document.createElement('canvas'), { width: W, height: H }); a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer, data.byteOffset, w * h * 4), w, h), 0, 0); const x = b.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, W, H); const u = b.toDataURL('image/jpeg', .86); return { b64: u.slice(u.indexOf(',') + 1), W, H }; }
// The look itself. Gives { title, sees, music, palette, things: [{ name, kind, box, pts, tip }], room: { facing, seams: [{ kind, pts }] } }, with every place as 0..1 of the photo
export async function look(photo, signal) {
  const { b64, W, H } = await jpeg(photo), own = key.value, A = own ? await ask(HOME + 'messages', { method: 'POST', signal, headers: { ...heads(own), 'content-type': 'application/json' }, body: JSON.stringify(request(b64, W, H)) }) : stand ? await ask(HELPER, { method: 'POST', signal, headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ jpeg: b64, w: W, h: H }) }) : (() => { throw new Error('closed'); })();
  if (!own) lent(); const P = read(A, W, H), at = ([x, y]) => [x / W, y / H]; P.things = P.things.map(t => ({ ...t, box: [t.box[0] / W, t.box[1] / H, t.box[2] / W, t.box[3] / H], pts: t.pts.map(at), ...(t.tip ? { tip: at(t.tip) } : {}) })); P.room.seams = P.room.seams.map(s => ({ ...s, pts: s.pts.map(at) })); return P;
}
