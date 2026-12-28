/* The animated logo: a WebGL scene in the logo's own coordinates (x 0-617, y 0-691, y down).
   Everything is a pure function of the clock, so any moment can be redrawn exactly. */
window.Forge = (() => {
  const cv = document.getElementById('forge');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const HDR = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- shaders ----------
  const HEAT = `
  vec3 bb(float h){ h=clamp(h,0.,1.4);   // iron as it cools: cream, amber, orange, dull red, black
    vec3 c=mix(vec3(.75,.035,.004),vec3(1.,.20,.022),smoothstep(.12,.45,h)); c=mix(c,vec3(1.,.43,.10),smoothstep(.42,.8,h)); c=mix(c,vec3(1.,.80,.52),smoothstep(.78,1.2,h));
    return c*(smoothstep(0.,.3,h)*.32+h*h*1.9); }`;
  const QUAD = `#version 300 es
  void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; gl_Position=vec4(q*2.-1.,0,1); }`;

  const SCENE = `#version 300 es
  precision highp float; out vec4 o;
  uniform vec2 R, anc, ptr; uniform vec3 cam; uniform float time, flash, spot, trace, ptrI;
  uniform float ang, omg, hamI, heat, front, slam, tdy, txt, ghost, jit, lapY, lapI, scr, scrHeat;
  uniform sampler2D tH, tA, tT, tL, tS, tC; uniform vec4 rH, rA, rT, rL;
  uniform vec4 pA[2], pB[2], dA[2], dB[2]; uniform float castI, rimI, haze, blaze, hs; uniform vec2 csz, trail[20], trI, hotH; uniform vec4 cR[6]; uniform vec2 cP[6];   // 0 = Saleh, 1 = Mousa. A = near shoulder, near arm, far arm.  B = far shoulder, hammer, body lean.  dA dB = how far they move during one exposure
  const vec2 HIT=vec2(301.,261.), PIV=vec2(720.,176.);
  ${HEAT}
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
  vec3 tx(sampler2D t, vec4 r, vec2 p, float lod){ vec2 u=(p-r.xy)/(r.zw-r.xy); vec2 b=step(vec2(0),u)*step(u,vec2(1)); return texture(t,u,lod).rgb*b.x*b.y; }
  vec3 nrm(sampler2D t, vec4 r, vec2 p, float k){ float e=.7;
    return normalize(vec3(tx(t,r,p-vec2(e,0),0.).b-tx(t,r,p+vec2(e,0),0.).b, tx(t,r,p-vec2(0,e),0.).b-tx(t,r,p+vec2(0,e),0.).b, k)); }
  vec3 bulb(vec3 n, vec2 p, vec2 l, float z, vec3 c, float reach, float gloss){
    vec3 d=vec3(l-p,z); float q=length(d.xy)/reach; d=normalize(d); vec3 h=normalize(d+vec3(0,0,1));
    return c*(max(dot(n,d),0.)*.012+pow(max(dot(n,h),0.),gloss)*(1.-smoothstep(.55,.985,n.z))*.55)/(1.+q*q); }
  vec3 metal(vec3 n, vec2 p, float line, float grainy, float lineI){
    vec3 bone=vec3(.93,.92,.9);
    vec3 c=vec3(.0055)*(.7+.6*grainy);
    vec3 hot=mix(vec3(1.,.42,.12),vec3(1.,.8,.55),clamp(flash*.35,0.,1.))*flash;
    float gr=.55+.9*grainy;
    c+=bulb(n,p,HIT+vec2(-6,-10),46.,hot*3.4,80.,7.)*gr;
    c+=bulb(n,p,HIT+vec2(40,-150),90.,hot*.5,220.,5.)*gr;
    c+=bulb(n,p,ptr,80.,bone*ptrI*1.5,170.,12.)*gr;
    c+=bulb(n,p,vec2(334.,205.),40.,(mix(bone,bb(.8)*.5,scrHeat))*scr*(1.+scrHeat*2.),90.,8.)*lapI;
    float near=exp(-length(p-HIT)/130.);
    c+=line*(bone*lineI*(.8+.2*grainy)+hot*near*.7);
    return c; }
  vec2 rot(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(v.x*c-v.y*s, v.x*s+v.y*c); }
  // one piece of a brother; d = distance from its shoulder in picture pixels
  vec4 piece(int i, vec2 d){ vec2 q=cP[i]+d; vec4 r=cR[i]; vec2 b=step(r.xy,q)*step(q,r.xy+r.zw); return texture(tC,q/csz,-.4)*b.x*b.y; }
  vec3 lit(vec4 t, float sd, vec2 p){ vec3 l=pow(max(t.rgb,vec3(0)),vec3(1.613)), bone=vec3(.93,.92,.9);
    float inn=sd>0.?l.r:l.g, outr=sd>0.?l.g:l.r; float e=exp(-length((p-HIT)*vec2(.8,1.))/330.);
    vec3 hot=mix(vec3(1.,.36,.10),vec3(1.,.74,.45),clamp(flash*.4,0.,1.))*flash;
    float ps=smoothstep(-260.,260.,(ptr.x-p.x)); 
    return inn*hot*1.45*e+l.b*hot*.2*e+bone*(outr*sqrt(outr)*rimI*1.5+pow(l.r*(1.-ps)+l.g*ps,1.3)*ptrI*.26+l.b*(rimI*.07+ptrI*.035)); }
  const float U=.849, F=.87, L=119.;
  vec4 arm(int i, vec2 lp, vec2 S, float ph, vec2 m){ vec2 d=(lp-S)/U; d.x/=F; d=rot(d,-ph); d.x*=F; return piece(i,d*m); }
  // one brother, facing the anvil. n: 0 Saleh (left, mirrored), 1 Mousa. Both hands hold the hammer.
  // behind: far arm, lifted hammer, body.  in front: lowered hammer, near arm.  Everything is smeared along its own movement.
  vec4 layer(vec2 p, vec2 lp, int n, float sd, bool back){ if(length(lp-mix(pA[n].xy,pB[n].xy,.5))>400.) return vec4(0); vec2 m=vec2(sd,1.); int o=n*3; vec4 mv=abs(dA[n])+abs(dB[n])*vec4(.01,.01,1.,1.); int N=max(mv.z,max(mv.w,abs(dB[n].z)))>.012?14:1; float j=hash(gl_FragCoord.xy+fract(time)*91.); vec4 acc=vec4(0);
    for(int i=0;i<14;i++){ if(i>=N)break; float u=N>1?(float(i)+j)/14.-.5:0.; vec4 A=pA[n]+dA[n]*u, B=pB[n]+dB[n]*u, s=vec4(0);
      if(back){ vec4 a=arm(o+2,lp,B.xy,A.w,m); s=vec4(lit(a,sd,p)*.8,1.)*a.a; }
      if((B.z>.03)==back){ vec2 hd=A.xy+L*vec2(-sin(A.z)*F,cos(A.z)), q=vec2(575.,158.)+rot((lp-hd)/hs,-B.z); vec3 h=tx(tH,rH,q,0.);
        if(h.r>.003){ vec3 e=nrm(tH,rH,q,.8); vec3 k=vec3(.007)+h.g*(vec3(.93,.92,.9)*(.12+rimI*.9+ptrI*.6)+vec3(1.,.55,.25)*flash*.6*exp(-length(p-HIT)/200.));
          k+=vec3(.93,.92,.9)*(.008+.013*noise(q*vec2(.5,3.)))*(rimI+ptrI)+(vec3(.93,.92,.9)*(rimI*.55+.05)+vec3(1.,.42,.14)*flash*.5*exp(-length(p-HIT)/190.))*pow(1.-e.z,1.3);
          float hd2=exp(-pow(max(q.x-300.,0.)/46.,2.)); k+=bb(hd2*(.62*(sd>0.?hotH.y:hotH.x)*exp(-max(261.-q.y,0.)/46.)+.5*(sd>0.?trI.y:trI.x)*(.6+.4*noise(q*.12+time*3.))))*step(.03,hotH.x+hotH.y+trI.x+trI.y);
          s=mix(s,vec4(k,1.),h.r); } }
      if(!back){ vec4 a=arm(o+1,lp,A.xy,A.z,m); s=mix(s,vec4(lit(a,sd,p),1.),a.a); }
      acc+=s; }
    return acc/float(N); }
  void bro(inout vec3 c, vec2 p, float sd, bool front){ vec2 lp=vec2(sd>0.?p.x:602.-p.x,p.y); if(lp.x<40.||lp.x>860.) return; int n=sd>0.?1:0;
    vec4 s=layer(p,lp,n,sd,!front); c=c*(1.-s.a*castI)+s.rgb*castI; if(front) return;
    // the body leans from the feet
    vec4 A=pA[n], B=pB[n]; vec2 P=vec2((A.x+B.x)*.5,439.), v=rot(lp-P,B.w), S0=rot(A.xy-P,B.w); vec4 b=piece(n*3,(v-S0-vec2(0.,sin(time*1.7+sd)*.8))/U*vec2(sd,1.)); b.a*=smoothstep(446.,428.,p.y); c=mix(c,lit(b,sd,p),b.a*castI); }
  // fire that follows the head of the hammer
  vec3 ribbon(vec2 p, int o, float I){ if(I<.01) return vec3(0); float h=0.; vec2 w=vec2(noise(p*.045+vec2(0,time*7.)),noise(p*.045+vec2(9.,time*6.)))-.5; vec2 q=p+w*26.;
    for(int i=0;i<9;i++){ vec2 a=trail[o+i], b=trail[o+i+1], e=b-a; float k=clamp(dot(q-a,e)/max(dot(e,e),1.),0.,1.), age=(float(i)+k)/9.; float d=length(q-a-e*k); h=max(h,(1.-age)*smoothstep(1.,.0,d/(56.*(1.-.6*age)*hs*1.3))); }
    h*=.55+.9*fbm(p*vec2(.05,.035)+vec2(0.,time*5.)); return bb(h*1.25*I)*smoothstep(.02,.22,h)*1.25; }
  void main(){
    vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
    vec2 p=cam.xy+(f-R*anc)/cam.z;
    // smoke behind, lit by the strike
    float sm=fbm(p*.0075+vec2(time*.05,time*.09)), sm2=fbm(p*.018-vec2(time*.04,-time*.12)+sm*2.);
    float d=length((p-HIT)*vec2(1.,1.15));
    vec3 c=vec3(.0022)*(.5+sm);
    c+=vec3(1.,.36,.09)*flash*(exp(-d/105.)*.62+exp(-d/300.)*.10)*(.05+1.7*sm*sm2*sm2*1.6);
    c+=vec3(.9,.9,1.)*ptrI*.010*exp(-length(p-ptr)/190.)*(.5+4.*sm*sm2);
    c+=mix(vec3(.5,.52,.6)*.05,vec3(1.,.36,.09)*.55,scrHeat)*scr*lapI*exp(-length(p-vec2(334.,200.))/170.)*(.2+1.6*sm*sm2);

    c+=vec3(.75,.8,.95)*haze*(.25+2.2*sm*sm2)*exp(-length((p-vec2(301.,250.))*vec2(.55,1.))/210.);
    if(castI>.002){ bro(c,p,-1.,false); bro(c,p,1.,false); }

    // anvil
    vec3 a=tx(tA,rA,p,0.);
    if(a.r>.003){
      float g=noise(p*vec2(.9,7.));
      float tr=smoothstep(0.,26.,trace*330.+124.-p.x);
      vec3 m=metal(nrm(tA,rA,p,.75),p,a.g,g,tr*.86);
      float s=exp(-pow((p.x-HIT.x)/42.,2.))*exp(-max(p.y-259.,0.)/7.);
      m+=bb(spot*s*(.9+.25*g))*step(.02,spot);
      c=mix(c,m,a.r);
    }
    // laptop on the anvil face
    if(lapI>.002){
      vec2 q=p-vec2(0,lapY); vec3 l=tx(tL,rL,q,0.);
      vec3 m=metal(nrm(tL,rL,q,.8),q,l.g,noise(q*3.),.7);
      vec2 u=(q-vec2(297.,169.))/vec2(74.,62.); u.x=(u.x-.5)*(1.+.05*(1.-u.y))+.5;
      vec2 ed=smoothstep(vec2(0),vec2(.02),u)*smoothstep(vec2(0),vec2(.02),1.-u); float in1=ed.x*ed.y;
      float s=texture(tS,clamp(u,0.,1.)).r;
      vec3 sc=mix(vec3(.82,.85,.9)*(.05+s*.95), bb(.22+s*(.75+.12*noise(u*9.+time))), scrHeat);
      m=mix(m,sc*scr,in1);
      c=mix(c,m,l.r*lapI);
    }
    // hammer, smeared along its swing
    if(hamI>.002){
      float cov=0.; vec3 hc=vec3(0); int N=abs(omg)>.4?16:1; float jt=hash(gl_FragCoord.xy+fract(time)*57.);
      for(int i=0;i<16;i++){ if(i>=N)break;
        float an=ang+(N>1?omg*.021*((float(i)+jt)/16.-.5):0.);
        vec2 q=PIV+rot(p-PIV,-an); vec3 h=tx(tH,rH,q,0.);
        if(h.r>.003){ vec3 n=nrm(tH,rH,q,.75); n.xy=rot(n.xy,an);
          vec3 m=metal(n,p,h.g,noise(q*vec2(6.,.9)),.86*smoothstep(.3,1.,trace));
          float s=exp(-pow((q.x-HIT.x)/22.,2.))*exp(-max(261.-q.y,0.)/6.); m+=bb(spot*s*.8)*step(.02,spot);
          hc+=m*h.r; cov+=h.r; } }
      cov/=float(N); hc/=float(N); c=c*(1.-cov*hamI)+hc*hamI;
    }
    if(castI>.002){ c+=ribbon(p,0,trI.x)*castI; c+=ribbon(p,10,trI.y)*castI; bro(c,p,-1.,true); bro(c,p,1.,true); }
    // flames that jump up where it lands
    if(blaze>.01){ vec2 q=(p-HIT-vec2(0.,6.))/vec2(1.,1.); float up=-q.y, w=78.+up*.22, n=fbm(vec2(q.x*.030,q.y*.022+time*3.4)), n2=fbm(vec2(q.x*.07+n*2.,q.y*.045+time*5.2));
      float tall=300.*blaze*(.5+1.1*n), body=smoothstep(w,w*.12,abs(q.x+(n-.5)*70.*clamp(up/90.,0.,1.)))*smoothstep(-8.,10.,up)*(1.-smoothstep(tall*.35,tall,up)); float h=body*(.35+1.25*n2)*min(1.,blaze*1.6); c+=bb(h*1.2)*smoothstep(.08,.42,h)*1.5; }
    // lettering
    if(txt>.002){
      vec2 tc=vec2(297.,560.), q=tc+(p-tc-vec2(0.,tdy))/slam;
      vec2 j1=vec2(hash(vec2(jit,1.)),hash(vec2(jit,2.)))-.5, j2=vec2(hash(vec2(jit,3.)),hash(vec2(jit,4.)))-.5;
      vec2 g1=vec2(297.,512.)+(q-vec2(281.,498.)-j1*7.)/1.17, g2=vec2(294.,616.)+(q-vec2(281.,613.)-j2*7.)/1.17;
      float gh=tx(tT,rT,g1,2.6).r*step(g1.y,566.)+tx(tT,rT,g2,2.6).r*step(566.,g2.y);
      c+=vec3(.9,.9,.92)*gh*ghost*(.12+.08*hash(vec2(jit,9.)))*txt*(1.+heat*1.2)*mix(vec3(1.),vec3(1.,.45,.16),clamp(heat*1.6,0.,1.));
      vec3 t=tx(tT,rT,q,0.);
      float gn=fbm(q*.05), dst=length((q-vec2(297.,470.))*vec2(.72,1.))/190.+(gn-.45)*.7;
      float on=smoothstep(dst,dst+.10,front), rim=on*(1.-smoothstep(dst+.05,dst+.5,front));
      float h=heat*(1.12-.5*gn+.25*t.b)+rim*.85*min(1.,heat*3.+.2);
      vec3 n=nrm(tT,rT,q,1.1);
      vec3 cold=vec3(.90,.89,.87)*(.62+.38*noise(q*vec2(.7,5.)))*(.72+.28*n.z)+bulb(n,q,ptr,60.,vec3(1.)*ptrI*1.2,120.,12.);
      cold+=vec3(1.,.5,.2)*flash*.25*exp(-d/260.);
      float k=clamp(h*1.75,0.,1.);
      vec3 ink=cold*(1.-smoothstep(.0,.30,h))+bb(h)*1.15;
      c=mix(c,ink,t.r*on*txt);
      c+=bb(h*.7)*t.g*on*.22*k*txt;
    }
    if(!(c.r+c.g+c.b<1e4)) c=vec3(0); o=vec4(clamp(c,0.,40.),1.);
  }`;

  const SPARKV = `#version 300 es
  precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 b;
  uniform vec2 R, anc, org; uniform vec3 cam; uniform float age, pw, step1, mode, amt; out vec3 col; out vec2 uv;
  ${HEAT}
  vec2 fly(float t){
    float s=a.x*2.-1., th=-1.5708+sign(s)*pow(abs(s),.6)*1.62; float k=1.3+2.2*a.z;
    vec2 v=vec2(cos(th),sin(th))*(60.+1250.*pow(a.y,2.4))*pw; float e=(1.-exp(-k*t))/k;
    return vec2((a.w-.5)*34.,0.)+v*e+vec2(0.,560.*(t-e)/k); }
  void main(){
    vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); uv=c*2.-1.; vec2 p0,p1; float w,h;
    if(mode<.5){
      float life=.3+2.3*b.x*b.x*min(pw,1.3), t=min(age,life); float z=1./max(.12,1.-(b.y-.35)*.95*t);
      p1=org+fly(t)*z; p0=org+fly(max(0.,t-step1))*z; w=(.42+1.1*b.z*b.z)*z; h=(1.-t/life); h=h*(1.25+.5*b.w)*step(age,life)*step(.0001,age);
    } else {
      float sp=.05+.09*a.y, t=fract(a.x+age*sp); 
      p1=org+vec2((a.z-.5)*520.+sin(age*(.4+a.w)+a.x*40.)*26.*t,120.-t*(330.+180.*b.y)); p0=p1+vec2(sin(age+b.x*9.)*1.2,2.4); w=.5+.9*b.z; h=sin(t*3.1416)*(.45+.45*b.w)*(.7+.3*sin(age*9.*b.w+a.y*50.))*amt;
    }
    vec2 dir=p1-p0; float L=length(dir); dir=L>1e-4?dir/L:vec2(1,0); w=max(w,.9/cam.z);
    vec2 q=mix(p0-dir*w,p1+dir*w,c.x)+vec2(-dir.y,dir.x)*uv.y*w;
    vec2 s=(q-cam.xy)*cam.z/R+anc; gl_Position=h<=.02?vec4(9,9,9,1):vec4(s.x*2.-1.,1.-s.y*2.,0,1); col=bb(h)*(mode<.5?1.3*smoothstep(-.02,.4,age):1.2); }`;
  const SPARKF = `#version 300 es
  precision highp float; in vec3 col; in vec2 uv; out vec4 o;
  void main(){ float e=1.-uv.y*uv.y; o=vec4(col*e*smoothstep(-1.,.4,uv.x),1); }`;

  const BLUR = `#version 300 es
  precision highp float; uniform sampler2D t; uniform vec2 d, R; uniform float cut; out vec4 o;
  void main(){ vec2 u=gl_FragCoord.xy/R; vec3 s=vec3(0);
    if(cut>0.){ for(int i=0;i<4;i++){ vec2 k=vec2(i&1,i>>1)-.5; vec3 c=texture(t,u+k*d).rgb; float m=max(c.r,max(c.g,c.b)); s+=min(c*smoothstep(cut*.5,cut*2.,m),vec3(3.))*.25; } }
    else { float w[5]=float[](.227,.1946,.1216,.054,.0162); s=texture(t,u).rgb*w[0]; for(int i=1;i<5;i++) s+=(texture(t,u+d*float(i)).rgb+texture(t,u-d*float(i)).rgb)*w[i]; }
    o=vec4(s,1); }`;
  const LAST = `#version 300 es
  precision highp float; uniform sampler2D t, b1, b2; uniform vec2 R, hit; uniform float time, ring, ringI, ab, rays, white, px; out vec4 o;
  float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*37.); }
  void main(){
    vec2 u=gl_FragCoord.xy/R, asp=vec2(R.x/R.y,1.), q=(u-hit)*asp; float d=length(q); vec2 n=q/max(d,1e-4)/asp;
    float w=exp(-pow((d-ring)/.045,2.))*ringI; u-=n*w*.045;
    vec2 ca=(u-.5)*ab; vec3 c=vec3(texture(t,u+ca).r,texture(t,u).g,texture(t,u-ca).b);
    c+=texture(b1,u).rgb*.38+texture(b2,u).rgb*.34; c*=1.+w*.5;
    if(rays>.01){ vec3 s=vec3(0); vec2 k=(hit-u)/18.; float j=h(gl_FragCoord.xy+time*60.); float a=1.; vec2 v=u+k*j*.9; for(int i=0;i<16;i++){ s+=texture(b1,v).rgb*a; a*=.9; v+=k*.92; } c+=min(s,vec3(12.))*rays*.022; }
    c+=white*vec3(1.,.80,.58);
    c*=1.-.55*smoothstep(.45,1.15,length((u-.5)*vec2(1.05,1.)*1.35));
    c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
    float g=h(floor(gl_FragCoord.xy/px)+floor(time*24.)*vec2(17.,31.))-.5; float l=dot(c,vec3(.33));
    c+=g*mix(.085,.05,smoothstep(0.,.6,l));
    o=vec4(c,1); }`;

  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x));
      gl.attachShader(p, x);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = [gl.getUniformLocation(p, a.name), a.type]; }
    return { p, u };
  };
  const set = (P, o) => { for (const k in o) { const e = P.u[k]; if (!e) continue; const v = o[k];
    if (e[1] === gl.SAMPLER_2D) gl.uniform1i(e[0], v); else if (e[1] === gl.FLOAT) gl.uniform1f(e[0], v);
    else gl[{ [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' }[e[1]]](e[0], v); } };
  let pScene, pSpark, pBlur, pLast;
  try { pScene = prog(QUAD, SCENE); pSpark = prog(SPARKV, SPARKF); pBlur = prog(QUAD, BLUR); pLast = prog(QUAD, LAST); }
  catch (e) { console.error(e); return null; }

  // ---------- textures and buffers ----------
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); return t; };
  const maps = {};
  const load = Promise.all(Object.entries(window.TEX).map(async ([k, v]) => {
    const im = new Image(); im.src = v.d; await im.decode();
    const t = tex(); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); maps[k] = t;
  }).concat((async () => {
    const im = await createImageBitmap(await (await fetch('cast/bros.webp')).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); maps.cast = t;
  })().catch(() => { maps.cast = null; })));
  const PARTS = ['salih-body', 'salih-near', 'salih-far', 'mousa-body', 'mousa-near', 'mousa-far'].map(n => CAST.parts[n]);

  // the little block island that gets built on the laptop's screen
  const sc = document.createElement('canvas'); sc.width = 296; sc.height = 248; const sx = sc.getContext('2d'); const tS = tex(); let built = -1;
  const H = ['1111111', '1222111', '1242112', '1222123', '1111134', '2111123', '1211111'], cubes = [];
  H.forEach((r, y) => [...r].forEach((h, x) => { for (let z = 0; z < +h; z++) cubes.push({ x, y, z }); }));
  cubes.sort((a, b) => a.z - b.z || a.x + a.y - b.x - b.y);
  function screen(n) {
    n = Math.max(3, Math.min(cubes.length, Math.round(n))); if (n === built) return; built = n;
    sx.fillStyle = '#0d0d0d'; sx.fillRect(0, 0, 296, 248);
    sx.fillStyle = '#3a3a3a'; for (let i = 0; i < 9; i++) sx.fillRect(12, 16 + i * 11, 18 + (i * 37 % 41), 4);
    const w = 17, h = 9.5, v = 19, poly = (c, ...p) => { sx.fillStyle = c; sx.beginPath(); p.forEach(q => sx.lineTo(...q)); sx.fill(); };
    cubes.slice(0, n).sort((a, b) => a.x + a.y - b.x - b.y || a.z - b.z).forEach(({ x, y, z }) => {
      const X = 158 + (x - y) * w, Y = 92 + (x + y) * h - z * v, g = z * 14;
      poly(`rgb(${205 + g},${205 + g},${205 + g})`, [X, Y - h], [X + w, Y], [X, Y + h], [X - w, Y]);
      poly(`rgb(${78 + g},${78 + g},${78 + g})`, [X - w, Y], [X, Y + h], [X, Y + h + v], [X - w, Y + v]);
      poly(`rgb(${128 + g},${128 + g},${128 + g})`, [X + w, Y], [X, Y + h], [X, Y + h + v], [X + w, Y + v]);
    });
    gl.bindTexture(gl.TEXTURE_2D, tS); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sc);
  }

  const N = 2600, rnd = new Float32Array(N * 8); { let s = 7; for (let i = 0; i < rnd.length; i++) { s = (s * 16807) % 2147483647; rnd[i] = s / 2147483647; } }
  const vq = gl.createVertexArray(), vs = gl.createVertexArray();
  gl.bindVertexArray(vs); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, rnd, gl.STATIC_DRAW);
  for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); }

  let W = 0, Hh = 0, dpr = 1, q = 1, T = {};
  const target = (w, h) => { const t = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, HDR ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, HDR ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    dpr = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2.3e6 / (w * h))) * q;
    const a = Math.max(2, Math.round(w * dpr)), b = Math.max(2, Math.round(h * dpr)); if (a === W && b === Hh) return;
    W = cv.width = a; Hh = cv.height = b;
    for (const k in T) { gl.deleteTexture(T[k].t); gl.deleteFramebuffer(T[k].f); }
    const s = n => [Math.max(2, W / n | 0), Math.max(2, Hh / n | 0)];
    T = { m: target(W, Hh), a: target(...s(4)), b: target(...s(4)), c: target(...s(14)), d: target(...s(14)) };
  }

  // ---------- the film ----------
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  const HITS = [[1.7, .55], [2.75, .8], [4.55, 1.35]], END = 7;
  // time, angle, ease (i = accelerate into the hit, o = settle)
  /* The heavy swing. Both hands stay on the handle, so the hammer's angle comes from where the two hands are:
     pose = [near arm, far arm, lean of the body (+ = over the anvil), crouch, distance from the anvil]. Angles: 0 = arm down, PI = straight up. */
  const LEN = 119, R2 = Math.PI / 180, HB = 1;   // HB = seconds from the click to the hit
  const body = (lean, dip, off) => { const x = 552 - off, px = x - 70 + 12.5, c = Math.cos(lean), s = Math.sin(lean), turn = (u, v) => [px + u * c + v * s, 439 - u * s + v * c]; return [turn(x - px, 172 + dip - 439), turn(x - 115 - px, 172 + dip - 439)]; };
  const hand = (S, a) => [S[0] - LEN * .87 * Math.sin(a), S[1] + LEN * Math.cos(a)];
  const D0 = Math.atan2(20, -230);
  const limbs = q => { const [N, V] = body(q[2], q[3], q[4]), a = hand(N, q[0]), b = hand(V, q[1]); let g = Math.atan2(b[1] - a[1], b[0] - a[0]) - D0; while (g > 2.9) g -= 6.28319; while (g < -2.2) g += 6.28319; return { A: [N[0], N[1], q[0], q[1]], B: [V[0], V[1], g, q[2]], a, g }; };
  // the head exactly on the anvil
  const onAnvil = (z, lean, dip) => { const hx = 301 + 274 * z, hy = 261 - 103 * z, [N] = body(lean, dip, 0), a = Math.acos(cl((hy - N[1]) / LEN, -1, 1)), off = N[0] - (hx + LEN * .87 * Math.sin(a)), V = body(lean, dip, off)[1]; let lo = 30 * R2, hi = 150 * R2; const f = q => { const b = hand(V, q); return (b[0] - hx) * Math.sin(D0) - (b[1] - hy) * Math.cos(D0); }, sg = Math.sign(f(lo)); for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)) === sg) lo = m; else hi = m; } return [a, lo, lean, dip, off]; };
  // the head on the floor, both hands on top of the handle
  const onFloor = (z, lean, dip, off) => { const [N, V] = body(lean, dip, off), a = Math.acos(cl((440 - 318 * z - N[1]) / LEN, -1, .995)), x = hand(N, a)[0]; return [a, Math.asin(cl((V[0] - x) / (LEN * .87), -1, 1)), lean, dip, off]; };
  const shapes = (z, far) => { const hit = onAnvil(z, 11 * R2, 13), o = hit[4], rest = onAnvil(z, 2 * R2, 0); return {
    hit, rest, press: onAnvil(z, 14 * R2, 17), floor: onFloor(z, 2 * R2, 0, far), grab: onFloor(z, 13 * R2, 15, far),
    top: [121 * R2, 200 * R2, -10 * R2, -5, o - 10], back: [117 * R2, 207 * R2, -15 * R2, -8, o - 16], heave: [92 * R2, 118 * R2, -3 * R2, 9, o - 4],
    bounce: [hit[0] + 7 * R2, hit[1] + 19 * R2, 6 * R2, 7, o], yield: [104 * R2, 150 * R2, -8 * R2, 0, rest[4] - 14] }; };
  // time, shape, (hit = falls faster and faster until it lands)
  const FILM = [
    [[0, 'grab'], [.45, 'grab'], [.95, 'heave'], [1.34, 'top'], [1.5, 'back'], [1.7, 'hit', 1], [1.77, 'press'], [1.95, 'bounce'], [2.15, 'hit'], [2.62, 'yield'], [3.15, 'yield'], [3.6, 'heave'], [4.05, 'top'], [4.33, 'back'], [4.55, 'hit', 1], [4.8, 'press'], [5.2, 'bounce'], [6.6, 'floor']],
    [[0, 'floor'], [1.35, 'floor'], [1.7, 'grab'], [2.05, 'heave'], [2.4, 'top'], [2.55, 'back'], [2.75, 'hit', 1], [2.82, 'press'], [3.0, 'bounce'], [3.2, 'hit'], [3.62, 'heave'], [4.05, 'top'], [4.33, 'back'], [4.55, 'hit', 1], [4.8, 'press'], [5.25, 'bounce'], [5.8, 'hit'], [6.6, 'rest']]];
  const MINE = [[[0, 'floor'], [.2, 'grab'], [.5, 'heave'], [.74, 'top'], [.84, 'back'], [HB, 'hit', 1], [HB + .07, 'press'], [HB + .25, 'bounce'], [HB + .48, 'hit'], [HB + .95, 'heave'], [HB + 1.6, 'floor']], [[0, 'rest'], [.18, 'press'], [.48, 'heave'], [.74, 'top'], [.84, 'back'], [HB, 'hit', 1], [HB + .07, 'press'], [HB + .25, 'bounce'], [HB + .48, 'hit'], [HB + 1.05, 'rest']]];
  const ASIDE = [[[0, 'floor'], [9, 'floor']], [[0, 'rest'], [.12, 'press'], [.55, 'yield'], [HB + .5, 'yield'], [HB + 1.3, 'rest']]], WAIT = [HB + 1.6, HB + 1.05];
  // one smooth curve through all the shapes: no stops between them, and no overshoot
  const along = (K, P, t) => { const n = K.length; if (t <= K[0][0]) return P[K[0][1]]; if (t >= K[n - 1][0]) return P[K[n - 1][1]]; let i = 1; while (t >= K[i][0]) i++;
    const a = K[i - 1], b = K[i], h = b[0] - a[0], u = (t - a[0]) / h, A = P[a[1]], B = P[b[1]], y = i > 1 ? K[i - 2] : null, w = i < n - 1 ? K[i + 1] : null;
    return A.map((v, c) => { if (b[2]) return v + (B[c] - v) * (c < 2 ? u * u * u * .72 + u * u * .28 : u * u * (2.2 - 1.2 * u)); const d = (B[c] - v) / h, s0 = y && !a[2] ? (v - P[y[1]][c]) / (a[0] - y[0]) : 0, s1 = w && !w[2] ? (P[w[1]][c] - B[c]) / (w[0] - b[0]) : 0, m0 = s0 * d > 0 ? 2 * s0 * d / (s0 + d) : 0, m1 = s1 * d > 0 ? 2 * s1 * d / (s1 + d) : 0, u2 = u * u, u3 = u2 * u; return v * (2 * u3 - 3 * u2 + 1) + m0 * h * (u3 - 2 * u2 + u) + B[c] * (3 * u2 - 2 * u3) + m1 * h * (u3 - u2); }); };
  const BLOW = [[0, 0], [.3, .8, 'o'], [.36, .82, 'o'], [.55, 0, 'i'], [.7, .09, 'o'], [.95, 0, 's']];
  const swing = (K, t) => { if (t <= 0) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { let k = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); const e = K[i][2]; k = e === 'i' ? k * k * k : e === 'o' ? 1 - (1 - k) ** 2 : k * k * (3 - 2 * k); return mix(K[i - 1][1], K[i][1], k); } return K[K.length - 1][1]; };
  const slow = a => a <= 0 ? 0 : a < .5 ? a * .16 : a < 1 ? .08 + (a - .5) * .16 + .84 * (a - .5) ** 2 : .37 + (a - 1);   // the last hit hangs in the air
  const wob = (t, s) => Math.sin(t * 71 + s) * .6 + Math.sin(t * 113 + s * 3) * .4;

  let clock = 0, t0 = -99, blows = [], ptr = [420, 90], ptrTo = [420, 90], scrollS = 0, raf = 0, last = 0, ready = false, done = true, onEnd = () => {}, onHit = () => {}, onSwing = () => {}, fired = 0, swung = 0, early = false;

  function draw() {
    size(); if (!W || !ready) return;
    const t = clock - t0, s = scrollS, hits = [];
    HITS.forEach(([h, p], i) => { if (t > h) hits.push([i === 2 ? slow(t - h) : t - h, p, t - h, i === 2, i]); });
    blows.forEach(b => { const a = clock - b - HB; if (a > 0) hits.push([a, .95, a, false, b.who ? 0 : 1]); });
    const act = blows.length ? blows[blows.length - 1] : -99, lift = act > -90 ? ss(.15, .7, clock - act) * (1 - ss(HB - .1, HB + .5, clock - act)) : 0;
    const angAt = c => swing(BLOW, c - act);
    const wide0 = cv.clientWidth > 820, ta = clock - act, f0 = t - HITS[2][0], gr = ss(.3, 2.3, f0), z = mix(.72, wide0 ? .72 : .62, gr), P = shapes(z, mix(onAnvil(z, 11 * R2, 13)[4], wide0 ? -72 : -26, gr));
    const poseAt = (n, dt) => { if (act > -90 && ta >= 0) return limbs(along((act.who === (n ? 0 : 1) ? MINE : ASIDE)[n], P, ta + dt)); const q = along(FILM[n], P, t + dt), hold = Math.max(0, 1 - Math.abs(t + dt - 4.2) / .32); if (hold > 0) q.map((v, c) => { if (c < 2) q[c] += Math.sin((t + dt) * (43 + c * 9) + n) * .011 * hold; }); return limbs(q); };
    const PO = [0, 1].map(n => { const a = poseAt(n, 0), b = poseAt(n, -.02), sub = (x, y) => x.map((v, i) => v - y[i]); const tr = [], w = v => n ? v : [602 - v[0], v[1]]; for (let i = 0; i < 10; i++) { const q = poseAt(n, -i * .013), c = Math.cos(q.g), s = Math.sin(q.g), x = -272 * z, y = 24 * z; tr.push(w([q.a[0] + x * c - y * s, q.a[1] + x * s + y * c])); } const v = Math.hypot(tr[0][0] - tr[2][0], tr[0][1] - tr[2][1]) / .026; return { a, dA: sub(a.A, b.A), dB: sub(a.B, b.B), tr, v }; });
    let blazeI = 0, flash = 0, spot = 0, shake = 0, heat = 0;
    const hot = [0, 0];
    for (const [a, p, r, big, w] of hits) {
      hot.forEach((v, n) => { if (w === 2 || w === n) hot[n] = Math.max(v, p * 1.05 * Math.exp(-r * .7)); });
      flash += p * (Math.exp(-r * (big ? 1.9 : 5)) * 1.5 + Math.exp(-r * 1.1) * .16) * (.9 + .1 * wob(clock * .35, 2)); spot = Math.max(spot, p * 1.05 * Math.exp(-r * .55)); shake += p * Math.exp(-r * 7.5); blazeI = Math.max(blazeI, p * ss(0, .07, a) * Math.exp(-r * (big ? 1.15 : 2.3)) * .95);
      if (big) heat += 1.5 * Math.exp(-r * .5); else if (t > HITS[2][0]) heat += .75 * Math.exp(-r * 1.1) * ss(0, .12, r);
    }
    if (heat < .02) heat = 0;
    const f = t - HITS[2][0], h = cv.clientHeight, w = cv.clientWidth, wide = w > 820;
    // camera A: the logo. camera B: the anvil with the laptop, beside (or above) the text
    const zA = Math.min(h * .715 / 735, w * .93 / (w > 820 ? 500 : 740)), zB = wide ? Math.min(w * .44 / 330, h * .72 / 290) : Math.min(w * .92 / 330, h * .42 / 270);
    // the intro is three shots: Saleh, a whip to Mousa, then both; the last hit pulls back to the logo
    const out = f < .1 ? 0 : 1 - Math.pow(1 - cl((f - .1) / 2.4), 4), zC = Math.min(h / 560, w / 570), zD = Math.min(h / 640, w / 800);
    const m1 = ss(2.0, 2.42, t), m2 = ss(3.05, 4.1, t);
    const X = mix(mix(w < h ? 128 : 178, w < h ? 474 : 424, m1), 301, m2), Y = mix(168, 138, m2) + 40 * ss(4.4, 4.6, t), Z = mix(zC * mix(.96, 1.06, cl(t / 3)), zD * mix(1, 1.14, ss(3.6, 4.55, t)), m2);
    const k = ss(.12, .95, s), w2 = ss(1.1, 1.95, s);
    const A = [mix(X, 301, out), mix(Y, wide ? 344 : 350, out), mix(Z, zA, out), .5, mix(.5, wide ? .42 : .42, out)], B = [322, 262, zB * (1 + w2 * .14), wide ? .29 : .5, wide ? .5 : .3];
    const C = A.map((v, i) => mix(v, B[i], k)), amp = calm ? 0 : shake * 9;
    const cam = [C[0] + wob(clock, 1) * amp, C[1] - 24 * lift * (1 - k) + wob(clock, 5) * amp, C[2] * dpr * (1 + shake * .025) * (1 - .10 * lift * (1 - k))], anc = [C[3], C[4]];
    const ang = angAt(clock) + k * 1.5, omg = (angAt(clock + .004) - angAt(clock - .004)) / .008;
    const lap = ss(.45, 1, s), sy = 1 - anc[1], hit = [anc[0] + (301 - cam[0]) * cam[2] / W, sy - (261 - cam[1]) * cam[2] / Hh];
    screen(mix(4, cubes.length, ss(.7, 1.9, s)));

    gl.bindVertexArray(vq); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.m.f); gl.viewport(0, 0, W, Hh); gl.useProgram(pScene.p);
    [['tH', maps.hammer], ['tA', maps.anvil], ['tT', maps.text], ['tL', maps.laptop], ['tS', tS], ['tC', maps.cast]].forEach(([n, x], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); set(pScene, { [n]: i }); });
    const pI = f < 0 ? 0 : ss(1.2, 3.2, f);
    set(pScene, { R: [W, Hh], anc, cam, ptr, time: clock, flash, spot: spot * (1 - k), trace: ss(.2, 1.3, t), ptrI: pI * .9, ang, omg, hamI: f < 0 || maps.cast ? 0 : 1 - ss(.55, .95, s), heat,
      front: f < 0 ? 0 : f * .95, tdy: wide ? 26 : 8, slam: f < 0 ? 1.12 : (wide ? 1.36 : 1.12) + .22 * Math.exp(-f * 5) * (f > 0 ? 1 : 0), txt: f < 0 ? 0 : 1 - ss(.1, .5, s), ghost: f < 0 ? 0 : ss(0, .5, f) * (1 + 1.5 * Math.exp(-f * 1.2)), jit: calm ? 3 : Math.floor(clock * 7),
      lapY: -(1 - lap) * 70, lapI: lap, scr: ss(.8, 1.05, s) * (.92 + .08 * wob(clock * .2, 3)), scrHeat: w2, rH: TEX.hammer.r, rA: TEX.anvil.r, rT: TEX.text.r, rL: TEX.laptop.r,
      pA: PO.flatMap(q => q.a.A), pB: PO.flatMap(q => q.a.B), dA: PO.flatMap(q => q.dA), dB: PO.flatMap(q => q.dB), hs: z, hotH: hot, trail: PO.flatMap(q => q.tr.flat()), trI: PO.map(q => ss(900, 2600, q.v) * (1 - k)), blaze: calm ? 0 : blazeI * (1 - k), castI: maps.cast ? (1 - ss(.08, .45, s)) : 0, rimI: f < 0 ? .30 * ss(.3, 1.4, t) : mix(.30, wide ? .62 : .5, ss(.5, 3, f)), haze: (f < 0 ? .020 * ss(.1, 1.2, t) : mix(.020, .013, ss(0, 3, f))) * (1 - k), 
      csz: CAST.size, cR: PARTS.flatMap(p => p.r), cP: PARTS.flatMap(p => p.p) });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindVertexArray(vs); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pSpark.p);
    for (const [a, p, r, big] of hits) if (a < 3.2) { set(pSpark, { R: [W, Hh], anc, cam, org: [301, 260], age: a, pw: p, step1: big && r < 1 ? .008 + .014 * cl(r - .5) * 2 : .02, mode: 0, amt: 1 }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(N, p * 1900 | 0)); }
    if (!calm) { set(pSpark, { R: [W, Hh], anc, cam, org: [330, 400], age: clock, pw: 1, step1: .02, mode: 1, amt: (f > 0 ? ss(.6, 2.5, f) : 0) * mix(.75, 1.15, w2) }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 70); }

    gl.bindVertexArray(vq); gl.disable(gl.BLEND); gl.useProgram(pBlur.p); gl.activeTexture(gl.TEXTURE0);
    const pass = (from, to, d, cut) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from.t); set(pBlur, { t: 0, d, R: [to.w, to.h], cut }); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass(T.m, T.a, [2 / W, 2 / Hh], .55); pass(T.a, T.b, [1.2 / T.a.w, 0], 0); pass(T.b, T.a, [0, 1.2 / T.a.h], 0);
    pass(T.a, T.c, [2 / T.a.w, 2 / T.a.h], .0001); pass(T.c, T.d, [1.3 / T.c.w, 0], 0); pass(T.d, T.c, [0, 1.3 / T.c.h], 0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Hh); gl.useProgram(pLast.p);
    [T.m, T.a, T.c].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); });
    const L = hits.length ? hits[hits.length - 1] : [9, 0, 9], big = f > 0 && f < 1.5;
    set(pLast, { t: 0, b1: 1, b2: 2, R: [W, Hh], hit, time: clock, ring: big ? .02 + slow(f) * 2.6 : L[2] * 1.5, ringI: calm ? 0 : big ? Math.exp(-f * 1.7) * 1.3 : L[1] * .5 * Math.exp(-L[2] * 5), ab: calm ? 0 : .0012 + shake * .009, rays: Math.min(1.6, flash), white: calm ? 0 : big ? .9 * Math.exp(-f * 16) : L[1] * .035 * Math.exp(-L[2] * 26), px: Math.max(1, dpr) });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function events() {
    const t = clock - t0;
    while (swung < 3 && t >= HITS[swung][0] - .22) { if (t < HITS[swung][0]) onSwing(swung === 2); swung++; }
    if (early && t > 6.6) { early = false; api.strike(); }
    while (fired < 3 && t >= HITS[fired][0]) { if (t - HITS[fired][0] < .3) onHit(HITS[fired][1], fired === 2); fired++; }
    blows.forEach(b => { if (!b.air && clock >= +b + HB - .22) { b.air = true; onSwing(false); } if (!b.rung && clock >= +b + HB) { b.rung = true; onHit(.95, false, b.who); } });
    if (blows.length > 3) blows.shift();
    const lb = blows[blows.length - 1]; if (lb && lb.more && clock - lb >= WAIT[lb.who ? 0 : 1]) { lb.more = false; api.strike(); }
    if (!done && t >= END - 1.1) { done = true; onEnd(); }
  }
  let slowN = 0, frames = 0;
  function loop(ms) {
    raf = 0; const dt = Math.min(.05, (ms - last) / 1000 || .016); if (last) { frames++; if (ms - last > 27) slowN++; if (frames > 40) { if (slowN > 26 && q > .5) q *= .8; frames = slowN = 0; } }
    last = ms; clock += dt; if (ms - moved > 3500) ptrTo = [320 + 230 * Math.cos(clock * .55), 270 + 190 * Math.sin(clock * .8)]; ptr = ptr.map((v, i) => v + (ptrTo[i] - v) * Math.min(1, dt * 5)); events(); draw(); wake();
  }
  const seen = () => !document.hidden && scrollY < cv.parentElement.offsetHeight;
  function wake() { if (!raf && ready && !held && seen()) { if (calm && done && !blows.some(b => clock - b < 3)) { clock = Math.max(clock, t0 + 60); draw(); return; } raf = requestAnimationFrame(loop); } else if (!raf) last = 0; }
  let held = false, moved = -9999;
  addEventListener('scroll', () => { scrollS = scrollY / innerHeight; wake(); if (calm) draw(); }, { passive: true });
  addEventListener('resize', () => { wake(); if (calm) draw(); }); document.addEventListener('visibilitychange', () => { last = 0; wake(); });
  addEventListener('pointermove', e => { moved = performance.now(); const h = cv.clientHeight, w = cv.clientWidth, z = Math.min(h * .715 / 735, w * .93 / (w > 820 ? 500 : 740)); ptrTo = [330 + (e.clientX - w * .5) / z, 326 + (e.clientY - h * .425) / z]; }, { passive: true });
  scrollS = scrollY / innerHeight;

  let turn = 0;
  const api = {
    ready: load.then(() => { ready = true; }), calm,
    play() { t0 = clock; blows = []; fired = swung = 0; early = false; done = false; last = 0; wake(); },
    skip() { t0 = clock - 40; fired = swung = 3; if (!done) { done = true; onEnd(); } wake(); },
    strike() { if (!done) return; if (clock - t0 < 6.6) { early = true; return; } const l = blows[blows.length - 1]; if (l && clock - l < WAIT[l.who ? 0 : 1]) { l.more = true; return; } const b = new Number(clock); b.who = turn++ % 2; blows.push(b); wake(); },
    on(end, hit, swing) { onEnd = end; onHit = hit; onSwing = swing || onSwing; }, get playing() { return !done; },
    at(T, s = 0, blow, who = 0) { held = true; if (raf) cancelAnimationFrame(raf); raf = 0; t0 = 0; clock = T; scrollS = s; done = true; fired = swung = 3; blows = []; if (blow != null) { const b = new Number(T - blow); b.who = who; blows.push(b); } draw(); }   // redraw one exact moment
  };
  return api;
})();
