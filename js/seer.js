// Claude looks at the room while the scan is still going on. One plain photo at the start; then, side by side, Claude says what is there and roughly where (js/claude.js), and the model in this browser gets to know the picture (js/cut.js). Once the scan is done the things are cut out whole, and pulled onto its true edges and depth (js/named.js).
import { look, why } from './claude.js';
import { Cutter } from './cut.js';
import { settled } from './named.js';
import { cameraOf } from './planes.js';
import { planOf } from './plans.js';
import { fit, push } from './pin.js';
// for a picture that is the scan's own, every pixel is where it is
const itself = S => { const c = new Float32Array(S.mw * S.mh * 2); for (let y = 0, j = 0; y < S.mh; y++) for (let x = 0; x < S.mw; x++, j += 2) { c[j] = (x + .5) / S.mw; c[j + 1] = (y + .5) / S.mh; } return c; };
const rest = () => new Promise(r => setTimeout(r, 0));
export class Seer {
  // told(): there is something new to say
  constructor(told) { this.told = told; this.state = ''; this.stop = null; this.run = 0; }
  say(state, words = '') { this.state = state; this.words = words; this.told(); }
  get busy() { return this.state === 'looking' || this.state === 'cutting'; }
  cancel() { this.run++; this.stop?.abort(); this.stop = null; this.plan = this.photo = null; this.cutter?.close(); this.cutter = null; if (this.state) this.say(''); }
  // the photo is there: { data: rgba, w, h }. own: it is the scan's own picture rather than the camera's
  begin(photo) {
    this.cancel(); const id = this.run, s = this.stop = new AbortController(); this.photo = photo; this.say('looking', 'Claude is looking at the room'); this.cutter = new Cutter(); this.ready = this.cutter.see(photo.data, photo.w, photo.h).then(() => true, e => { console.warn('cut', e); return false; });
    this.plan = look(photo, s.signal).then(P => { if (id === this.run) this.say('looking', `Claude found ${P.things.length} things`); return P; }); this.plan.catch(e => { if (id !== this.run || e.message === 'stopped') return; console.warn('claude', e.message, e.said || ''); this.say('sorry', why(e)); });
  }
  // The demo rooms were looked at beforehand. wide: where a point of this camera's picture is in the one they were seen in
  known(room, wide) { this.cancel(); this.wide = wide; this.plan = planOf(room); this.plan.catch(e => { console.warn(e); this.say('sorry', 'The prepared plan did not load. Check the connection.'); }); this.say('looking', 'Claude knows this room'); }
  // Where the walls, the ceiling and the floor meet, as Claude drew it: { facing, seams }, in shares of this camera's picture. Nobody waits for it longer than ms
  async lines(ms = 9e4) {
    const id = this.run, P = this.plan && await Promise.race([this.plan.catch(() => null), new Promise(r => setTimeout(r, ms, null))]); if (!P?.room || id !== this.run || this.photo?.own) return null; const g = !this.photo && this.wide; if (!g) return P.room;
    const M = fit([[0, 0], [1, 0], [1, 1], [0, 1]].map(q => ({ p: g(...q), q }))); return M && { ...P.room, seams: P.room.seams.map(s => ({ ...s, pts: s.pts.map(p => push(M, ...p)) })) };
  }
  // The scan is done. Fills in S.things and S.plan as they come, and says whether there was anything
  async finish(S) {
    const id = this.run, on = () => id === this.run; if (!this.plan) return false; let P; try { P = await this.plan; } catch { return false; } if (!on() || !P) return false; const f = this.photo, cam = f?.own ? itself(S) : cameraOf(S), g = !f && this.wide, L = P.things, out = []; if (g) for (let j = 0; j < cam.length; j += 2) { const q = g(cam[j], cam[j + 1]); cam[j] = q[0]; cam[j + 1] = q[1]; } if (f && !(await this.ready)) { if (on()) this.say('sorry', 'Claude has seen the room, but the part that cuts things out did not load. Check the connection and scan again.'); return false; }
    for (let i = 0; i < L.length; i++) { const t = L[i]; if (!on()) return false; this.say('cutting', `Cutting out ${i + 1} of ${L.length}: ${t.name}`); await rest(); try { let q = t; if (f) { const R = await this.cutter.whole([t.box[0] * f.w, t.box[1] * f.h, t.box[2] * f.w, t.box[3] * f.h], t.pts.map(p => [p[0] * f.w, p[1] * f.h])); if (!R) continue; q = { ...t, mask: R.mask, iw: f.w, ih: f.h }; } const T = settled(S, cam, q); if (T) out.push(T); } catch (e) { console.warn(t.name, e); } }
    if (!on()) return false; S.things = out; S.thingsV = (S.thingsV || 0) + 1; S.plan = { title: P.title, sees: P.sees, music: P.music, palette: P.palette }; this.cutter?.close(); this.cutter = null; this.photo = null; if (!out.length) { this.say('sorry', 'Claude found nothing here that could be cut out. You can still name things by hand.'); return false; } this.say('done'); return true;
  }
}
