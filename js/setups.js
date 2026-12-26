// Setups that are kept, for a projector that stays where it is. Each has a name and a photo of its wall, waits on the start page, and comes back without a scan. Or it is a file: a copy to put somewhere safe, or to open on another computer.
import { read, write, forget, toFile, fromFile, thin, thick } from './keep.js';
import { pack, unpack } from './parcel.js';
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), neat = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 40), day = d => { const t = new Date(d), now = new Date(); return t.toDateString() === now.toDateString() ? 'today' : t.toLocaleDateString([], { month: 'short', day: 'numeric', ...(t.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) }); };
const SAFARI = /^((?!chrome|chromium|android|crios|fxios).)*safari/i.test(navigator.userAgent);
// the photo of a wall as the camera saw it, small
export function shot(s, w = 352, h = 220) {
  const B = s.flatOf || s, f = B.fine?.photo ? B.fine : B, c = Object.assign(document.createElement('canvas'), { width: f.mw, height: f.mh }), x = c.getContext('2d'), im = x.createImageData(f.mw, f.mh); let top = 0; const L = []; for (let j = 0; j < f.photo.length; j += 164) L.push(Math.max(f.photo[j], f.photo[j + 1], f.photo[j + 2])); L.sort((a, b) => a - b); top = L[L.length * .97 | 0] || 255; const k = Math.min(2.6, 235 / Math.max(40, top)); for (let j = 0; j < f.photo.length; j += 4) { for (let q = 0; q < 3; q++) im.data[j + q] = Math.min(255, f.photo[j + q] * k); im.data[j + 3] = 255; } x.putImageData(im, 0, 0);
  const o = Object.assign(document.createElement('canvas'), { width: w, height: h }), z = o.getContext('2d'), q = Math.max(w / f.mw, h / f.mh); z.imageSmoothingQuality = 'high'; z.drawImage(c, (w - f.mw * q) / 2, (h - f.mh * q) / 2, f.mw * q, f.mh * q); return o.toDataURL('image/jpeg', .76);
}
export class Setups {
  // o: { surface(), raw(), full(), now(): what is on, to be there again next time, store, changed(), toast(html), put(id) }
  constructor(box, o) {
    Object.assign(this, { box, o, L: [], at: null, how: '', busy: '', said: '', old: null, gone: null });
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('.x')) return box.close(); const k = e.target.closest('[data-keep]')?.dataset.keep; if (k === 'done') box.close(); else if (k === 'file') this.file(this.how === 'one' ? this.id : this.at); else if (k === 'both') this.save(false); else if (k === 'drop') this.drop(this.id); else if (k === 'only') this.loose(); });
    box.addEventListener('submit', e => { e.preventDefault(); const n = neat(box.querySelector('#keepname').value); if (this.how === 'one') this.rename(this.id, n); else this.save(!!this.old, n); }); box.addEventListener('close', () => { this.how = ''; this.o.changed(); });
  }
  async start() { try { const L = await read('setups'); this.L = (Array.isArray(L) ? L : []).filter(q => q?.id && q.name); if (this.L.length) this.o.changed(); } catch { /* a private window */ } }
  list(q = this.L) { this.L = q; return write('setups', q); }
  get now() { return this.L.find(q => q.id === this.at) || null; }
  entry(s, o) { return { name: '', when: Date.now(), pic: shot(s), w: s.projW, h: s.projH, ...o }; }

  // ---- keeping
  ask() { this.said = ''; this.how = this.now ? 'one' : 'save'; this.id = this.at; if (!this.box.open) this.box.showModal(); this.draw(); }
  about(id) { this.said = ''; this.how = 'one'; this.id = id; if (!this.box.open) this.box.showModal(); this.draw(); }
  async whole() { const s = this.o.surface(), raw = this.o.raw(); return { s, rawz: raw ? raw.z || await pack(thin(raw)) : null, full: this.o.full(), was: this.o.now() }; }
  async save(over, name = neat(this.box.querySelector('#keepname')?.value)) {
    if (this.busy) return; this.busy = 'Keeping it'; name ||= this.free('My wall'); this.name = name; this.draw(); const id = over && this.old || 'w' + Date.now().toString(36);
    try { const s = this.o.surface(), q = this.entry(s, { id, name }); await write('setup:' + id, await this.whole()); await this.list([q, ...this.L.filter(x => x.id !== id)]); this.at = id; this.old = null; this.how = 'saved'; navigator.storage?.persist?.().catch(() => {}); } catch (e) { console.warn(e); this.said = 'This browser has no room for it, or doesn’t let a page keep anything. Save it as a file instead.'; this.how = 'sorry'; }
    this.busy = ''; this.draw(); this.o.changed();
  }
  free(n) { let k = 1, t = n; while (this.L.some(q => q.name === t)) t = `${n} ${++k}`; return t; }
  // something about the wall that is on was changed
  async update(s = this.o.surface()) { const id = this.at; if (!id) return; clearTimeout(this.soon); this.soon = setTimeout(async () => { try { const had = await read('setup:' + id); if (had && this.at === id) await write('setup:' + id, { ...had, s }); } catch (e) { console.warn(e); } }, 400); }
  // what was on when it was left is on again next time. This little is kept apart, so that it also works while a page is closing
  leave() { if (this.at) this.o.store.set('was-' + this.at, this.o.now()); }
  // the same, when the scan itself has changed, too: it was moved along after a bump. By the time it is written, somebody may have gone on to another wall
  async again(id, s, raw) { clearTimeout(this.soon); try { const z = raw.z ||= await pack(thin(raw)), had = await read('setup:' + id); if (had) await write('setup:' + id, { ...had, s, rawz: z }); } catch (e) { console.warn(e); } }
  async rename(id, name) { const q = this.L.find(x => x.id === id); if (!q || !name) return; q.name = name; await this.list().catch(() => {}); this.said = 'Its name is changed.'; this.draw(); this.o.changed(); }
  async drop(id) { const q = this.L.find(x => x.id === id); if (!q) return; this.box.close(); this.gone = { q, all: await read('setup:' + id).catch(() => null), i: this.L.indexOf(q), at: this.at === id }; await this.list(this.L.filter(x => x !== q)).catch(() => {}); await forget('setup:' + id).catch(() => {}); if (this.at === id) this.at = null; this.o.changed(); this.o.toast(`${esc(q.name)} is gone. <button class="link" data-a="keepback">Bring it back</button>`); }
  async bring() { const g = this.gone; if (!g?.all) return; this.gone = null; try { await write('setup:' + g.q.id, g.all); const L = this.L.slice(); L.splice(g.i, 0, g.q); await this.list(L); if (g.at) this.at = g.q.id; this.o.toast('It is back.'); } catch (e) { console.warn(e); } this.o.changed(); }
  // ---- opening. Gives { s, raw, full, was }
  async fetch(id) { const q = await read('setup:' + id); if (!q?.s) throw new Error('gone'); return { ...q, raw: q.rawz ? { ...thick(await unpack(q.rawz)), z: q.rawz } : null, was: this.o.store.get('was-' + id, null) || q.was }; }

  // ---- as a file
  async file(id) {
    if (this.busy) return; this.busy = 'Packing it'; this.draw(); try { const e = this.L.find(q => q.id === id), q = id ? await read('setup:' + id) : await this.whole(), name = e?.name || this.name || 'My wall', was = id && id !== this.at ? this.o.store.get('was-' + id, null) || q.was : this.o.now(); this.give(await toFile({ v: 1, name, when: e?.when || Date.now(), s: q.s, raw: q.rawz, full: q.full, was }), name); this.said = 'It is in your downloads.'; } catch (e) { console.warn(e); this.said = 'Packing it did not work. Try again.'; } this.busy = ''; this.draw();
  }
  loose() { this.name = neat(this.box.querySelector('#keepname')?.value) || 'My wall'; this.file(null); }
  give(blob, name) { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${name.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim() || 'My wall'}.flowscape` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  // one that came in. It takes its place on the shelf, beside whatever is there
  async take(f) {
    let q; try { q = await fromFile(f); } catch (e) { console.warn(e); return { sorry: e.message === 'newer' ? 'That file was made by a newer FlowScape. Reload this page and try again.' : e.message === 'other' ? 'That is not a FlowScape setup. Its name ends in .flowscape.' : 'That file is damaged, or not all of it is there.' }; }
    const id = 'w' + Date.now().toString(36), e = this.entry(q.s, { id, name: this.free(neat(q.name) || 'My wall'), when: Number.isFinite(q.when) ? q.when : Date.now() }), rawz = await (async () => { if (ArrayBuffer.isView(q.raw)) try { thick(await unpack(q.raw)); return q.raw; } catch (x) { console.warn(x); } return null; })(); try { await write('setup:' + id, { s: q.s, rawz, full: +q.full || 66, was: q.was && typeof q.was === 'object' ? q.was : null }); await this.list([e, ...this.L]); } catch (x) { console.warn(x); return { sorry: 'This browser has no room for it.' }; } this.o.changed(); return { id, name: e.name };
  }

  // ---- what stands in the box
  draw() {
    const k = this.how, q = k === 'one' ? this.L.find(x => x.id === this.id) : null, busy = !!this.busy, pic = q?.pic || (k === 'save' || k === 'saved' ? this.pic ||= shot(this.o.surface()) : ''), old = this.old && this.L.find(x => x.id === this.old), field = this.box.querySelector('#keepname')?.value, name = k === 'one' ? q?.name : field ?? old?.name ?? this.free('My wall'), off = busy ? 'disabled' : '', form = (go, more = '') => `<form><img src="${pic}" alt="" width="352" height="220"><div><label for="keepname">Its name</label><input id="keepname" maxlength="40" autocomplete="off" value="${esc(name)}"><div class="row"><button class="go" ${off}>${busy ? this.busy : go}</button>${more}</div></div></form>`, say = this.said ? `<p class="state ok">${this.said}</p>` : '', copy = `A file is a copy: put it somewhere safe, or open it on another computer that takes over this projector. It holds a photo of the wall.`;
    this.box.querySelector('.in').innerHTML = k === 'save' ? `<h1 id="keept">Save this setup</h1><p>For a projector that stays where it is. Next time, tap its picture on the start page, and the light is back on the wall without a scan.</p>${form(old ? `Save it in place of the old one` : 'Save it', old ? `<button type="button" class="alt" data-keep="both" ${off}>Keep both</button>` : '')}${say}<p class="small">It stays in this browser, on this computer, with a photo of the wall. <button class="link" data-keep="only" ${off}>Only save a file</button></p>`
      : k === 'saved' ? `<h1 id="keept">Saved</h1><p><b>${esc(this.now?.name || '')}</b> is on the start page now. Whatever you change on this wall from here on is kept in it.</p>${say}<div class="row"><button class="go" data-keep="done">Done</button><button class="alt" data-keep="file" ${off}>${busy ? this.busy : 'Save a file, too'}</button></div><p class="small">${copy}${SAFARI ? ' In Safari that is a good idea: it may clear what a page keeps when you don’t visit it for a week.' : ''}</p>`
      : k === 'sorry' ? `<h1 id="keept">Not saved</h1><p>${this.said}</p><div class="row"><button class="go" data-keep="only" ${off}>${busy ? this.busy : 'Save a file'}</button><button class="alt" data-keep="done">Leave it</button></div>`
      : q ? `<h1 id="keept">${esc(q.name)}</h1><p>Saved ${day(q.when)}.${this.at === q.id ? ' Whatever you change on this wall is kept in it.' : ''}</p>${form('Change the name')}${say}<div class="row"><button class="alt" data-keep="file" ${off}>Save a file</button><button class="alt" data-keep="drop" ${off}>Delete it</button></div><p class="small">${copy}</p>` : '';
    if (k !== 'save' && k !== 'saved') this.pic = null;
  }
  // on the start page: the newest few. On the card that asks where: all of them
  strip(n = 3) { return this.L.slice(0, n).map(q => `<button class="wallb" data-setup="${q.id}"><img src="${q.pic}" alt="" width="352" height="220"><span><b>${esc(q.name)}</b><small>No scan needed</small></span></button>`).join('') + (this.L.length > n ? `<button class="link" data-a="allwalls">All ${this.L.length} setups</button>` : ''); }
  shelf() { return this.L.map(q => `<div class="wallr"><button class="wallb" data-setup="${q.id}"><img src="${q.pic}" alt="" width="352" height="220"><span><b>${esc(q.name)}</b><small>Saved ${day(q.when)}. No scan needed</small></span></button><button class="wallm" data-setupmore="${q.id}" aria-label="More about ${esc(q.name)}: its name, a file, delete" title="Name, file, delete">⋯</button></div>`).join(''); }
}
