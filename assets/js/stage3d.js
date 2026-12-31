/* The Last Second: WebGL stage (Three.js).
   Draws whatever the shared state S describes. It never decides anything: see story.js.
   Contents: sky, particles simulated on the GPU, shards (clock and numerals), water, bloom and light shafts. */
(function (W) {
  'use strict';
  const T = window.THREE, S = W.state;

  const SKY = `
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
  vec3 sky(vec3 d, float dawn, vec3 sun, float disc){
    float h=abs(d.y);
    vec3 n=mix(vec3(.0011,.0022,.0060), vec3(.0050,.0105,.0235), exp(-h*4.));
    vec3 c=mix(vec3(.62,.125,.15), vec3(.27,.040,.19), smoothstep(0.,.13,h));
    c=mix(c, vec3(.085,.024,.165), smoothstep(.08,.27,h)); c=mix(c, vec3(.014,.007,.055), smoothstep(.22,.6,h));
    float s=max(dot(d,sun),0.);
    float cl=vn(vec2(d.x*3.,h*26.))*.6+vn(vec2(d.x*7.+3.,h*60.))*.4; cl=smoothstep(.5,.85,cl)*smoothstep(.02,.1,h)*smoothstep(.5,.16,h);
    c+=cl*mix(vec3(.09,.028,.08), vec3(.80,.22,.20), pow(s,9.))*.6;
    c+=vec3(1.,.34,.07)*pow(s,26.)*.34+vec3(1.,.56,.2)*pow(s,420.)*.5;
    c+=vec3(1.,.86,.62)*smoothstep(.99962,.99978,s)*disc*3.6;
    return mix(n,c,dawn);
  }`;
  const CAUSTIC = `
  float caus(vec2 p, float t){ p=mod(p,6.28318)-250.; vec2 i=p; float c=1.; for(int n=0;n<4;n++){ float k=t*(1.-3.5/float(n+1)); i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x)); c+=1./length(vec2(p.x/(sin(i.x+k)/.005),p.y/(cos(i.y+k)/.005))); } c=1.17-pow(c/4.,1.4); return min(pow(abs(c),8.),1.5); }`;
  // koi: a body that bends as it swims, fins, and a pattern of its own
  const FISH_VS = `
  attribute float aId,aFin; uniform vec4 uPos[KOI],uDir[KOI]; uniform float uFlip,uGround; varying vec3 vP,vN,vL; varying float vF,vI;
  void main(){ int id=int(aId+.5); vec4 b=uPos[id], v=uDir[id]; vec3 f=normalize(v.xyz), r=normalize(cross(f,vec3(0.,1.,.001))), up=cross(r,f);
    float k=.5-position.z, w=b.w-k*4.2, m=.13*(.12+k*k), bend=sin(w)*m, sl=cos(w)*m*4.2; vec3 p=position; p.x+=bend; p.y+=aFin*abs(position.x)*sin(b.w*.6)*.25;
    vec3 n=normalize(vec3(normal.x,normal.y,normal.z-normal.x*sl)); vec4 q=modelMatrix*vec4(b.xyz+(r*p.x+up*p.y+f*p.z)*v.w,1.); vN=r*n.x+up*n.y+f*n.z; if(uFlip>.5){ q.y=2.*uGround-q.y; }
    vP=q.xyz; vL=position; vF=aFin; vI=aId; gl_Position=projectionMatrix*viewMatrix*q; }`;
  const FISH_FS = SKY + CAUSTIC + `
  uniform float uUnder,uFlip,uGround,uDawn,uTime; uniform vec3 uCam,uSunDir; varying vec3 vP,vN,vL; varying float vF,vI;
  void main(){ float dep=uGround-vP.y; if(uUnder>.5?dep<0.:(uFlip>.5?dep<0.:dep>0.)) discard;
    float n=vn(vec2(vL.z*7.+vI*7.3,(vL.y+abs(vL.x))*8.+vI*3.1))*.7+vn(vec2(vL.z*17.+vI,vL.y*20.))*.3, m=smoothstep(.46,.54,n), kind=mod(vI,4.);
    vec3 white=vec3(.95,.86,.78), c=kind<.5?mix(white,vec3(1.,.24,.02),m):kind<1.5?mix(vec3(1.,.42,.04),vec3(1.,.26,.02),m):kind<2.5?mix(white,vec3(.85,.05,.02),m):mix(vec3(.05,.05,.09),vec3(1.,.30,.03),m);
    vec2 sc=vec2(vL.z*42.,vL.y*42.); sc.x+=.5*mod(floor(sc.y),2.); c*=.86+.14*smoothstep(.55,.2,length(fract(sc)-.5)); c=mix(c,white,smoothstep(-.02,-.1,vL.y)*.6*(1.-vF));
    c=mix(c,mix(c,vec3(1.,.72,.55),.45),vF); if(vF<.5) c*=1.-.97*smoothstep(.017,.012,length(vL.yz-vec2(.022,.40)));
    vec3 N=normalize(vN), V=normalize(uCam-vP); if(vF>.5&&dot(N,V)<0.) N=-N; float up=.5+.5*N.y;
    vec3 l=mix(vec3(.05,.08,.14),vec3(.62,.50,.54),uDawn)*(.35+.9*up)+vec3(1.,.55,.28)*uDawn*(.6*max(dot(N,uSunDir),0.)+vF*.25);
    c*=l; c+=vec3(1.,.8,.65)*uDawn*pow(max(dot(N,normalize(V+vec3(uSunDir.x,.7,uSunDir.z))),0.),60.)*.5;
    if(uUnder>.5){ c*=vec3(.74,.95,1.)*(.8+1.1*caus(vP.xz*2.2,uTime*.8)*up); c=mix(c,mix(vec3(.002,.005,.010),vec3(.014,.060,.085),uDawn),1.-exp(-dep*.7)); c*=1.35; }
    gl_FragColor=vec4(c,1.); }`;
  function koiGeometry(n) {
    const P = [], M = [], F = [], I = [], X = [], RI = 15, SG = 12;
    for (let id = 0; id < n; id++) {
      const o = P.length / 3, put = (p, m, f) => { P.push(...p); M.push(...m); F.push(f); I.push(id); return P.length / 3 - 1; };
      for (let j = 0; j <= RI; j++) { const k = j / RI, r = Math.pow(Math.sin(Math.PI * Math.pow(k, .6)), .75) * (1 - k * .12) + .2 * k, z = .5 - k * .8; for (let i = 0; i < SG; i++) { const a = i / SG * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(c / .082, s / .115); put([c * .082 * r, s * .115 * r, z], [c / .082 / l, s / .115 / l, k < .15 ? .6 : 0], 0); } }
      for (let j = 0; j < RI; j++) for (let i = 0; i < SG; i++) { const a = o + j * SG + i, b = o + j * SG + (i + 1) % SG; X.push(a, b, a + SG, b, b + SG, a + SG); }
      const fin = (pts, m) => { const k = pts.map((p) => put(p, m, 1)); for (let i = 1; i < k.length - 1; i++) X.push(k[0], k[i], k[i + 1]); };
      fin([[0, 0, -.26], [0, .09, -.36], [0, .17, -.55], [0, .08, -.49], [0, 0, -.42]], [1, 0, 0]); fin([[0, 0, -.26], [0, 0, -.42], [0, -.07, -.49], [0, -.15, -.54], [0, -.08, -.36]], [1, 0, 0]);
      fin([[0, .08, .16], [0, .19, .06], [0, .155, -.08], [0, .12, -.18], [0, .05, -.18]], [1, 0, 0]); [1, -1].forEach((s) => { fin([[s * .06, -.04, .24], [s * .2, -.07, .15], [s * .22, -.08, .06], [s * .07, -.05, .13]], [0, 1, 0]); fin([[s * .04, -.08, -.02], [s * .11, -.13, -.09], [s * .03, -.07, -.1]], [0, 1, 0]); });
    }
    const g = new T.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new T.Float32BufferAttribute(a, s)); at('position', P, 3); at('normal', M, 3); at('aFin', F, 1); at('aId', I, 1); g.setIndex(X); return g;
  }
  const SHARD_VS = `
  attribute vec3 aC; attribute vec4 aR; attribute vec2 aI;
  uniform sampler2D uData,uName,uBird; uniform float uFly,uSpell,uWhole,uN,uArrive,uStag,uSun,uTau,uCrack,uTime,uFlip,uGround,uCalm; uniform vec3 uFrom; uniform vec2 uImpact;
  varying vec3 vP,vN; varying vec4 vX; varying float vLit;
  vec3 rot(vec3 v, vec3 k, float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
  void main(){
    vec4 d=texelFetch(uData, ivec2(int(aI.x+.5),0),0);
    float st=mix(aR.x, aI.x/uN, uSun), k=clamp(uArrive*(1.+uStag)-st*uStag,0.,1.); k=1.-pow(1.-k,3.);
    vec3 ax=normalize(aR.yzw-.5+.001), from=mix(aC*1.4+(aR.xyz-.5)*vec3(16.,10.,12.), uFrom+(aR.xyz-.5)*vec3(5.,2.,5.), uSun);
    from=mix(from,aC,uCalm);
    vec3 c=mix(from,aC,k)+sin(3.14159*k)*(aR.yzw-.5)*2.6*(1.-uCalm);
    float a=(1.-k)*(3.+7.*aR.w)*(1.-uCalm), sc=smoothstep(0.,.22,k);
    vec2 ic=aC.xy-uImpact; float il=length(ic);
    c.xy+=ic*uCrack*.03; c.z+=uCrack*(aR.x-.45)*.3; a+=uCrack*(aR.y-.5)*.22;
    float t=max(uTau*3.6-il*.05,0.), v=(1.1+5.5*exp(-il*.55))*(.45+aR.x);
    vec3 dir=normalize(vec3(ic/(il+.4), aR.y*2.2-.55));
    c+=dir*v*(1.-exp(-.5*t))*2.; a+=t*(.6+4.5*aR.z*aR.z); 
    float age=d.r<0.?0.:max(uTime-d.r,0.);
    c.xy+=d.gb*(1.-exp(-1.5*age)); c.z+=(.3+aR.x*1.4)*(1.-exp(-age)); c.y+=pow(age,1.9)*.22; c.z-=pow(age,1.9)*.42;
    a+=age*(1.+3.*aR.z)*step(.0001,age); sc*=mix(1.,.1,smoothstep(.2,3.4,age)); if(uCalm>.5) sc*=1.-smoothstep(0.,1.,age);
    float own=smoothstep(1.6,2.1,d.a)*(1.-smoothstep(0.,.4,uSpell)); c.z+=max(d.a-1.,0.)*.22+own*.35; sc*=1.+own*.9; // the visitor's own day stands out
    if(uSpell>.0001){ // the days leave the number and write a name
      vec4 nt=texelFetch(uName, ivec2(int(aI.x+.5),0),0); float ks=clamp(uSpell*1.9-aI.x/uN*.7-aR.x*.2,0.,1.); ks=ks*ks*(3.-2.*ks);
      float m=mix(ks,step(.5,ks),uCalm), arc=sin(3.14159*ks)*(1.-uCalm);
      c=mix(c,nt.xyz,m)+arc*vec3((aR.y-.5)*2.4,(aR.z-.5)*2.4+.7,aR.w*2.6); a+=arc*(aR.y-.5)*7.; sc*=mix(1.,nt.w,m)*mix(1.,abs(ks*2.-1.),uCalm);
    }
    if(uFly>.5){ int id=int(aI.x+.5); vec4 b=texelFetch(uBird,ivec2(id,0),0); float g=texelFetch(uBird,ivec2(id,1),0).a; c=mix(c,b.xyz,b.a); sc*=1.-g; a+=g*5.; } // folded into a bird
    float thin=1.; if(uSpell>.0001) thin=mix(1.,.3,smoothstep(.55,1.,uSpell));
    float fresh=uWhole*(1.-aI.y)*(1.-smoothstep(0.,.4,uCrack)); vec3 q=position*sc; q.z*=thin; q.z*=mix(1.,.3,smoothstep(0.,1.2,age));
    vec3 nn=mix(normal, vec3(0.,0.,sign(normal.z)), fresh*step(.5,abs(normal.z))); vec3 p=rot(q,ax,a)+c; vec4 w=modelMatrix*vec4(p,1.); vec3 n=rot(nn,ax,a);
    if(uFlip>.5){ w.y=2.*uGround-w.y; n.y=-n.y; }
    vP=w.xyz; vN=n; vX=vec4(aR.x,aI.y,smoothstep(.4,3.,age),k); vLit=d.a;
    gl_Position=projectionMatrix*viewMatrix*w;
  }`;
  const SHARD_FS = `
  uniform vec3 uCam,uSunDir,uL,uLCol,uBase,uTint; uniform float uDawn,uGlass,uInner,uCrack,uCrackGlow,uTime,uGround,uFlip,uFade;
  varying vec3 vP,vN; varying vec4 vX; varying float vLit;
  ${SKY}
  void main(){
    if(uFlip>.5 && vP.y>uGround) discard;
    vec3 V=uCam-vP; float dist=length(V); V/=dist; vec3 N=normalize(vN); if(dot(N,V)<0.) N=-N;
    if(h21(gl_FragCoord.xy)>smoothstep(1.,3.2,dist)*uFade) discard;
    vec3 base=mix(uBase*(.55+.9*vX.x), vec3(.42,.45,.5), vX.y);
    float F=mix(.05,.55,vX.y)+(1.-mix(.05,.55,vX.y))*pow(1.-max(dot(N,V),0.),5.);
    vec3 c=sky(reflect(-V,N),uDawn,uSunDir,.25)*F*1.3+base*mix(vec3(.018,.024,.04),vec3(.10,.10,.14),uDawn)*(.7+.3*N.y);
    vec3 L=uL-vP; float ld=length(L); L/=ld; float at=1./(1.+ld*ld*.16);
    c+=(base*1.5+.01)*uLCol*max(dot(N,L),0.)*at + uLCol*pow(max(dot(N,normalize(L+V)),0.),60.)*at*1.1;
    c+=(base*1.2+.03)*vec3(1.,.55,.24)*max(dot(N,uSunDir),0.)*uDawn*1.5;
    float th=pow(max(dot(-V,uSunDir),0.),10.);
    c+=uTint*uGlass*uDawn*(.20+.55*th)*(.25+1.05*vX.x);                       // light through glass
    c+=vec3(.45,.72,1.)*uCrackGlow*(1.-abs(N.z))*(1.-vX.y)*1.6;             // light through the cracks
    float br=.86+.14*sin(uTime*1.7+vX.x*40.);
    c+=mix(vec3(1.,.5,.14),vec3(1.,.8,.5),clamp(vLit-.5,0.,1.))*vLit*br*.62*(.35+.65*N.z*N.z)*(.6+.8*vX.x);
    c+=vec3(.16,.34,.85)*uInner*(1.-uDawn)*(.35+vX.x)*(.75+.25*sin(uTime*1.3+vX.x*30.));
    c=mix(c, vec3(.012,.13,.95)*(.75+.5*N.z*N.z)*(.75+.12*vLit)+vec3(.25,.5,1.)*F, smoothstep(1.6,2.1,vLit)); // the visitor's own day: the blue of the first light
    c+=vec3(.5,.72,1.)*vX.z*.9;
    gl_FragColor=vec4(c,1.);
  }`;
  const BIRD_VS = `
  attribute float aId; uniform sampler2D uBird; uniform float uTime,uFlip,uGround,uSize,uMine; varying vec3 vP; varying vec4 vB;
  void main(){
    int id=int(aId+.5); vec4 b=texelFetch(uBird,ivec2(id,0),0), v=texelFetch(uBird,ivec2(id,1),0); float h=fract(aId*.61803), s=uSize*(.75+.6*h)*v.a;
    vec3 f=normalize(v.xyz+vec3(.001,0.,0.)), r=normalize(cross(f,vec3(0.,.55,.83))), u=cross(r,f);
    float x=abs(position.x), amp=clamp(.62+.13*v.y,.2,1.), w=sin(uTime*(10.+5.*h)+h*40.-x*1.2)*amp; // climb: beat hard; dive: glide
    vec3 p=r*position.x*(1.-.25*abs(w)*x)+f*position.y+u*x*w*.85; vec4 q=modelMatrix*vec4(b.xyz+p*s,1.); if(uFlip>.5) q.y=2.*uGround-q.y;
    vP=q.xyz; vB=vec4(h,x,w,abs(aId-uMine)<.5?1.:0.); gl_Position=projectionMatrix*viewMatrix*q;
  }`;
  // dark bodies, light through the wings
  const BIRD_FS = `
  uniform vec3 uCam,uSunDir; uniform float uFlip,uGround; varying vec3 vP; varying vec4 vB;
  void main(){ if(uFlip>.5&&vP.y>uGround) discard; vec3 V=normalize(vP-uCam); float th=pow(max(dot(V,uSunDir),0.),7.);
    vec3 c=mix(vec3(.045,.014,.016),vec3(.34,.075,.02),vB.x*.6+.4*vB.y)*(.8+.3*vB.z); c+=vec3(1.,.36,.06)*(.10+th)*smoothstep(.1,1.1,vB.y)*.62; c=mix(c,vec3(.03,.2,1.1),vB.w); gl_FragColor=vec4(c,1.); }`;
  const FULL = 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
  const SIM = `
  precision highp float; varying vec2 v;
  uniform sampler2D tP,tV,tH; uniform float uT,uDt,uMix,uK,uTurb,uDrag,uSwell,uBurst,uGround,uCalm; uniform int uA,uB;
  uniform vec3 uLight,uCam,uRay,uPV;
  vec3 tgt(int m, vec4 h){
    if(m==0) return uLight+normalize(h.xyz-.5)*pow(h.w,.55)*uSwell;
    if(m==1){ float r=.5+9.*pow(h.x,.75), a=floor(h.y*3.)*2.0944+r*.52+(h.z-.5)*(1.1+.5/(r*.3+.3))+uT*.5/(.6+.35*r);
      vec3 p=vec3(cos(a)*r,(h.w-.5)*2.4*exp(-r*.3),sin(a)*r); float c=.62,s=.78; return vec3(p.x,p.y*c+p.z*s*.75,p.z*c-p.y*s); }
    if(m==2){ float r=4.05+7.*h.x*h.x*h.x, a=6.2832*h.y+uT*.045*(1.5-h.x); return vec3(cos(a)*r,sin(a)*r,(h.z-.5)*(.5+4.*h.x)); }
    if(m==3) return vec3((h.x-.5)*62.,h.y*h.y*24.-3.5,-12.-20.*h.z);
    return vec3((h.x-.5)*30.+sin(uT*.2+h.w*40.)*.8, uGround+.15+9.*h.y*h.y+sin(uT*.27+h.x*50.)*.4, (h.z-.62)*14.);
  }
  vec3 flow(vec3 p,float t){ p*=.42; return vec3(sin(p.y*2.1+t)+cos(p.z*1.7-t*.7), sin(p.z*1.9+t*.8)+cos(p.x*2.3+t*.5), sin(p.x*1.8-t*.6)+cos(p.y*2.2+t*.9)); }
  void main(){
    vec4 P=texture2D(tP,v), V=texture2D(tV,v), h=texture2D(tH,v);
    vec3 g=mix(tgt(uA,h),tgt(uB,h),uMix), to=g-P.xyz;
    vec3 a=to*uK*(.6+.8*h.w)+flow(P.xyz,uT*.4)*uTurb;
    vec3 r=P.xyz-uCam; r-=uRay*dot(r,uRay); float d=dot(r,r), f=exp(-d*.55);
    a+=(uPV*9.+normalize(r+1e-4)*(2.+length(uPV)*1.3)+cross(uRay,r)*3.)*f*(1.-uCalm);
    V.xyz+=a*uDt; V.xyz*=exp(-uDrag*uDt);
    V.xyz+=(normalize(h.xyz-.5)*(.3+h.w*h.w*1.7))*uBurst;
    #ifdef VEL
      gl_FragColor=V;
    #else
      gl_FragColor=vec4(P.xyz+V.xyz*uDt, length(V.xyz));
    #endif
  }`;

  /* ---------- geometry ---------- */
  // parts: [{ polys:[[x,y,...]], z, depth, tone }] -> one merged geometry of bevelled prisms
  function shardGeometry(parts) {
    const pos = [], nor = [], C = [], R = [], I = [], idx = [];
    let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    parts.forEach((part, id) => {
      const all = part.polys.flat(); let cx = 0, cy = 0; for (let i = 0; i < all.length; i += 2) { cx += all[i]; cy += all[i + 1]; }
      cx /= all.length / 2; cy /= all.length / 2;
      const rr = [rnd(), rnd(), rnd(), rnd()], z = part.z || 0, hz = part.depth / 2;
      const put = (x, y, zz, n) => { pos.push(x, y, zz); nor.push(n[0], n[1], n[2]); C.push(cx, cy, z); R.push(...rr); I.push(id, part.tone || 0); return pos.length / 3 - 1; };
      part.polys.forEach((flat) => {
        const P = []; for (let i = 0; i < flat.length; i += 2) P.push(new T.Vector2(flat[i] - cx, flat[i + 1] - cy));
        if (T.ShapeUtils.area(P) < 0) P.reverse();
        let mx = 0, my = 0; P.forEach((p) => { mx += p.x; my += p.y; }); mx /= P.length; my /= P.length;
        const b = Math.min(0.055, hz * 0.6), Q = P.map((p) => { const dx = mx - p.x, dy = my - p.y, l = Math.hypot(dx, dy) || 1, m = Math.min(b, l * 0.35); return new T.Vector2(p.x + dx / l * m, p.y + dy / l * m); });
        const tris = T.ShapeUtils.triangulateShape(Q, []);
        const tx = (rr[1] - .5) * .14, ty = (rr[2] - .5) * .14; // each face leans a little, so they catch light one by one
        [1, -1].forEach((s) => { const f = Q.map((q) => put(q.x, q.y, s * hz, [tx, ty, s])); tris.forEach((t) => (s > 0 ? idx.push(f[t[0]], f[t[1]], f[t[2]]) : idx.push(f[t[0]], f[t[2]], f[t[1]]))); });
        P.forEach((p, i) => {
          const j = (i + 1) % P.length, p2 = P[j], q = Q[i], q2 = Q[j], ex = p2.x - p.x, ey = p2.y - p.y, l = Math.hypot(ex, ey) || 1, n = [ey / l, -ex / l];
          const quad = (A, B, D, E, nn) => { const k = [put(...A, nn), put(...B, nn), put(...D, nn), put(...E, nn)]; idx.push(k[0], k[1], k[2], k[0], k[2], k[3]); };
          quad([p.x, p.y, -hz + b], [p2.x, p2.y, -hz + b], [p2.x, p2.y, hz - b], [p.x, p.y, hz - b], [n[0], n[1], 0]);
          quad([p.x, p.y, hz - b], [p2.x, p2.y, hz - b], [q2.x, q2.y, hz], [q.x, q.y, hz], [n[0] * .7, n[1] * .7, .7]);
          quad([q.x, q.y, -hz], [q2.x, q2.y, -hz], [p2.x, p2.y, -hz + b], [p.x, p.y, -hz + b], [n[0] * .7, n[1] * .7, -.7]);
        });
      });
    });
    const g = new T.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s));
    at('position', pos, 3); at('normal', nor, 3); at('aC', C, 3); at('aR', R, 4); at('aI', I, 2); g.setIndex(idx);
    return g;
  }
  W.clockParts = function () {
    const parts = W.shards.dial.map((p) => ({ polys: p, z: 0, depth: .16 }));
    const arc = (r0, r1, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push(Math.cos(a) * r1, Math.sin(a) * r1); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; o.push(Math.cos(a) * r0, Math.sin(a) * r0); } return o; };
    const TAU = Math.PI * 2;
    [[3.14, 3.34, .1, .5, 60], [3.44, 3.5, -.25, .2, 40], [3.7, 3.73, -.6, .12, 36]].forEach(([a, b, z, depth, n]) => { for (let i = 0; i < n; i++) parts.push({ polys: [arc(a, b, i / n * TAU + .004, (i + 1) / n * TAU - .004, 3)], z, depth, tone: 1 }); });
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0, l = big ? .42 : .15, w = big ? .035 : .012, c = Math.cos(a), s = Math.sin(a), q = (r, t) => [c * r - s * t, s * r + c * t]; parts.push({ polys: [[...q(2.92 - l, -w), ...q(2.92, -w), ...q(2.92, w), ...q(2.92 - l, w)]], z: .14, depth: .08, tone: 1 }); }
    // hour and minute hands, a breath before twelve, each in a few pieces so they break too
    [[1.55, .075, .02], [2.35, .045, .008]].forEach(([len, w, off], h) => { for (let i = 0; i < 4; i++) { const y0 = -.3 + (len + .3) * i / 4, y1 = -.3 + (len + .3) * (i + 1) / 4 - .01, k = (y) => w * (1 - .75 * Math.max(0, y) / len), sk = (y) => -off * y; parts.push({ polys: [[sk(y0) - k(y0), y0, sk(y0) + k(y0), y0, sk(y1) + k(y1), y1, sk(y1) - k(y1), y1]], z: .24 + h * .1, depth: .06, tone: 1 }); } });
    return parts;
  };

  W.Stage3D = function (canvas) {
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    let R;
    try { R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch (e) { return null; }
    const gl = R.getContext(), full = gl.getExtension('EXT_color_buffer_float'), half = full || gl.getExtension('EXT_color_buffer_half_float');
    if (!half) { R.dispose(); return null; }
    R.autoClear = false; R.outputColorSpace = T.LinearSRGBColorSpace;
    const cam = new T.PerspectiveCamera(40, 1, .1, 120), scene = new T.Scene(), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new T.BufferGeometry();
    tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const pass = new T.Mesh(tri), passScene = new T.Scene(); pass.frustumCulled = false; passScene.add(pass);
    const run = (mat, target) => { pass.material = mat; R.setRenderTarget(target); R.render(passScene, flat); };
    const mat = (fs, uniforms, extra) => new T.ShaderMaterial(Object.assign({ vertexShader: FULL, fragmentShader: 'precision highp float;\n' + fs, uniforms, depthTest: false, depthWrite: false }, extra));
    const u = (v) => ({ value: v });
    const shared = { uCam: u(cam.position), uSunDir: u(new T.Vector3(0, 0, -1)), uDawn: u(0), uTime: u(0), uL: u(new T.Vector3()), uLCol: u(new T.Vector3()), uGround: u(-2.3), uFlip: u(0), uCalm: u(0) };

    /* sky */
    const skyMat = mat(SKY + `varying vec2 v; uniform float uDawn; uniform vec3 uSunDir; uniform mat4 uInv; uniform vec3 uCam;
      void main(){ vec4 p=uInv*vec4(v*2.-1.,1.,1.); vec3 d=normalize(p.xyz/p.w-uCam); gl_FragColor=vec4(sky(d,uDawn,uSunDir,1.),1.); }`, { uDawn: shared.uDawn, uSunDir: shared.uSunDir, uCam: shared.uCam, uInv: u(new T.Matrix4()) });
    const sky = new T.Mesh(tri, skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

    /* particles */
    const N = small ? 176 : 288, type = full ? T.FloatType : T.HalfFloatType;
    const rt = () => new T.WebGLRenderTarget(N, N, { type, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    let pA = rt(), pB = rt(), vA = rt(), vB = rt();
    const seeds = new Float32Array(N * N * 4); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    const tH = new T.DataTexture(seeds, N, N, T.RGBAFormat, T.FloatType); tH.needsUpdate = true;
    const simU = { tP: u(null), tV: u(null), tH: u(tH), uT: u(0), uDt: u(0), uMix: u(0), uK: u(2), uTurb: u(.2), uDrag: u(1.5), uSwell: u(.1), uBurst: u(0), uA: u(0), uB: u(0), uGround: shared.uGround, uCalm: shared.uCalm, uLight: shared.uL, uCam: shared.uCam, uRay: u(new T.Vector3(0, 0, -1)), uPV: u(new T.Vector3()) };
    const velMat = mat('#define VEL\n' + SIM, simU), posMat = mat(SIM, simU);
    run(mat('varying vec2 v; void main(){ gl_FragColor=vec4(0.); }', {}), vA);
    const uv = new Float32Array(N * N * 3); for (let i = 0; i < N * N; i++) { uv[i * 3] = (i % N + .5) / N; uv[i * 3 + 1] = (Math.floor(i / N) + .5) / N; }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(uv, 3));
    const ptMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tP: u(null), tH: u(tH), uSize: u(1), uVis: u(0), uDawn: shared.uDawn, uAlpha: u(1), uTime: shared.uTime },
      vertexShader: `uniform sampler2D tP,tH; uniform float uSize,uVis,uDawn,uAlpha,uTime; varying vec4 vC; varying float vS;
      void main(){ vec4 p=texture2D(tP,position.xy), h=texture2D(tH,position.xy); vec4 m=viewMatrix*vec4(p.xyz,1.); gl_Position=projectionMatrix*m;
        float id=fract(h.x*7.31+h.w*3.17), big=pow(h.z,14.)*3.2, sz=uSize*(.55+.8*h.w+big)/-m.z; gl_PointSize=clamp(sz,1.3,40.);
        float on=smoothstep(uVis+.0001,uVis*.8,id)*clamp(sz/1.3,.12,1.)*smoothstep(.5,2.5,-m.z);
        vec3 cold=mix(vec3(.28,.50,1.),vec3(.95,.97,1.),h.y), warm=mix(vec3(1.,.42,.12),vec3(1.,.82,.5),h.y);
        float sp=clamp(p.w*.22,0.,1.); vC=vec4(mix(mix(cold,vec3(1.,.72,.42),step(.93,h.w)*.9),warm,uDawn)*(.55+1.5*sp+big*.5), on*uAlpha*(.7+.3*sin(uTime*(1.+h.x*3.)+h.y*60.))); }`,
      fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*3.5)-.03; if(a<0.) discard; gl_FragColor=vec4(vC.rgb*a*vC.a,1.); }' });
    const points = new T.Points(pg, ptMat); points.frustumCulled = false; points.renderOrder = 5; scene.add(points);

    /* the living light */
    const glowMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { uS: u(1), uI: u(1), uTime: shared.uTime, uDawn: shared.uDawn },
      vertexShader: 'uniform float uS; varying vec2 q; void main(){ q=position.xy; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy*uS; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform float uI,uTime,uDawn; varying vec2 q; void main(){ float d=length(q), a=atan(q.y,q.x); float c=exp(-d*d*260.)*6.+.018/(d*d*14.+.05)*(1.+.22*sin(a*3.+uTime*2.)*sin(a*5.-uTime*1.3)); c*=smoothstep(1.,.15,d); gl_FragColor=vec4(mix(vec3(.62,.80,1.),vec3(1.,.7,.36),uDawn)*c*uI,1.); }' });
    const glow = new T.Mesh(new T.PlaneGeometry(2, 2), glowMat); glow.renderOrder = 6; glow.frustumCulled = false; scene.add(glow);

    /* shards */
    function shards(parts, o) {
      const n = parts.length, data = new Float32Array(n * 4); for (let i = 0; i < n; i++) data[i * 4] = -1;
      const tex = new T.DataTexture(data, n, 1, T.RGBAFormat, T.FloatType); tex.needsUpdate = true;
      const m = new T.ShaderMaterial({ vertexShader: SHARD_VS, fragmentShader: SHARD_FS, side: T.DoubleSide, uniforms: Object.assign({ uData: u(tex), uN: u(n), uArrive: u(0), uStag: u(o.stag || .8), uSun: u(o.sun ? 1 : 0), uFrom: u(new T.Vector3(0, 0, -30)), uTau: u(0), uCrack: u(0), uCrackGlow: u(0), uImpact: u(new T.Vector2(0, 2.4)), uBase: u(new T.Vector3(...o.base)), uTint: u(new T.Vector3(...o.tint)), uGlass: u(o.glass), uWhole: u(o.whole ? 1 : 0), uInner: u(o.inner || 0), uFade: u(1), uSpell: u(0), uName: u(tex), uFly: u(0), uBird: u(tex) }, shared) });
      const mesh = new T.Mesh(shardGeometry(parts), m); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
      return { mesh, u: m.uniforms, data, tex };
    }
    const D = W.shards, num = (k, depth) => D[k].map((p) => ({ polys: p, depth }));
    const dark = { base: [.05, .062, .085], tint: [1, .40, .14], glass: .16 };
    const clock = shards(W.clockParts(), { base: [.03, .04, .06], tint: [.5, .6, 1], glass: 0, stag: 1.2, whole: true });
    const digits = [shards(num('2', 1.1), dark), shards(num('0', 1.1), dark), shards(num('2', 1.1), dark)];
    const six = shards(num('6', 1.1), Object.assign({}, dark, { base: [.085, .10, .135], inner: .3 }));
    const seven = shards(num('7', .8), { base: [.17, .06, .025], tint: [1, .20, .022], glass: .8, sun: true, stag: 2.2 });
    const year = [...digits, six, seven], nameData = new Float32Array(1460), nameTex = new T.DataTexture(nameData, 365, 1, T.RGBAFormat, T.FloatType); seven.u.uName.value = nameTex;
    /* the same 365 days as birds */
    const birdData = new Float32Array(365 * 8), birdTex = new T.DataTexture(birdData, 365, 2, T.RGBAFormat, T.FloatType), bg = new T.InstancedBufferGeometry(); seven.u.uBird.value = birdTex;
    { const v = [0, .5, .075, .1, 0, -.4, -.075, .1, .09, -.6, -.09, -.6, .04, .2, .04, -.08, .48, .2, .5, -.0, 1.15, -.3, -.04, .2, -.04, -.08, -.48, .2, -.5, -.0, -1.15, -.3], p = []; for (let i = 0; i < v.length; i += 2) p.push(v[i], v[i + 1], 0);
      bg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); bg.setIndex([0, 1, 2, 0, 2, 3, 2, 4, 5, 6, 7, 8, 7, 9, 8, 8, 9, 10, 11, 13, 12, 12, 13, 14, 13, 15, 14]); bg.setAttribute('aId', new T.InstancedBufferAttribute(Float32Array.from({ length: 365 }, (_, i) => i), 1)); bg.instanceCount = 365; }
    const birds = new T.Mesh(bg, new T.ShaderMaterial({ vertexShader: BIRD_VS, fragmentShader: BIRD_FS, side: T.DoubleSide, uniforms: { uBird: u(birdTex), uSize: u(.2), uMine: u(-1), uTime: shared.uTime, uFlip: shared.uFlip, uGround: shared.uGround, uCam: shared.uCam, uSunDir: shared.uSunDir } })); birds.frustumCulled = false; birds.visible = false; scene.add(birds);

    const handMat = new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, uniforms: { uI: u(1) }, vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uI; varying vec2 q; void main(){ float x=abs(q.x-.5)*2.; gl_FragColor=vec4(vec3(.55,.78,1.)*(exp(-x*x*90.)*7.+exp(-x*5.)*.35*(1.-x))*smoothstep(0.,.03,q.y)*smoothstep(1.,.985,q.y)*uI,1.); }' });
    const hand = new T.Group(), hm = new T.Mesh(new T.PlaneGeometry(.55, 3.7), handMat); hm.position.set(0, 1.2, .5); hand.add(hm); hand.renderOrder = 7; hm.renderOrder = 7; scene.add(hand);

    /* koi: once under the surface for the water to look through, once above it while one leaps */
    const koiPos = Array.from({ length: W.fish.n }, () => new T.Vector4()), koiDir = koiPos.map(() => new T.Vector4(1, 0, 0, 1)), koiGeo = koiGeometry(W.fish.n), deepScene = new T.Scene();
    const koi = [1, 0].map((under) => { const m = new T.Mesh(koiGeo, new T.ShaderMaterial({ side: T.DoubleSide, defines: { KOI: W.fish.n }, uniforms: Object.assign({ uPos: u(koiPos), uDir: u(koiDir), uUnder: u(under) }, shared), vertexShader: FISH_VS, fragmentShader: FISH_FS })); m.frustumCulled = false; (under ? deepScene : scene).add(m); return m; });

    /* water */
    let deep, refl, main, W0 = 0, H0 = 0, scale = 1;
    const waterMat = new T.ShaderMaterial({ transparent: true, uniforms: Object.assign({ tR: u(null), tF: u(null), uRes: u(new T.Vector2()), uOn: u(0), uRip: u(Array.from({ length: 10 }, () => new T.Vector4())) }, shared), vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: SKY + CAUSTIC + `uniform sampler2D tR,tF; uniform vec2 uRes; uniform vec4 uRip[10]; uniform float uOn,uTime,uDawn; uniform vec3 uCam,uSunDir,uL,uLCol; varying vec3 vP;
      void main(){ vec3 V=uCam-vP; float d=length(V); V/=d; vec2 q=vP.xz; float t=uTime;
        vec2 g=vec2(vn(q*vec2(.9,2.6)+vec2(t*.22,t*.5))-.5, vn(q*vec2(1.1,3.1)+vec2(9.-t*.18,t*.42))-.5)+.5*vec2(vn(q*vec2(3.,8.)-t*.5)-.5, vn(q*vec2(3.4,9.)+t*.6+4.)-.5);
        g+=.42*exp(-d*.09)*vec2(vn(q*vec2(8.,17.)+t*vec2(.9,-1.1))-.5, vn(q*vec2(9.,19.)+t*vec2(-1.,.8)+7.)-.5); // fine chop close by
        g*=1./(1.+d*.045); float crest=0.;
        for(int i=0;i<10;i++){ vec4 k=uRip[i]; float age=t-k.z; if(k.w<=0.||age>5.) continue; float z=clamp(length(uCam.xz-k.xy)/17.,.22,1.4); vec2 e=(q-k.xy)/z; float D=length(e), x=D-age*1.7; if(D>9.) continue; float a=k.w*exp(-x*x*1.7-age*1.1)*cos(x*7.5)*smoothstep(0.,.3,D); g+=e/(D+.01)*a*1.5; crest+=a; } // rings from a touch
        vec3 n=normalize(vec3(g.x*.16,1.,g.y*.24)), r=reflect(-V,n); r.y=abs(r.y);
        float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);
        vec3 c=sky(r,uDawn,uSunDir,.5); vec4 m=texture2D(tR, gl_FragCoord.xy/uRes+vec2(g.x*.035,g.y*.05)); c=mix(c,m.rgb,m.a*.92);
        
        vec2 bed=q-normalize(V.xz)*1.1+g*.55; float near=exp(-d*.085); // looking down through the surface: bent light on the bottom, then the fish
        vec3 under=mix(vec3(.001,.003,.006),vec3(.012,.052,.076)+vec3(.20,.42,.42)*(caus(bed*1.5,t*.7)*.75+caus(bed*2.3+2.,-t*.5)*.35)*near,uDawn);
        vec4 fi=texture2D(tF, gl_FragCoord.xy/uRes+clamp(g,-.7,.7)*vec2(.010,.012)); under=mix(under,fi.rgb/max(fi.a,.001),fi.a);
        F*=1.-.68*near; c=c*F+under*(1.-F);
        vec3 L=uL-vP; c+=uLCol*pow(max(dot(n,normalize(normalize(L)+V)),0.),240.)*.25/(1.+dot(L,L)*.08);
        c+=max(crest,0.)*mix(vec3(.04,.07,.13),vec3(.19,.085,.12),uDawn);
        vec3 far=sky(normalize(vec3(-V.x,.004,-V.z)),uDawn,uSunDir,0.); c=mix(c,far,smoothstep(26.,75.,d));
        gl_FragColor=vec4(c,uOn); }` });
    const water = new T.Mesh(new T.PlaneGeometry(260, 160), waterMat); water.rotation.x = -Math.PI / 2; water.position.z = -45; water.renderOrder = -5; scene.add(water);

    /* post */
    const hdr = (w, h, o) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: T.HalfFloatType, depthBuffer: false }, o));
    let mips = [], shaft = null, shaft2 = null;
    const dn = mat(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first; void main(){ vec3 c=texture2D(t,v).rgb*.25+(texture2D(t,v+px*vec2(1,1)).rgb+texture2D(t,v+px*vec2(-1,1)).rgb+texture2D(t,v+px*vec2(1,-1)).rgb+texture2D(t,v-px).rgb)*.1875; if(first>.5){ c=min(c,vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.55,1.5,l); } gl_FragColor=vec4(c,1.); }`, { t: u(null), px: u(new T.Vector2()), first: u(0) });
    const up = mat(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) c+=texture2D(t,v+px*vec2(i,j)).rgb*(i==0?2.:1.)*(j==0?2.:1.)/16.; gl_FragColor=vec4(c,1.); }`, { t: u(null), px: u(new T.Vector2()) }, { blending: T.AdditiveBlending, transparent: true });
    const ray = mat(`varying vec2 v; uniform sampler2D t; uniform vec2 c; uniform float len; void main(){ vec2 d=(c-v)*len/20.; vec2 p=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 s=vec3(0.); float w=1.; for(int i=0;i<20;i++){ s+=texture2D(t,p).rgb*w; w*=.94; p+=d; } gl_FragColor=vec4(s/11.8,1.); }`, { t: u(null), c: u(new T.Vector2()), len: u(.9) });
    const fin = mat(`varying vec2 v; uniform sampler2D t,b,r; uniform float uB,uR,uE,uTime,uFlash; uniform vec2 uRes;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 q=v-.5; vec3 c=texture2D(t,v).rgb; float ca=dot(q,q)*.0035; c.r=texture2D(t,v+q*ca).r; c.b=texture2D(t,v-q*ca).b;
        c+=texture2D(b,v).rgb*uB+texture2D(r,v).rgb*uR; c=c*uE+uFlash*vec3(.8,.9,1.); c*=1.-dot(q,q)*.75; c=pow(aces(c),vec3(.4545));
        c+=(fract(52.9829*fract(dot(gl_FragCoord.xy+fract(uTime)*60.,vec2(.06711,.00584))))-.5)*.022; gl_FragColor=vec4(c,1.); }`, { t: u(null), b: u(null), r: u(null), uB: u(.5), uR: u(0), uE: u(1), uTime: shared.uTime, uFlash: u(0), uRes: u(new T.Vector2()) });

    function resize() {
      const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75) * scale;
      W0 = Math.round(w * dpr); H0 = Math.round(h * dpr); R.setSize(W0, H0, false);
      [main, refl, deep, shaft, shaft2, ...mips].forEach((x) => x && x.dispose());
      main = hdr(W0, H0, { depthBuffer: true, samples: small ? 2 : 4 }); refl = hdr(W0 / 2, H0 / 2, { depthBuffer: true }); deep = hdr(W0 * .75, H0 * .75, { depthBuffer: true });
      mips = [1, 2, 3, 4, 5, 6].map((i) => hdr(W0 >> i, H0 >> i)); shaft = hdr(W0 >> 2, H0 >> 2); shaft2 = hdr(W0 >> 2, H0 >> 2);
      cam.aspect = w / h; waterMat.uniforms.uRes.value.set(W0, H0);
      W.layout(w / h);
    }
    const v3 = new T.Vector3(), ndc = new T.Vector3(), look = new T.Vector3();
    function place() { // camera from state, before anything asks for a ray
      const c = S.cam; cam.position.set(c.x + S.px * c.sway, c.y + S.py * c.sway * .5, c.z); look.set(c.x + S.px * c.sway * .25, c.ly, 0); cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0);
      if (S.shake > .001) { cam.position.x += Math.sin(S.t * 71) * S.shake * .12; cam.position.y += Math.cos(S.t * 83) * S.shake * .12; }
      cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    }
    const stage = {
      kind: 'webgl', count: N * N, resize, get scale() { return scale; },
      toWorld(x, y, z) { ndc.set(x, y, .5).unproject(cam).sub(cam.position); const k = (z - cam.position.z) / ndc.z; return [cam.position.x + ndc.x * k, cam.position.y + ndc.y * k]; },
      toScreen(x, y, z) { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * window.innerWidth, (1 - v3.y) / 2 * window.innerHeight]; },
      toWater(x, y) { ndc.set(x, y, .5).unproject(cam).sub(cam.position); const k = (S.ground - cam.position.y) / ndc.y, z = cam.position.z + ndc.z * k; return k > 0 && z > -40 ? [cam.position.x + ndc.x * k, z] : null; },
      under: (x, z) => [x, z], pond: (x, y) => stage.toWater(x, y), rings: (x, z) => [x, z],
      degrade() { if (scale > .55) { scale -= .15; resize(); } },
      dispose() { try { R.dispose(); } catch (e) { /* already lost */ } },
      render(dt) {
        place();
        shared.uTime.value = S.t; shared.uDawn.value = S.dawn; shared.uCalm.value = S.calm ? 1 : 0; shared.uGround.value = S.ground; water.position.y = S.ground;
        shared.uSunDir.value.set(S.sunX, S.sunY, -1).normalize(); shared.uL.value.set(S.lx, S.ly, S.lz);
        const li = S.light * (1 - S.dawn * .75); shared.uLCol.value.set(.55, .75, 1.1).multiplyScalar(li * 2.6);
        /* particles */
        const s = simU; s.uT.value = S.t; s.uDt.value = dt; s.uMix.value = S.pMix; s.uA.value = S.pA; s.uB.value = S.pB; s.uK.value = S.pK; s.uTurb.value = S.pTurb; s.uDrag.value = S.pDrag; s.uSwell.value = S.swell;
        s.uBurst.value = S.burst; S.burst = 0; ndc.set(S.px, S.py, .5).unproject(cam).sub(cam.position).normalize(); s.uRay.value.copy(ndc); s.uPV.value.set(S.vx, S.vy, 0);
        s.tP.value = pA.texture; s.tV.value = vA.texture; run(velMat, vB); [vA, vB] = [vB, vA]; s.tV.value = vA.texture; run(posMat, pB); [pA, pB] = [pB, pA];
        ptMat.uniforms.tP.value = pA.texture; ptMat.uniforms.uSize.value = H0 * .021; ptMat.uniforms.uVis.value = S.vis; ptMat.uniforms.uAlpha.value = S.pAlpha;
        glow.position.set(S.lx, S.ly, S.lz); glowMat.uniforms.uS.value = 1.6 + S.hold * 3.2; glowMat.uniforms.uI.value = li * (S.t < 0 ? 0 : 1) * (1 + S.hold * 1.6);
        /* clock */
        clock.mesh.visible = S.clock > .001; clock.u.uArrive.value = S.clock; clock.u.uTau.value = S.tau; clock.u.uCrack.value = S.crack; clock.u.uCrackGlow.value = S.crackGlow; clock.u.uFade.value = S.clockFade;
        hand.visible = S.hand > .01; handMat.uniforms.uI.value = S.hand; hand.rotation.z = -S.sec / 60 * Math.PI * 2 + S.tremble;
        /* numerals */
        year.forEach((d, i) => { const k = Math.min(i, 3), at = S.at[k]; d.mesh.position.set(at[0], at[1], 0); });
        digits.forEach((d) => { const f = 1 - Math.max(Math.min(1, S.spell * 2), S.hide); d.mesh.visible = S.year > .001 && f > .01; d.u.uFade.value = f; d.u.uArrive.value = S.year; });
        seven.mesh.position.x += Math.sin(S.t * 57) * S.tremor * .035; seven.mesh.position.y += Math.cos(S.t * 71) * S.tremor * .03;
        seven.u.uFly.value = S.flock ? 1 : 0; birds.visible = S.flock; if (S.flock) { for (let i = 0; i < 365; i++) for (let k = 0; k < 4; k++) { birdData[i * 4 + k] = S.bp[i * 4 + k] - (k < 2 ? S.at[3][k] : 0); birdData[1460 + i * 4 + k] = S.bv[i * 4 + k]; } birdTex.needsUpdate = true; birds.position.set(S.at[3][0], S.at[3][1], 0); birds.material.uniforms.uSize.value = S.cam.z * (cam.aspect < .9 ? .0125 : .016); birds.material.uniforms.uMine.value = S.mine; }
        waterMat.uniforms.uRip.value.forEach((v, i) => v.fromArray(S.rip, i * 4));
        seven.u.uSpell.value = S.spell; if (S.spell > 0) { for (let i = 0; i < 1460; i++) nameData[i] = S.nameAt[i] - (i % 4 < 2 ? S.at[3][i % 4] : 0); nameTex.needsUpdate = true; }
        six.mesh.visible = S.year > .001 && S.six; six.u.uArrive.value = S.year; seven.mesh.visible = S.seven > .001; seven.u.uArrive.value = S.seven; seven.u.uFrom.value.set(S.sunX * 34 - S.at[3][0], S.sunY * 34 + 1 - S.at[3][1], -26);
        for (let i = 0; i < 365; i++) { six.data[i * 4] = S.rel[i]; six.data[i * 4 + 1] = S.ix[i]; six.data[i * 4 + 2] = S.iy[i]; seven.data[i * 4 + 3] = S.lit[i] + S.hot[i] * .55 + (i === S.mine ? S.lit[i] * (1.5 + (S.calm ? 0 : Math.sin(S.t * 2.2) * .4)) : 0); }
        if (six.mesh.visible) six.tex.needsUpdate = true; if (seven.mesh.visible) seven.tex.needsUpdate = true;
        skyMat.uniforms.uInv.value.copy(cam.projectionMatrixInverse).premultiply(cam.matrixWorld);
        /* reflection, then the scene */
        water.visible = S.water > .01; waterMat.uniforms.uOn.value = S.water;
        koi[1].visible = S.water > .5 && W.fish.leaping;
        if (water.visible) { koiPos.forEach((p, i) => { p.fromArray(W.fish.pos, i * 4); koiDir[i].fromArray(W.fish.dir, i * 4); }); R.setRenderTarget(deep); R.setClearColor(0, 0); R.clear(); if (S.water > .5) R.render(deepScene, cam); waterMat.uniforms.tF.value = deep.texture; }
        if (water.visible) { const vis = [sky.visible, points.visible, glow.visible, clock.mesh.visible]; sky.visible = points.visible = glow.visible = clock.mesh.visible = water.visible = false; shared.uFlip.value = 1; R.setRenderTarget(refl); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); shared.uFlip.value = 0; [sky.visible, points.visible, glow.visible, clock.mesh.visible] = vis; water.visible = true; waterMat.uniforms.tR.value = refl.texture; }
        R.setRenderTarget(main); R.setClearColor(0, 1); R.clear(); R.render(scene, cam);
        /* bloom and shafts */
        let src = main; mips.forEach((m, i) => { dn.uniforms.t.value = src.texture; dn.uniforms.px.value.set(.75 / src.width, .75 / src.height).multiplyScalar(i ? 1.3 : 1); dn.uniforms.first.value = i ? 0 : 1; run(dn, m); src = m; });
        const rays = S.dawn > .02 && S.rays > .01;
        if (rays) { v3.copy(shared.uSunDir.value).multiplyScalar(60).add(cam.position).project(cam); ray.uniforms.c.value.set(v3.x * .5 + .5, v3.y * .5 + .5); ray.uniforms.t.value = mips[1].texture; ray.uniforms.len.value = .75; run(ray, shaft); ray.uniforms.t.value = shaft.texture; ray.uniforms.len.value = .22; run(ray, shaft2); }
        for (let i = mips.length - 1; i > 0; i--) { up.uniforms.t.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); run(up, mips[i - 1]); }
        const f = fin.uniforms; f.t.value = main.texture; f.b.value = mips[0].texture; f.r.value = shaft2.texture; f.uR.value = rays ? S.rays * (cam.aspect < .9 ? .1 : .16) * (1 - S.spell * .45) : 0; f.uB.value = .2 - S.dawn * .07; f.uE.value = S.expo; f.uFlash.value = S.flash;
        run(fin, null);
      }
    };
    resize(); place();
    return stage;
  };
})(window.WISH);
