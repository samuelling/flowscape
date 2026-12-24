// A few words on the wall, low down in the middle, while something happens in the sky. One line large, one line small under it
import { HEAD } from './sky.js';
const V = HEAD + `uniform vec4 uBox; out vec2 vU; void main(){ vec2 k=vec2(gl_VertexID%6==1||gl_VertexID%6==2||gl_VertexID%6==4?1.:0.,gl_VertexID%6==2||gl_VertexID%6==4||gl_VertexID%6==5?1.:0.); vU=k; gl_Position=vec4(uBox.xy+(k-.5)*uBox.zw*2.,0,1); }`, F = HEAD + `in vec2 vU; uniform sampler2D uImg; uniform vec3 uInk; out vec4 o; void main(){ o=vec4(uInk*texture(uImg,vU).a,1.); }`;
const W = 1536, H = 220, FONT = 'Figtree, system-ui, sans-serif';
export class Say {
  constructor(sky) { this.s = sky; this.P = sky.prog(V, F); this.k = 0; this.t = 0; this.hold = 0; this.c = Object.assign(document.createElement('canvas'), { width: W, height: H }); this.img = sky.G.tex({ w: 1, h: 1, data: new Uint8Array(4) }); }
  put(a, b = '', hold = 6) {
    const x = this.c.getContext('2d'); x.clearRect(0, 0, W, H); x.textAlign = 'center'; x.fillStyle = '#fff'; const line = (t, w, z, y) => { x.font = `${w} ${z}px ${FONT}`; const l = x.measureText(t).width; if (l > W - 40) x.font = `${w} ${Math.floor(z * (W - 40) / l)}px ${FONT}`; x.fillText(t, W / 2, y); }; line(a, 600, 84, 86); if (b) line(b, 400, 46, 166); this.s.G.image(this.img, this.c); this.k = 0; this.t = 0; this.hold = hold;
  }
  hush() { this.hold = 0; }
  step(dt) { this.t += dt; const on = this.t < this.hold; this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (on ? 2.2 : 1.6))); }
  draw(ink = [.86, .93, 1]) { if (this.k < .01) return; const s = this.s, w = Math.min(.92, 1.15 / s.half[0] * .5), h = w * H / W * s.half[0] / s.half[1]; s.use(this.P, { uBox: [0, .78 - (s.o.inset || 0) * 1.5, w, h], uImg: this.img, uInk: ink.map(v => v * this.k * .95) }); s.run(s.B.star, 6); }
}
