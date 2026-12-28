/* An endless field of the same map. One blow of the hammer and a shockwave takes all of them. */
window.Copies = cv => {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) return null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, S = 8.5, small = innerWidth < 820, NX = small ? 17 : 31, NZ = small ? 26 : 30;
  // one map: four platforms going up and a flag; every platform is four pieces so it can shatter
  const one = []; [[-2.7, .5, 1.5], [-.9, 1.1, .5], [.9, 1.7, -.5], [2.7, 2.3, -1.5]].forEach(([x, y, z]) => { for (const a of [-.42, .42]) for (const b of [-.42, .42]) one.push([x + a, y, z + b, .42, .26, .42, .50]); }); one.push([3.1, 3.5, -1.5, .06, .95, .06, .8], [2.55, 4.05, -1.5, .5, .32, .05, .95]);
  const inst = new Float32Array(NX * NZ * one.length * 7); let o = 0; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) for (const b of one) { inst.set([(i - (NX - 1) / 2) * S + b[0], b[1], (j - NZ + 5) * S + b[2], b[3], b[4], b[5], b[6]], o); o += 7; }
  const COUNT = o / 7, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); const u = {}; for (const n of ['M', 'eye', 't', 'time', 'drift', 'far']) u[n] = gl.getUniformLocation(p, n); return { p, u }; };
  const BB = `vec3 bb(float h){ h=clamp(h,0.,1.4); vec3 c=mix(vec3(.75,.035,.004),vec3(1.,.20,.022),smoothstep(.12,.45,h)); c=mix(c,vec3(1.,.43,.10),smoothstep(.42,.8,h)); c=mix(c,vec3(1.,.80,.52),smoothstep(.78,1.2,h)); return c*(smoothstep(0.,.3,h)*.3+h*h*1.4); }
  vec3 film(vec3 c){ c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }`;
  const P = prog(`#version 300 es
  layout(location=0) in vec3 q; layout(location=1) in vec3 n; layout(location=2) in vec3 at; layout(location=3) in vec4 sz; uniform mat4 M; uniform float t, drift, time; out vec3 N, W, Q; out float H, G;
  vec3 h3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453)*2.-1.; }
  vec3 turn(vec3 v, vec3 a, float r){ return v*cos(r)+cross(a,v)*sin(r)+a*dot(a,v)*(1.-cos(r)); }
  void main(){ vec3 c=at+vec3(0,0,drift); float d=length(c.xz), a=t-d/46.; vec3 v=q*sz.xyz, r=h3(at); N=n; H=0.; G=sz.w; Q=q;
    if(t>=0.){ float near=smoothstep(.22,0.,abs(a+.05)); c.y+=near*1.1; H=near*.5; }
    if(t>=0.&&a>0.){ vec2 dir=d>.1?c.xz/d:vec2(0,1); vec3 ax=normalize(r+vec3(.01,.02,.03)); float w=(3.+7.*abs(r.y))*a; v=turn(v,ax,w); N=turn(n,ax,w); float k=1.6+.5*r.x;
      float e=(1.-exp(-k*a))/k; c.xz+=dir*(17.+13.*r.x)*e+r.xz*vec2(7.,5.)*e; c.y+=(17.+11.*r.y)*e-15.*a*a; H=1.1*exp(-a*(1.5+.6*r.z)); v*=1.-smoothstep(1.3,2.4,a); }
    W=c+v; gl_Position=M*vec4(W,1); }`, `#version 300 es
  precision highp float; in vec3 N, W, Q; in float H, G; uniform vec3 eye; uniform float t, far; out vec4 o; ${BB}
  void main(){ vec3 n=normalize(N); float l=.10+.75*max(dot(n,normalize(vec3(-.45,.8,.5))),0.); vec3 c=vec3(G*G)*l;
    vec3 e=abs(Q)*(1.-abs(n)); c+=vec3(.5)*smoothstep(.93,1.,max(e.x,max(e.y,e.z)))*.06;
    float d=length(W.xz); if(t>=0.){ float r=t*46.; c+=G*vec3(1.,.42,.13)*exp(-abs(d-r)*.16)*exp(-t*.7)*1.6*(.3+max(-dot(n.xz,W.xz/max(d,.1)),0.)); }
    float f=exp(-pow(length(W-eye)/far,2.)); c=c*f+bb(H)*mix(1.,f,.6); o=vec4(film(c),1); }`);
  const G = prog(`#version 300 es
  uniform mat4 M; out vec3 W; void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; W=vec3(c.x*260.,0.,c.y*260.-100.); gl_Position=M*vec4(W,1); }`, `#version 300 es
  precision highp float; in vec3 W; uniform vec3 eye; uniform float t, time, far, drift; out vec4 o; ${BB}
  float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ float d=length(W.xz), f=exp(-pow(length(W-eye)/far,2.)), nn=n(W.xz*.35)+.5*n(W.xz*.9); vec3 c=vec3(.012)*(.5+nn);
    if(t>=0.){ float r=t*46., e=d-r; c+=vec3(1.,.42,.13)*exp(-abs(e)*.35)*exp(-t*.55)*(.5+nn)*.9+vec3(1.,.8,.55)*exp(-abs(e)*1.6)*exp(-t*.8)*1.2;
      float an=atan(W.z,W.x), cr=abs(fract(an*2.228+.22*sin(d*.55+an*3.)+.15*n(W.xz*.5))-.5), len=10.+13.*n(vec2(floor(an*2.228)*7.,3.)); float line=smoothstep(.05,0.,cr*min(d,9.)*.22)*smoothstep(len,len*.4,d)*smoothstep(0.,.2,t);   // glowing cracks where it landed
      c+=bb((1.15*exp(-t*.35)+.42)*line*(1.-d/len*.5)); c+=bb(.95*exp(-d*d*.11)*(exp(-t*.8)*.9+.16)); }
    o=vec4(film(c*f),1); }`);
  const g = []; for (let f = 0; f < 6; f++) { const a = f >> 1, s = f & 1 ? 1 : -1, c = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [i, j] of (s > 0 ? c : [...c].reverse())) { const v = [0, 0, 0], n = [0, 0, 0]; v[a] = s; v[(a + 1) % 3] = i; v[(a + 2) % 3] = j; n[a] = s; g.push(...v, ...n); } }
  const flat = gl.createVertexArray(), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); [0, 1].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW); [[2, 3, 0], [3, 4, 12]].forEach(([l, n, of]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, of); gl.vertexAttribDivisor(l, 1); });
  gl.enable(gl.DEPTH_TEST);
  let time = 0, t = -1, dir = 1, drift = 0, speed = 1, shake = 0, seen = false, raf = 0, last = 0, ptr = 0, ptrTo = 0;
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  function draw() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2.2e6 / (w * h))), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const asp = W / H, D = asp < 1 ? 34 : 25, yaw = ptr * .16 + Math.sin(time * .12) * .05, pit = asp < 1 ? .52 : .40, s = Math.sin(yaw), c = Math.cos(yaw), sp = Math.sin(pit), cp = Math.cos(pit), T = [Math.sin(time * 61) * shake * .5, (asp < 1 ? 2 : 3.2) + Math.sin(time * 83) * shake * .6, -3];
    const eye = [T[0] + s * cp * D, T[1] + sp * D, T[2] + c * cp * D], R = [c, 0, -s], U = [-s * sp, cp, -c * sp], B = [s * cp, sp, c * cp], dot = a => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
    const v = new Float32Array([R[0], U[0], B[0], 0, R[1], U[1], B[1], 0, R[2], U[2], B[2], 0, dot(R), dot(U), dot(B), 1]), f = 1 / Math.tan(asp < 1 ? .44 : .38), pr = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, -(500 + 1) / (500 - 1), -1, 0, 0, -2 * 500 / (500 - 1), 0]), M = mul(pr, v);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const [q, a] of [[G, flat], [P, va]]) { gl.useProgram(q.p); gl.bindVertexArray(a); gl.uniformMatrix4fv(q.u.M, false, M); gl.uniform3f(q.u.eye, ...eye); gl.uniform1f(q.u.t, t); gl.uniform1f(q.u.time, time); gl.uniform1f(q.u.drift, drift); gl.uniform1f(q.u.far, asp < 1 ? 105 : 115); if (q === G) { gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); } else if (t < 7) gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, COUNT); }
  }
  function step(dt) { time += dt; ptr += (ptrTo - ptr) * Math.min(1, dt * 3); speed += ((t < 0 ? 1 : 0) - speed) * Math.min(1, dt * 5); drift = (drift + speed * 2.4 * dt) % S; shake *= Math.exp(-dt * 4.5); if (t >= 0) { t += dt * dir; if (dir < 0 && t <= 0) { t = -1; dir = 1; } } }
  function tick(ms) { raf = 0; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; step(dt); draw(); wake(); }
  const wake = () => { if (!raf && seen && !document.hidden) { if (calm) draw(); else raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; last = 0; if (seen) wake(); }).observe(cv); document.addEventListener('visibilitychange', () => { last = 0; wake(); });
  addEventListener('pointermove', e => { ptrTo = e.clientX / innerWidth * 2 - 1; }, { passive: true });
  return { get broken() { return t >= 0 && dir > 0; }, get busy() { return t >= 0 && dir < 0; }, hit() { t = calm ? 6 : 0; dir = 1; shake = 1; wake(); }, back() { if (calm) { t = -1; draw(); return; } t = Math.min(t, 2.6); dir = -1.9; wake(); }, count: NX * NZ,
    still(a, dr = 2) { if (raf) cancelAnimationFrame(raf); raf = 0; seen = false; t = a; drift = dr; time = 3; shake = 0; draw(); } };
};
