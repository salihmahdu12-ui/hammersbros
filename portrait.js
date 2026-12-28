/* A brother in close-up: 36 photographs of his Roblox avatar, relit live. Drag to turn him, click for a flash. */
window.Portrait = (cv, who, home) => {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true }); if (!gl) return null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, N = 36, imgs = [];
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
  void main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1); }`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
  precision highp float; out vec4 o; uniform sampler2D a, b; uniform vec2 R; uniform vec4 box; uniform float mixv, time, flash, px, inn; uniform vec2 ptr;
  float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*37.); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,k=.5; for(int i=0;i<4;i++){ s+=k*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; k*=.5; } return s; }
  vec4 look(sampler2D t, vec2 u){ vec4 c=texture(t,u); vec2 e=step(vec2(0),u)*step(u,vec2(1)); return vec4(c.rgb*c.a,c.a)*e.x*e.y; }
  void main(){ vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y), u=(f-box.xy)/box.zw, s=f/R;
    vec4 t=mix(look(a,u),look(b,u),mixv); vec3 l=pow(max(t.rgb/max(t.a,.004),vec3(0)),vec3(1.613));
    float flick=.86+.14*sin(time*9.)*sin(time*5.3+1.);
    vec3 bone=vec3(.95,.94,.92), fire=vec3(1.,.42,.13); float up=smoothstep(.25,1.05,u.y);
    float L=.16+1.15*smoothstep(.75,.0,ptr.x), Q=.16+1.15*smoothstep(.25,1.,ptr.x);
    vec3 c=(pow(l.r,1.25)*L+pow(l.g,1.25)*Q)*bone*.62*inn+l.b*bone*.045*inn+(l.r+l.g)*fire*up*.34*flick*inn;
    c+=(l.r+l.g+l.b*.6)*mix(vec3(1.,.5,.18),vec3(1.,.9,.75),flash)*flash*1.1;
    float al=t.a*smoothstep(1.,.93,u.y);
    float sm=fbm(s*vec2(R.x/R.y,1.)*3.+vec2(time*.04,time*.1)), sm2=fbm(s*7.-vec2(0.,-time*.13)+sm*2.);
    float g=exp(-length((s-vec2(.5,.98))*vec2(1.25,1.5)*R/max(R.x,R.y))*3.4), g2=exp(-length((s-vec2(.5,.42))*vec2(1.2,1.2))*3.);
    vec3 bg=fire*g*(.05+1.3*sm*sm2)*.55*flick*inn+bone*g2*(.4+2.*sm*sm2)*.035*inn+fire*flash*(g+g2)*(.1+1.8*sm*sm2)*.7;
    vec2 e=smoothstep(vec2(0),vec2(.12,.10),s)*smoothstep(vec2(0),vec2(.12,.01),1.-s); bg*=e.x*e.y;
    c=mix(bg,c,al); float A=max(al,clamp(max(bg.r,max(bg.g,bg.b))*3.,0.,1.));
    c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
    c+=(h(floor(gl_FragCoord.xy/px)+floor(time*24.)*vec2(17.,31.))-.5)*.06*A;
    o=vec4(clamp(c,0.,1.)*mix(1.,A,step(al,.01)),A); }`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
  gl.useProgram(p); const U = n => gl.getUniformLocation(p, n), u = {}; ['R', 'box', 'mixv', 'time', 'flash', 'px', 'inn', 'ptr'].forEach(n => u[n] = U(n)); gl.uniform1i(U('a'), 0); gl.uniform1i(U('b'), 1);
  const T = [0, 1].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); return { i, f: -1 }; });
  const B = CAST.turn[who], bw = B[2] - B[0], bh = B[3] - B[1];
  let ang = home + (calm ? 0 : 150), vel = 0, drag = null, seen = false, raf = 0, last = 0, time = 0, flash = 0, inn = calm ? 1 : 0, asked = false, ptr = [.2, .4], idle = 9, moved = 0;
  const nearest = f => { for (let d = 0; d < N; d++) for (const s of [1, -1]) { const k = ((f + d * s) % N + N) % N; if (imgs[k]) return k; } return -1; };
  const load = () => { if (asked) return; asked = true; const start = Math.round(home / 10), order = [...Array(N).keys()].map(i => (start + (i % 2 ? -1 : 1) * Math.ceil(i / 2) + 2 * N) % N);
    const next = async () => { const k = order.shift(); if (k == null) return; try { imgs[k] = await createImageBitmap(await (await fetch(`cast/${who}-${String(k).padStart(2, '0')}.webp`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) {} wake(); return next(); }; next(); next(); next(); };
  const put = (t, f) => { const k = nearest(f); if (k < 0 || t.f === k) return k >= 0; gl.activeTexture(gl.TEXTURE0 + t.i); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgs[k]); t.f = k; return true; };
  function draw() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / (w * h))), W = Math.round(w * d), H = Math.round(h * d);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const x = ((ang / 10) % N + N) % N, f = Math.floor(x); let m = x - f; m = m * m * (3 - 2 * m); m = m * m * (3 - 2 * m);
    if (!put(T[0], f) || !put(T[1], (f + 1) % N)) return;
    const k = Math.min(H * (W < H ? .84 : .95) / bh, W * (W < H ? 1.6 : 1.28) / bw), bxw = bw * k, bxh = bh * k;
    gl.viewport(0, 0, W, H); gl.uniform2f(u.R, W, H); gl.uniform4f(u.box, (W - bxw) / 2, H - bxh, bxw, bxh); gl.uniform1f(u.mixv, m); gl.uniform1f(u.time, time); gl.uniform1f(u.flash, flash); gl.uniform1f(u.px, Math.max(1, d)); gl.uniform1f(u.inn, inn); gl.uniform2f(u.ptr, ...ptr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(ms) {
    raf = 0; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; time += dt; idle += dt;
    if (imgs[Math.round(home / 10) % N]) inn += (1 - inn) * Math.min(1, dt * 1.6);
    if (!drag) { ang += vel * dt; vel *= Math.exp(-dt * 2.6);
      if (Math.abs(vel) < 60) { const sway = home + Math.sin(time * .5) * 1.5, d = ((sway - ang + 180) % 360 + 360) % 360 - 180; ang += d * Math.min(1, dt * (idle > 2.5 ? 1.5 : .0)); } }
    flash *= Math.exp(-dt * 3.4); if (flash < .003) flash = 0; draw(); wake();
  }
  const wake = () => { if (!raf && seen && !document.hidden) { if (calm) draw(); else raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { load(); last = 0; wake(); } }, { rootMargin: '30%' }).observe(cv);
  document.addEventListener('visibilitychange', () => { last = 0; wake(); });
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, ang, performance.now()]; moved = 0; vel = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); ptr = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; if (!drag) return; const dx = e.clientX - drag[0], a = drag[1] - dx * .55, n = performance.now(); moved = Math.max(moved, Math.abs(dx)); vel = vel * .6 + (a - ang) / Math.max(.008, (n - drag[2]) / 1000) * .4; ang = a; drag[2] = n; idle = 0; if (calm) draw(); });
  const up = () => { if (!drag) return; drag = null; idle = 0; vel = Math.max(-900, Math.min(900, vel)); if (moved < 6) api.flash(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); vel += e.key === 'ArrowLeft' ? 220 : -220; idle = 0; if (calm) { ang += e.key === 'ArrowLeft' ? 20 : -20; draw(); } } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); api.flash(); } });
  const api = { onflash() {}, flash() { flash = 1; api.onflash(); wake(); }, async still(a, t = 3, f = 0) { load(); const k = Math.round(a / 10) % N; while (!imgs[k] || !imgs[(k + 1) % N]) await new Promise(r => setTimeout(r, 60)); seen = false; if (raf) cancelAnimationFrame(raf); raf = 0; ang = a; time = t; inn = 1; flash = f; draw(); } };
  return api;
};
