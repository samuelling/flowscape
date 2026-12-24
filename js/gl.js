// Small WebGL2 helper. Row 0 of every texture is the top of the picture.
const VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
float fsSqr(float x){ return x*x; } vec2 fsSqr(vec2 x){ return x*x; } vec3 fsSqr(vec3 x){ return x*x; } float fsPow(float x,float e){ return pow(max(0.,x),e); } vec2 fsPow(vec2 x,vec2 e){ return pow(max(vec2(0),x),e); } vec3 fsPow(vec3 x,vec3 e){ return pow(max(vec3(0),x),e); } vec4 fsPow(vec4 x,vec4 e){ return pow(max(vec4(0),x),e); }
`;
// What is a hair below nothing (.5+.5*sin(x) can be) has no 10th power on some machines, and one such pixel is a black square on the wall once the picture is made small for its glow. So squares are written as squares, and whatever else is raised to a power starts at zero
const tame = s => { let o = '', i = 0; for (;;) { const j = s.indexOf('pow(', i); if (j < 0) return o + s.slice(i); if (/\w/.test(s[j - 1] || ' ')) { o += s.slice(i, j + 4); i = j + 4; continue; } let d = 1, c = -1, k = j + 4; for (; k < s.length && d; k++) { const q = s[k]; if (q === '(' || q === '[') d++; else if (q === ')' || q === ']') d--; else if (q === ',' && d === 1) c = k; } if (d || c < 0) { o += s.slice(i, j + 4); i = j + 4; continue; } const a = tame(s.slice(j + 4, c)), e = tame(s.slice(c + 1, k - 1)), n = /^\s*\d*\.?\d*\s*$/.test(e) ? parseFloat(e) : NaN; o += s.slice(i, j) + (n === 2 ? `fsSqr(${a})` : n % 2 === 0 && n > 0 ? `fsPow(abs(${a}),${e})` : n % 2 === 1 && n < 8 ? `pow(${a},${e})` : `fsPow(${a},${e})`); i = k; } };
const KEY = (fs, vs) => fs + '\n//\n' + (vs || '');
export class GL {
  constructor(canvas, opts = {}) {
    const g = this.g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', ...opts });
    if (!g) throw new Error('webgl');
    this.soon = new Map(); this.done = new Set(); this.floatRT = !!g.getExtension('EXT_color_buffer_float'); g.getExtension('EXT_color_buffer_half_float');
    g.bindVertexArray(g.createVertexArray()); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
  }
  // Asks for a program without waiting for it. On Windows a big one takes a second or more the first time, and whoever asks how it went is held up until it is done
  begin(fs, vs) { const g = this.g, p = g.createProgram(), sh = [[g.VERTEX_SHADER, vs ? HEAD + tame(vs) : VS], [g.FRAGMENT_SHADER, HEAD + tame(fs)]].map(([t, s]) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); return o; }); g.linkProgram(p); return { p, sh }; }
  // several at once, so that they are made side by side. list: [[fs, vs], …]
  early(list) { for (const [fs, vs] of list) { const k = KEY(fs, vs); if (!this.soon.has(k) && !this.done.has(k)) this.soon.set(k, this.begin(fs, vs)); } }
  // are they all there? Where the browser can't say, they count as there
  ready(list) { this.early(list); const g = this.g, K = this.K ??= g.getExtension('KHR_parallel_shader_compile') || false; return !K || g.isContextLost() || list.every(([fs, vs]) => { const e = this.soon.get(KEY(fs, vs)); return !e || g.getProgramParameter(e.p, K.COMPLETION_STATUS_KHR); }); }
  // and in the background, one after the other, while something else is showing. hush: somebody else needs the machine just now
  warm(list) { this.ready([]); if (!this.K) return; this.queue = [...(this.queue || []), ...list]; if (this.warming) return; this.warming = true; const next = () => { if (this.hush) return void setTimeout(next, 700); const q = this.queue.shift(); if (!q || this.g.isContextLost()) return void (this.warming = false); const wait = () => this.ready([q]) ? setTimeout(next, 40) : setTimeout(wait, 60); wait(); }; next(); }
  prog(fs, vs) {
    const g = this.g, k = KEY(fs, vs), { p, sh } = this.soon.get(k) || this.begin(fs, vs); this.soon.delete(k); this.done.add(k);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(sh.map(o => g.getShaderParameter(o, g.COMPILE_STATUS) ? '' : g.getShaderInfoLog(o)).join('') || g.getProgramInfoLog(p));
    const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = { l: g.getUniformLocation(p, a.name), t: a.type }; }
    return { p, u };
  }
  tex({ w, h, ifmt = 'RGBA8', data = null, filter = 'LINEAR', wrap = 'CLAMP_TO_EDGE' }) {
    const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
    const F = { RGBA8: [g.RGBA, g.UNSIGNED_BYTE], R8: [g.RED, g.UNSIGNED_BYTE], RGBA16F: [g.RGBA, g.FLOAT], RGBA32F: [g.RGBA, g.FLOAT] }[ifmt];
    g.texImage2D(g.TEXTURE_2D, 0, g[ifmt], w, h, 0, F[0], F[1], data);
    for (const k of ['MIN', 'MAG']) g.texParameteri(g.TEXTURE_2D, g[`TEXTURE_${k}_FILTER`], g[filter]);
    for (const k of ['S', 'T']) g.texParameteri(g.TEXTURE_2D, g[`TEXTURE_WRAP_${k}`], g[wrap]);
    return { t, w, h };
  }
  target(o) {
    const g = this.g, x = this.tex(o); x.f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, x.f);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, x.t, 0); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); return x;
  }
  image(x, src) { const g = this.g; g.bindTexture(g.TEXTURE_2D, x.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, src); }
  free(x) { if (!x) return; this.g.deleteTexture(x.t); if (x.f) this.g.deleteFramebuffer(x.f); }
  // everything a program needs, short of drawing: for whoever brings a shape of their own
  bind(pr, tgt, w, h, U) {
    const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, tgt ? tgt.f : null); g.viewport(0, 0, w, h); g.useProgram(pr.p);
    let unit = 0;
    for (const k in U) {
      const u = pr.u[k], v = U[k]; if (!u) continue;
      switch (u.t) {
        case g.SAMPLER_2D: g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, v.t); g.uniform1i(u.l, unit++); break;
        case g.FLOAT: v.length ? g.uniform1fv(u.l, v) : g.uniform1f(u.l, v); break; case g.INT: g.uniform1i(u.l, v); break;
        case g.FLOAT_VEC2: g.uniform2fv(u.l, v); break; case g.FLOAT_VEC3: g.uniform3fv(u.l, v); break; case g.FLOAT_VEC4: g.uniform4fv(u.l, v); break; case g.INT_VEC2: g.uniform2iv(u.l, v); break; case g.FLOAT_MAT2: g.uniformMatrix2fv(u.l, false, v); break; case g.FLOAT_MAT3: g.uniformMatrix3fv(u.l, false, v); break;
      }
    }
  }
  draw(pr, tgt, w, h, U) { this.bind(pr, tgt, w, h, U); this.g.drawArrays(this.g.TRIANGLES, 0, 3); }
}
