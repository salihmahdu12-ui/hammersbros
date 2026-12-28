/* The visitor's map: 8 blows of the hammer, each one throws white-hot blocks into place that cool into colour. */
window.MapForge = cv => {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) return null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  // ---------- the map, block by block ----------
  const V = new Map(), key = (x, y, z) => x + ',' + y + ',' + z;
  // the hammer's own colours: black iron, bone-white edges, and fire in the lamps
  const C = { sand: [.52, .512, .50], sand2: [.47, .463, .45], rock: [.17, .168, .165], rock2: [.12, .118, .116], mud: [.31, .306, .30], mud2: [.265, .261, .255], dark: [.03, .03, .03], wood: [.10, .098, .095], water: [.055, .057, .062], grass: [.30, .297, .29], leaf: [.70, .69, .675], leaf2: [.82, .81, .79], trunk: [.16, .157, .152], white: [.93, .92, .90], red: [.08, .078, .076], lamp: [1, .60, .24], camel: [.62, .61, .59], camel2: [.42, .412, .40], black: [.05, .05, .055], date: [.12, .118, .115] };
  const put = (st, x, y, z, c, glow = 0) => V.set(key(x, y, z), { x, y, z, c: C[c], st, glow });
  const box = (st, x0, y0, z0, x1, y1, z1, c) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) put(st, x, y, z, typeof c === 'function' ? c(x, y, z) : c); };
  const edge = a => 11.4 + 1.1 * Math.sin(a * 3 + 1) + .8 * Math.sin(a * 5 + 2.2), pond = (x, z) => Math.hypot(x - 6, (z - 5) * 1.15);
  for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) { const d = Math.hypot(x, z), R = edge(Math.atan2(z, x)); if (d > R) continue;
    const depth = Math.max(1, Math.round((1 - d / R) ** .8 * 9 + 1.3 + rnd() * 1.4)); for (let y = -depth; y < 0; y++) put(0, x, y, z, rnd() < .5 ? 'rock' : 'rock2');
    const w = pond(x, z); put(1, x, 0, z, w < 3.1 ? 'water' : w < 4.3 ? 'grass' : rnd() < .72 ? 'sand' : 'sand2'); }
  // fort
  const mud = () => rnd() < .7 ? 'mud' : 'mud2';
  for (let x = -9; x <= 0; x++) for (let z = -8; z <= 0; z++) if (x === -9 || x === 0 || z === -8 || z === 0) { box(2, x, 1, z, x, 4, z, mud); if ((x + z) % 2 === 0) put(2, x, 5, z, 'mud2'); }
  for (const [x, z] of [[-9, -8], [0, -8], [-9, 0], [0, 0]]) { box(2, x - 1, 1, z - 1, x + 1, 6, z + 1, mud); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a + b) % 2 === 0 && (a || b)) put(2, x + a, 7, z + b, 'mud2'); put(2, x, 4, z + 1, 'dark'); put(2, x + 1, 4, z, 'dark'); }
  box(2, -6, 1, 0, -3, 5, 0, mud); box(2, -5, 1, 0, -4, 3, 0, 'wood'); for (let x = -6; x <= -3; x++) put(2, x, 6, 0, 'mud2'); put(2, -6, 4, 1, 'lamp', 1); put(2, -3, 4, 1, 'lamp', 1);
  // houses
  const house = (x, z, w, d, h, dome) => { box(3, x, 1, z, x + w, h, z + d, (a, b, c) => mud()); for (let a = x; a <= x + w; a++) for (let c = z; c <= z + d; c++) if (a === x || a === x + w || c === z || c === z + d) { if ((a + c) % 2) put(3, a, h + 1, c, 'mud2'); }
    const m = x + (w >> 1); put(3, m, 1, z + d, 'wood'); put(3, m, 2, z + d, 'wood'); put(3, x + w, 2, z + 1, 'lamp', .8); put(3, x + w - 0, 2, z + d - 1, 'dark'); if (m + 2 <= x + w) put(3, m + 2, 2, z + d, 'lamp', .8);
    if (dome) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { put(3, x + (w >> 1) + a, h + 1, z + (d >> 1) + c, 'white'); if (!a && !c) put(3, x + (w >> 1), h + 2, z + (d >> 1), 'white'); } };
  house(-9, 4, 4, 3, 3, true); house(3, -3, 4, 3, 3, false); house(-3, 6, 3, 3, 2, false);
  // wind tower
  box(4, 3, 1, -9, 6, 10, -6, mud); for (let y = 7; y <= 9; y++) for (const i of [4, 5]) { put(4, i, y, -6, 'dark'); put(4, 6, y, i - 12, 'dark'); put(4, 3, y, i - 12, 'dark'); put(4, i, y, -9, 'dark'); }
  for (const y of [4, 6]) { put(4, 7, y, -8, 'wood'); put(4, 7, y, -7, 'wood'); put(4, 4, y, -5, 'wood'); put(4, 5, y, -5, 'wood'); } for (const [a, b] of [[3, -9], [6, -9], [3, -6], [6, -6]]) put(4, a, 11, b, 'mud2'); put(4, 4, 11, -8, 'white'); put(4, 5, 11, -7, 'white');
  // palms
  const palm = (x, z, h) => { for (let y = 1; y <= h; y++) put(5, x, y, z, 'trunk'); put(5, x, h + 1, z, 'leaf2'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { put(5, x + a, h + 1, z + b, 'leaf2'); put(5, x + 2 * a, h + 1, z + 2 * b, 'leaf'); put(5, x + 3 * a, h, z + 3 * b, 'leaf'); put(5, x + a, h, z + b, 'date'); } for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { put(5, x + a, h + 1, z + b, 'leaf'); put(5, x + 2 * a, h, z + 2 * b, 'leaf2'); } };
  palm(9, 2, 6); palm(10, 6, 5); palm(3, 8, 7); palm(7, 9, 5); palm(-11, 2, 5);
  // market
  const stall = (x, z, a) => { for (const [i, j] of [[0, 0], [3, 0], [0, 2], [3, 2]]) box(6, x + i, 1, z + j, x + i, 2, z + j, 'wood'); for (let i = 0; i <= 3; i++) for (let j = 0; j <= 2; j++) put(6, x + i, 3, z + j, (i + a) % 2 ? 'red' : 'white'); box(6, x, 1, z + 1, x + 2, 1, z + 1, 'wood'); put(6, x + 1, 2, z + 1, 'lamp', 1); };
  stall(-3, 2, 0); stall(8, -3, 1);
  // camel, flag and the lamps
  const cz = 2, cx = 4; for (const [i, j] of [[0, 0], [3, 0], [0, 1], [3, 1]]) box(7, cx + i, 1, cz + j - 1, cx + i, 2, cz + j - 1, 'camel2'); box(7, cx, 3, cz - 1, cx + 3, 3, cz, 'camel'); box(7, cx + 1, 4, cz - 1, cx + 2, 4, cz, 'camel'); put(7, cx + 1, 5, cz, 'red'); put(7, cx + 2, 5, cz - 1, 'red'); put(7, cx - 1, 4, cz, 'camel'); put(7, cx - 1, 5, cz, 'camel'); put(7, cx - 2, 5, cz, 'camel2');
  box(7, -9, 7, -8, -9, 13, -8, 'wood'); for (let i = 1; i <= 5; i++) for (let y = 11; y <= 13; y++) put(7, -9 + i, y, -8, (i === 2 || i === 3 || i === 4) && y === 12 ? 'white' : 'black'); box(7, -1, 1, 11, -1, 2, 11, 'wood'); put(7, -1, 3, 11, 'lamp', 1.2); box(7, -7, 1, 9, -7, 2, 9, 'wood'); put(7, -7, 3, 9, 'lamp', 1.2);
  const cubes = [...V.values()].filter(v => { for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = V.get(key(v.x + a, v.y + b, v.z + c)); if (!n || n.st > v.st) return true; } return false; });
  // how closed-in each block is, for soft shade in corners
  const inst = new Float32Array(cubes.length * 9); cubes.forEach((v, i) => { let o = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let b = 0; b <= 2; b++) if (V.has(key(v.x + a, v.y + b, v.z + c))) o++; const j = .93 + rnd() * .14; inst.set([v.x, v.y, v.z, v.c[0] * j, v.c[1] * j, v.c[2] * j, 99999, v.glow, 1 - Math.min(.55, o / 27 * .8)], i * 9); });

  // ---------- drawing ----------
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
  layout(location=0) in vec3 q; layout(location=1) in vec3 n; layout(location=2) in vec3 at; layout(location=3) in vec3 col; layout(location=4) in vec3 ex;
  uniform mat4 M; uniform float t; uniform vec3 eye; out vec3 N, C, W, Q; out float H, G, O;
  void main(){ float a=t-ex.x, k=clamp(a/.42,0.,1.), b=1.-pow(1.-k,3.); float s=a<=0.?0.:b*(1.+.35*sin(k*3.1416)); float seed=fract(sin(dot(at,vec3(12.9,78.2,37.7)))*4375.5);
    vec3 fall=vec3(0,(1.-b)*(9.+7.*seed),0); W=at+fall+q*s*.5; N=n; C=col; Q=q; G=ex.y; O=ex.z; H=1.12*exp(-max(a-.18,0.)*(1.0+.7*seed)); gl_Position=a<=0.?vec4(9,9,9,1):M*vec4(W,1); }`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
  precision highp float; in vec3 N, C, W, Q; in float H, G, O; out vec4 o; uniform float day, t, flash; uniform vec3 eye;
  vec3 bb(float h){ h=clamp(h,0.,1.5); vec3 c=mix(vec3(.75,.035,.004),vec3(1.,.20,.022),smoothstep(.12,.45,h)); c=mix(c,vec3(1.,.43,.10),smoothstep(.42,.8,h)); c=mix(c,vec3(1.,.80,.52),smoothstep(.78,1.2,h)); return c*(smoothstep(0.,.3,h)*.3+h*h*1.25); }
  void main(){ vec3 n=normalize(N), sun=normalize(vec3(-.55,.75,.62)); float d=max(dot(n,sun),0.), up=.5+.5*n.y;
    vec3 c=pow(C,vec3(2.2)); vec3 warm=vec3(2.15,2.10,2.02)*d, sky=vec3(.26)*up+vec3(.12,.10,.09)*(1.-up);
    vec3 moon=vec3(.20)*(d*.9+.25*up)+vec3(.010);
    vec3 l=mix(moon,warm+sky,day)*O; vec3 r=c*l*1.25; vec3 v=normalize(eye-W);
    r+=c*pow(1.-max(dot(n,v),0.),3.)*mix(.10,.35,day);
    vec3 e=abs(Q)*(1.-abs(n)); float w=fwidth(max(e.x,max(e.y,e.z)))*1.3+.02, ed=smoothstep(1.-w-.05,1.,max(e.x,max(e.y,e.z)));   // thin light edges, as drawn on the hammer
    r+=vec3(.93,.92,.9)*ed*mix(.012,.03,day)*(.35+.65*up)*O*(1.-G);
    r+=C*G*mix(2.8,1.0,day)*(.9+.1*sin(t*7.+W.x*3.)); 
    r+=c*vec3(1.,.45,.12)*exp(-max(W.y+9.,0.)*.22)*1.6*(1.-day*.5);
    r+=c*vec3(1.,.6,.3)*flash*max(-n.y*.8+.5,0.);
    float cold=1.-smoothstep(.02,.5,H); r=r*cold+bb(H);
    r=(r*(2.51*r+.03))/(r*(2.43*r+.59)+.14); o=vec4(pow(clamp(r,0.,1.),vec3(1./2.2)),1); }`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
  gl.useProgram(p); const U = {}; ['M', 't', 'eye', 'day', 'flash'].forEach(k => U[k] = gl.getUniformLocation(p, k));
  const g = []; for (let f = 0; f < 6; f++) { const a = f >> 1, s = f & 1 ? 1 : -1, c = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [i, j] of (s > 0 ? c : [...c].reverse())) { const v = [0, 0, 0], n = [0, 0, 0]; v[a] = s; v[(a + 1) % 3] = i; v[(a + 2) % 3] = j; n[a] = s; g.push(...v, ...n); } }
  gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.DYNAMIC_DRAW); [2, 3, 4].forEach((l, i) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, i * 12); gl.vertexAttribDivisor(l, 1); });
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  let time = 0, yaw = -.42, spin = 0, drag = null, stage = 0, day = 1, dayTo = 1, flash = 0, kick = 0, seen = false, raf = 0, last = 0;
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  function draw() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (w * h))), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const asp = W / H, D = Math.max(95, 64 / asp), pit = .44, y0 = .2 + 5.3 * Math.max(0, Math.min(1, (1 - asp) / .5)) + (calm ? 0 : Math.sin(time * .9) * .35) + kick * 1.4, f = 1 / Math.tan(.26), c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    const eye = [s * cp * D, sp * D + y0, c * cp * D];
    // look-at from an orbit: right = (c,0,-s), up = (-s*sp, cp, -c*sp), back = (s*cp, sp, c*cp)
    const v = new Float32Array([c, -s * sp, s * cp, 0, 0, cp, sp, 0, -s, -c * sp, c * cp, 0, 0, -cp * y0, -sp * y0 - D, 1]);
    const pr = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, -(200 + 5) / (200 - 5), -1, 0, 0, -2 * 200 * 5 / (200 - 5), 0]);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(U.M, false, mul(pr, v)); gl.uniform1f(U.t, time); gl.uniform3f(U.eye, ...eye); gl.uniform1f(U.day, day); gl.uniform1f(U.flash, flash);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, cubes.length);
  }
  function tick(ms) { raf = 0; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; time += dt; if (!drag) { yaw += (.13 + spin) * dt; spin *= Math.exp(-dt * 1.8); } day += (dayTo - day) * Math.min(1, dt * 1.6); flash *= Math.exp(-dt * 5); kick *= Math.exp(-dt * 7); draw(); wake(); }
  const wake = () => { if (!raf && seen && !document.hidden) { if (calm) { time += 60; day = dayTo; draw(); } else raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; last = 0; if (seen) wake(); }, { rootMargin: '10%' }).observe(cv); document.addEventListener('visibilitychange', () => { last = 0; wake(); });
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, yaw, performance.now()]; spin = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const a = drag[1] - (e.clientX - drag[0]) * .008, n = performance.now(); spin = spin * .6 + (a - yaw) / Math.max(.008, (n - drag[2]) / 1000) * .4; yaw = a; drag[2] = n; if (calm) draw(); });
  const up = () => { drag = null; spin = Math.max(-5, Math.min(5, spin)); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const send = () => { gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst); wake(); };
  return {
    total: 8, get stage() { return stage; }, count: cubes.length,
    strike() { if (stage > 7) return stage; cubes.forEach((v, i) => { if (v.st === stage) inst[i * 9 + 6] = time + .05 + Math.hypot(v.x, v.z) * .035 + Math.max(0, v.y) * .045; }); stage++; flash = 1.4; kick = 1; spin += .5; send(); return stage; },
    reset() { cubes.forEach((v, i) => inst[i * 9 + 6] = 99999); stage = 0; dayTo = 1; send(); },
    night(v) { dayTo = v ? 0 : 1; wake(); }, get isNight() { return dayTo === 0; },
    still(n, tt, y, nd) { if (raf) cancelAnimationFrame(raf); raf = 0; seen = false; cubes.forEach((v, i) => inst[i * 9 + 6] = v.st < n - 1 ? 0 : v.st === n - 1 ? 50 + Math.hypot(v.x, v.z) * .035 + Math.max(0, v.y) * .045 : 99999); stage = n; time = 50 + tt; yaw = y; day = dayTo = nd ? 0 : 1; flash = 0; send(); draw(); },
  };
};
