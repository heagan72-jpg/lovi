// The camera: films a scene from filmScenes.js, then develops it the way real film is, with bloom, lens softness, colour and grain.
import { COMMON, MAIN, FILMS, EFFORT } from './filmScenes.js';

const VERTEX = '#version 300 es\nin vec2 p; out vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const DEVELOP = `#version 300 es
precision highp float; in vec2 uv; out vec4 outC;
uniform sampler2D now, was; uniform vec2 res; uniform float fade, dark, t, grain, contrast, sat, warm; uniform vec3 shade, glow;
vec3 lin(vec3 c){ return c * c * 8.; }
vec3 at(vec2 q, float l){ vec3 a = lin(textureLod(now, q, l).rgb); return fade < 1. ? mix(lin(textureLod(was, q, l).rgb), a, fade) : a; }
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 tone(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec2 v = uv - .5; float r2 = dot(v, v); vec2 ab = v * r2 * .006; vec3 c = vec3(at(uv + ab, 0.).r, at(uv, 0.).g, at(uv - ab, 0.).b);
  // Bright light spreads in the glass of the lens. Smoothed over a few steps, so no blocks show
  vec3 b = vec3(0.); float a = h(gl_FragCoord.xy + t) * 6.28; for (int l = 2; l < 7; l++) { vec2 d = vec2(cos(a), sin(a)) * exp2(float(l)) * .55 / res; float w = 1.15 - float(l) * .12; b += (at(uv + d, float(l)) + at(uv - d, float(l)) + at(uv + d.yx * vec2(1., -1.), float(l)) + at(uv - d.yx * vec2(1., -1.), float(l))) * .25 * w; a += 2.4; }
  c = c * .9 + b * vec3(.052, .044, .04); c *= dark * (1. - r2 * .62);
  c = tone(c * 1.12); c = pow(c, vec3(1. / 2.2)); float L = dot(c, vec3(.3, .59, .11)); c = mix(vec3(L), c, sat); c = mix(c, c * c * (3. - 2. * c), contrast);
  c += (shade - dot(shade, vec3(.333))) * .08 * pow(1. - L, 3.) + (glow - dot(glow, vec3(.333))) * .1 * L * (1. - L * .5); c *= vec3(1. + warm, 1., 1. - warm);
  c += (h(floor(gl_FragCoord.xy / max(1., res.y / 900.)) + fract(t * 7.13) * 91.) - .5) * grain * (1. - .6 * L); outC = vec4(c, 1.);
}`;

/** Sets up filming on a canvas. Null when the device cannot do it. */
export function createCamera(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const later = gl.getExtension('KHR_parallel_shader_compile');
  const reels = {}; // the scenes made ready so far
  const make = (source) => {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
    const at = {};
    return { program, u: (name) => (at[name] === undefined ? (at[name] = gl.getUniformLocation(program, name)) : at[name]), state: 'waiting' };
  };
  const check = (reel) => {
    if (reel.state !== 'waiting' || (later && !gl.getProgramParameter(reel.program, later.COMPLETION_STATUS_KHR))) return reel.state;
    reel.state = gl.getProgramParameter(reel.program, gl.LINK_STATUS) ? 'ready' : 'failed';
    if (reel.state === 'failed') { reel.why = gl.getAttachedShaders(reel.program).map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(reel.program); console.warn('[Video] A scene could not be filmed:', reel.why); }
    return reel.state;
  };
  const load = (name) => check(reels[name] ||= make(COMMON + FILMS[name] + MAIN));
  const develop = make(DEVELOP);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = (wrap) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  // Random dots that clouds and haze are made of. The second channel is the first, moved, so two depths are read at once
  const dots = texture(gl.REPEAT); { const n = 256; const one = new Uint8Array(n * n); let s = 7; for (let i = 0; i < one.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; one[i] = s >>> 23; } const px = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; px[i] = one[y * n + x]; px[i + 1] = one[((y + 256 - 17) % n) * n + (x + 256 - 37) % n]; } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const sheets = [0, 1].map(() => { const tex = texture(gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const frame = gl.createFramebuffer(); return { tex, frame, w: 0, h: 0 }; });
  const size = (sheet, w, h) => {
    if (sheet.w === w && sheet.h === h) return;
    sheet.w = w; sheet.h = h; gl.bindTexture(gl.TEXTURE_2D, sheet.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, w, h, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet.tex, 0);
  };
  const real = (c) => c.map(v => (v / 255) ** 2.2); // screen colours to amounts of light
  const shoot = (sheet, shot, { t, beat = 0 }, w, h) => {
    const { program, u } = reels[shot.film]; size(sheet, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.frame); gl.viewport(0, 0, w, h); gl.useProgram(program); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dots); gl.uniform1i(u('nz'), 0);
    gl.uniform2f(u('res'), w, h); gl.uniform4f(u('S'), ...shot.dice);
    for (const [k, v] of Object.entries({ T: t + shot.at, age: Math.max(0, t - shot.from), hour: shot.hour, beat, lift: shot.lift ? 1 : 0, side: shot.side })) gl.uniform1f(u(k), v);
    const { a, b, light } = shot.palette; const bright = light.map(v => v / Math.max(...light) * 255);
    for (const [k, c] of [['tint', bright], ['ca', a], ['cb', b]]) gl.uniform3f(u(k), ...real(c));
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, sheet.tex); gl.generateMipmap(gl.TEXTURE_2D);
  };
  let shown = null; // the last shot that was ready, so a scene still being prepared never leaves a gap
  return {
    load, reels,
    lost: () => gl.isContextLost(),
    /** Films one frame. `quality` is the share of the canvas size the scene is worked out at. Returns false when nothing is ready yet. */
    film(shots, i, frame, look, quality = 1) {
      if (gl.isContextLost()) return false;
      let shot = shots[i]; const ok = load(shot.film) === 'ready'; if (shots[i + 1]) load(shots[i + 1].film);
      if (!ok) shot = shown; if (!shot || check(develop) !== 'ready') return false; shown = shot;
      const share = quality >= 0.9 ? quality : quality * Math.min(1, Math.sqrt(2 / (EFFORT[shot.film] || 2)));
      const w = Math.max(2, Math.round(canvas.width * share)); const h = Math.max(2, Math.round(canvas.height * share));
      const before = ok && !frame.still ? shots[i - 1] : null; const age = frame.t - shot.from; const p = before && load(before.film) === 'ready' ? Math.min(1, Math.max(0, age / look.fade)) : 1; const dip = look.cut === 'dip';
      const first = !(dip && p < 0.5); // through black only one of the two is seen at a time
      if (first) shoot(sheets[0], shot, frame, w, h);
      if (p < 1 && (!dip || !first)) shoot(sheets[1], before, frame, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); const { program, u } = develop; gl.useProgram(program);
      [0, 1].forEach(k => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, (sheets[k].w ? sheets[k] : sheets[1 - k]).tex); }); gl.uniform1i(u('now'), 0); gl.uniform1i(u('was'), 1);
      const s = p * p * (3 - 2 * p); const open = Math.min(1, frame.t / 1.6 + 0.15); const shut = frame.length ? Math.min(1, Math.max(0, (frame.length - frame.t) / 3)) : 1;
      gl.uniform2f(u('res'), canvas.width, canvas.height);
      for (const [k, v] of Object.entries({ fade: dip ? (first ? 1 : 0) : s, dark: (dip ? Math.abs(1 - 2 * s) : 1) * (frame.still ? 1 : open * shut), t: frame.still ? 0 : frame.t % 60, grain: look.grain, contrast: look.contrast, sat: look.sat, warm: look.warm })) gl.uniform1f(u(k), v);
      gl.uniform3f(u('shade'), ...shot.palette.mid.map(v => v / 255)); gl.uniform3f(u('glow'), ...shot.palette.a.map(v => v / 255));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    }
  };
}
