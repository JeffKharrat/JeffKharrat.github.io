/* Moon scan (Kanji Archive lore): the Kiroku Line survey globe from the anomaly-scan HUD, for the HUD tile.
   Contour moon, Line Belt city, districts, HQ plaza, polar shield, radiators, reservoirs, the Line with the consist.
   Hover shows one landmark headliner at a time; the tile links to the archive (the page wires the click).
   MoonScan(canvas, { hoverEl, build }) -> same shape as LookdevBall / MoonHolo. Falls back to null without WebGL2. */
(function () {
  'use strict';
  const D2R = Math.PI / 180, TILT = .38, ACID = '#d4ff2a', RED = '#e8141e', INK = '#e9ebf0';
  const FS = `#version 300 es
precision highp float;
uniform vec2 uSize;uniform float uT,uRot,uTilt,uScale,uBuild;
uniform vec3 uHot[4];uniform vec3 uHotC[4];uniform float uHotA[4];
out vec4 o;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float ln(float k,float wm){float w=fwidth(k)*wm;float d=min(fract(k),1.-fract(k));return 1.-smoothstep(0.,w,d);}
vec3 city(vec2 uv,float seed,float dens,vec3 base,out float lit){
 vec2 bi=floor(uv),bf=fract(uv);float hb=h(vec3(bi,seed));
 float street=step(.78,max(bf.x,bf.y));
 vec3 c=base*(.55+.6*hb);
 if(hb>1.-dens*.08)c=vec3(.78,.8,.78)*(.7+.3*hb);
 vec2 si=floor(uv*3.);float hs=h(vec3(si,seed+4.));
 lit=step(.975,hs)*(1.-street);
 return mix(c,vec3(.015,.02,.025),street);
}
void main(){
 vec2 px=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)/uScale;
 vec2 q=(px-uSize/uScale*.5)/350.;q.y=-q.y;
 if(-q.y*.5+.5>uBuild*1.2-.1){o=vec4(0.);return;}
 float r2=dot(q,q),r=sqrt(r2);
 vec2 cell=(floor(px/9.)+.5)*9.;float cd=length(px-cell);
 float ang=atan(q.y,q.x);
 if(r2>=1.){
  float b=exp(-pow((ang-2.9)*3.,2.))*.7+exp(-pow((ang+.2)*4.,2.))*.5;
  float atm=exp(-(r-1.)*40.);
  float fall=exp(-(r-1.)*18.);
  float rad=4.4*sqrt(clamp(b*fall,0.,1.));
  float a=1.-smoothstep(rad-.8,rad+.4,cd);
  vec3 col=vec3(1.,.18,.42)*a+vec3(.25,.45,.5)*atm*.45;
  o=vec4(col,max(a,atm*.45));return;}
 vec3 v=vec3(q,sqrt(1.-r2));
 float ct=cos(uTilt),st=sin(uTilt),ca=cos(uRot),sa=sin(uRot);
 float y1=v.y*ct+v.z*st,z1=-v.y*st+v.z*ct,x1=v.x;
 vec3 p=vec3(x1*ca-z1*sa,y1,x1*sa+z1*ca);
 float lon=atan(p.z,p.x),lat=asin(clamp(p.y,-1.,1.));
 float alat=abs(lat);
 // nature (the reference look)
 float f=fbm(p*1.7);float g=fbm(p*2.6+vec3(5.2,1.3,7.7));
 vec3 c=vec3(.012,.02,.024);
 c=mix(c,vec3(.07,.15,.12),smoothstep(.47,.5,f));
 c=mix(c,vec3(.12,.2,.25),smoothstep(.56,.58,g)*.9);
 c=mix(c,vec3(.03,.06,.06),smoothstep(.62,.64,f));
 float cl=ln(f*9.,1.)*.6+ln(f*3.,1.8)*.45;
 c=mix(c,vec3(.85,.9,.9),cl*.7);
 vec3 lights=vec3(0.);
 // districts (voronoi on the sphere)
 vec3 gp=p*2.8;vec3 gi=floor(gp);float md=9.,md2=9.;vec3 mc=vec3(0.);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
  vec3 cc=gi+vec3(x,y,z);vec3 pt=cc+vec3(h(cc),h(cc+11.3),h(cc+23.7))*.8+.1;float d=length(gp-pt);
  if(d<md){md2=md;md=d;mc=cc;}else if(d<md2)md2=d;}
 float kind=h(mc+5.1);
 float edge=md2-md;
 float lonr=lon<0.?lon+6.2832:lon;
 bool rad=lonr>4.95&&lonr<5.55&&alat>.2&&alat<.62;
 if(kind<.5*smoothstep(1.05,.2,alat)&&fbm(mc*.7)>.42&&alat>.14&&alat<1.0&&!rad){
  float a=h(mc+7.)*3.14;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));
  vec2 uv=m*vec2(lon*cos(lat),lat)*(70.+40.*h(mc+2.));
  float l;vec3 dc=city(uv,kind*40.,.5,vec3(.16,.3,.36),l);
  float fade=smoothstep(.0,.06,edge);
  c=mix(c,dc,fade*.92);
  lights+=vec3(1.,.92,.6)*l*fade;
  c=mix(c,vec3(.9,.95,.95),(1.-smoothstep(0.,fwidth(edge)*1.5,abs(edge-.035)))*.55);
 }
 // radiator steppe: long fins
 if(rad){float m=smoothstep(4.95,5.02,lonr)*smoothstep(5.55,5.48,lonr)*smoothstep(.2,.25,alat)*smoothstep(.62,.57,alat)*.85;
  float fin=ln(lon*90.,1.);float rib=ln(lat*24.,1.);
  vec3 rc=mix(vec3(.06,.035,.025),vec3(1.,.36,.12),fin*.6)+vec3(.6,.2,.05)*rib*.3;
  c=mix(c,rc,m);}
 // reservoirs
 vec3 rv=vec3(cos(-.35)*cos(4.12),sin(-.35),cos(-.35)*sin(4.12));
 for(int i=0;i<5;i++){vec3 cc=normalize(rv+vec3(h(vec3(i,1,2))-.5,h(vec3(i,3,4))-.5,h(vec3(i,5,6))-.5)*.35);
  float d=acos(clamp(dot(p,cc),-1.,1.));float rr=.035+.03*h(vec3(i,9,9));
  if(d<rr){c=mix(vec3(.01,.16,.2),vec3(.02,.3,.34),ln(d*260.,1.)*.6);}
  c=mix(c,vec3(.6,.95,1.),(1.-smoothstep(0.,fwidth(d)*1.5,abs(d-rr)))*.7);}
 // the Line Belt city, +-7 deg
 float belt=1.-smoothstep(.115,.125,alat);
 if(belt>0.){
  float l;vec3 bc=city(vec2(lon*160.,lat*160.),2.,1.,vec3(.24,.28,.32),l);
  float core=1.-smoothstep(0.,.03,alat);
  bc=mix(bc,bc*1.25+vec3(.04),core);
  c=mix(c,bc,belt);lights+=vec3(1.,.95,.7)*l*belt;
  c=mix(c,vec3(.83,1.,.16),(1.-smoothstep(0.,fwidth(lat)*1.4,abs(alat-.12)))*.55);
 }
 // HQ: The Spire plaza, radial avenues
 float dh=acos(clamp(p.x,-1.,1.));
 if(dh<.16){float sp=atan(p.y,p.z);
  float rings=ln(dh*70.,1.)*.8,spokes=ln(sp/6.2832*24.,1.2)*smoothstep(.02,.05,dh);
  c=mix(c,vec3(.04,.05,.05),.6*(1.-smoothstep(.13,.16,dh)));
  c=mix(c,vec3(.9,.93,.9),max(rings,spokes)*(1.-smoothstep(.12,.16,dh))*.85);
  c=mix(c,vec3(.83,1.,.16),1.-smoothstep(.022,.028,dh));}
 // polar shield lattice
 float pm=smoothstep(1.06,1.12,alat);
 if(pm>0.){vec2 xz=p.xz/max(alat>0.?abs(p.y):1.,.1)*5.;
  float l1=ln(xz.x,1.),l2=ln(dot(xz,vec2(.5,.866)),1.),l3=ln(dot(xz,vec2(-.5,.866)),1.);
  float lat3=max(l1,max(l2,l3));
  vec2 ci=floor(xz*2.);float pulse=step(.9,h(vec3(ci,floor(uT*2.))));
  c=mix(c,c*.5+vec3(0.,.25,.3)*.4,pm);
  c=mix(c,vec3(0.,.94,1.),lat3*pm*.85);
  c+=vec3(0.,.5,.55)*pulse*pm*.25;}
 c=mix(c,vec3(0.,.94,1.),(1.-smoothstep(0.,fwidth(alat)*1.5,abs(alat-1.09)))*.9);
 // graticule
 float grid=max(ln(lon/6.2832*24.,1.),ln(lat/3.1416*12.,1.))*.16;
 c=mix(c,vec3(.6,.65,.7),grid);
 // halftone heat
 vec3 hc=vec3(0.);float hot=0.;
 for(int i=0;i<4;i++){float d=1.-dot(p,uHot[i]);float k=uHotA[i]*exp(-d/.012);hot+=k;hc+=uHotC[i]*k;}
 hc/=max(hot,.001);hot=clamp(hot,0.,1.);
 float rd=4.6*sqrt(hot);float dt=1.-smoothstep(rd-.8,rd+.4,cd);
 float shade=.55+.45*v.z;c*=shade;
 c+=lights*(.9+.3*sin(uT*3.+px.x));
 c=mix(c,hc,dt*(.55+.45*shade));
 o=vec4(c,1.);
}`;
  const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
  const sph = (lon, lat) => [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
  const HOTS = [[sph(52 * D2R, .24), [1, .18, .32], 1], [sph(0, 0), [.83, 1, .16], .75], [sph(180 * D2R, 0), [0, .94, 1], .8], [sph(118 * D2R, .32), [1, .55, .2], .45]];
  const LM = [[0, 0, '000', 'MEGASTRUCTURE', 'THE SPIRE 1.6 KM'], [52, .24, '052', 'INDUSTRY', 'FOUNDRY REACH'], [118, .32, '118', 'DISTRICT', 'OLD TOWN 1.1 M'],
    [180, 0, '180', 'SPACEPORT', 'ANTIPODE PORT'], [236, -.35, '236', 'UTILITY', 'RESERVOIRS'], [300, -.42, '300', 'HEAT SINK', 'RADIATORS 9.4 GW']].map(l => ({ p: sph(l[0] * D2R, l[1]), k: l[2], h: l[3], s: l[4] }));
  function toView(p, rot) { const ca = Math.cos(rot), sa = Math.sin(rot), x1 = p[0] * ca + p[2] * sa, z1 = -p[0] * sa + p[2] * ca, y1 = p[1], ct = Math.cos(TILT), st = Math.sin(TILT); return [x1, y1 * ct - z1 * st, y1 * st + z1 * ct]; }

  function MoonScan(canvas, o) {
    o = o || {};
    const ctx = canvas.getContext('2d'); if (!ctx) return null;
    const gc = document.createElement('canvas'), gl = gc.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['uSize', 'uT', 'uRot', 'uTilt', 'uScale', 'uBuild', 'uHot', 'uHotC', 'uHotA'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const st = { build: o.build === false ? 1 : 0, buildTo: o.build === false ? 1 : 0, hover: 0, hoverTo: 0 };
    let raf = 0, alive = true, visible = true, last = 0, t = 0, card = -1, cardT = 0;
    function draw(now) {
      const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
      if (!still.matches) t += dt;
      st.build += Math.sign(st.buildTo - st.build) * Math.min(Math.abs(st.buildTo - st.build), dt / .9);
      st.hover += Math.sign(st.hoverTo - st.hover) * Math.min(Math.abs(st.hoverTo - st.hover), dt / .3);
      const dpr = Math.min(devicePixelRatio || 1, 2), S = Math.round(canvas.clientWidth * dpr);
      if (!S) return;
      if (canvas.width !== S) { canvas.width = canvas.height = S; }
      if (gc.width !== S) { gc.width = gc.height = S; gl.viewport(0, 0, S, S); }
      const R = S * .4, scale = R / 350, cx = S / 2, cy = S / 2;
      const rot = -Math.PI / 2 + t * (2 * Math.PI / 75) - .6, trainLon = (t * .11) % (2 * Math.PI);
      gl.uniform2f(U.uSize, S, S); gl.uniform1f(U.uT, t); gl.uniform1f(U.uRot, rot); gl.uniform1f(U.uTilt, TILT); gl.uniform1f(U.uScale, scale); gl.uniform1f(U.uBuild, st.build);
      gl.uniform3fv(U.uHot, HOTS.flatMap(h => h[0])); gl.uniform3fv(U.uHotC, HOTS.flatMap(h => h[1])); gl.uniform1fv(U.uHotA, HOTS.map(h => h[2]));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      ctx.clearRect(0, 0, S, S); ctx.drawImage(gc, 0, 0);
      if (st.build < .05) return;
      const scr = v => [cx + v[0] * R, cy - v[1] * R];
      ctx.globalAlpha = Math.min(1, st.build * 1.4);
      // the Line
      const pts = []; for (let d = 0; d <= 360; d += 3) { const v = toView(sph(d * D2R, 0), rot); pts.push([...scr(v), v[2]]); }
      const path = front => { ctx.beginPath(); let pn = false; pts.forEach(p => { if ((p[2] >= 0) === front) { pn ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pn = true; } else pn = false; }); };
      ctx.setLineDash([3 * dpr, 4 * dpr]); path(false); ctx.strokeStyle = 'rgba(212,255,42,.25)'; ctx.lineWidth = dpr; ctx.stroke(); ctx.setLineDash([]);
      path(true); ctx.strokeStyle = '#000'; ctx.lineWidth = 4 * dpr; ctx.stroke();
      path(true); ctx.strokeStyle = ACID; ctx.lineWidth = 1.6 * dpr; ctx.stroke();
      // consist
      const tv = []; for (let k = 0; k <= 8; k++) tv.push(toView(sph(trainLon - k * .015, 0), rot));
      if (tv[0][2] > 0) { ctx.beginPath(); tv.forEach((v, i) => { const [x, y] = scr(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * dpr; ctx.stroke(); }
      // hover: one headliner at a time, for the landmark facing us most
      if (st.hover > .01) {
        let best = -1, bz = .3; LM.forEach((l, i) => { const z = toView(l.p, rot)[2]; if (z > bz) { bz = z; best = i; } });
        if (best !== card) { card = best; cardT = now; }
        if (card >= 0) {
          const l = LM[card], [ax, ay] = scr(toView(l.p, rot)), w = Math.min(1, (now - cardT) / 350) * st.hover;
          const u = S / 240, ox = 10 * u, oy = 12 * u, bw = 150 * u * w;
          ctx.save(); ctx.globalAlpha = st.hover;
          ctx.strokeStyle = INK; ctx.lineWidth = u; ctx.beginPath(); ctx.moveTo(ox + 20 * u, oy + 32 * u); ctx.lineTo(ox + 20 * u, ay); ctx.lineTo(ax, ay); ctx.stroke();
          ctx.fillStyle = INK; ctx.fillRect(ax - 4 * u, ay - 4 * u, 8 * u, 8 * u);
          ctx.beginPath(); ctx.rect(ox, oy - 2, bw, 40 * u); ctx.clip();
          ctx.fillStyle = RED; ctx.fillRect(ox, oy, 150 * u, 14 * u); ctx.fillRect(ox + 30 * u, oy + 12 * u, 120 * u, 18 * u);
          ctx.fillStyle = INK; ctx.font = `700 ${8 * u}px Silkscreen, "M PLUS 1 Code", monospace`; ctx.textBaseline = 'middle';
          ctx.fillText(l.h, ox + 3 * u, oy + 7.5 * u); ctx.textAlign = 'right'; ctx.fillText(l.k, ox + 147 * u, oy + 7.5 * u); ctx.textAlign = 'left';
          ctx.font = `700 ${7 * u}px "M PLUS 1 Code", monospace`; ctx.fillText(l.s, ox + 34 * u, oy + 21 * u);
          ctx.restore();
        }
        ctx.save(); ctx.globalAlpha = st.hover; ctx.fillStyle = ACID; const u = S / 240; ctx.fillRect(S - 104 * u, S - 24 * u, 92 * u, 13 * u);
        ctx.fillStyle = '#000'; ctx.font = `700 ${7.5 * u}px "M PLUS 1 Code", monospace`; ctx.textBaseline = 'middle'; ctx.fillText('ENTER ARCHIVE →', S - 100 * u, S - 17.5 * u); ctx.restore();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,.14)'; for (let y = 0; y < S; y += 3 * dpr) ctx.fillRect(0, y, S, dpr);
    }
    function loop(now) { raf = 0; if (!alive) return; if (visible && !document.hidden) draw(now); if (visible && !document.hidden) raf = requestAnimationFrame(loop); else last = 0; }
    const kick = () => { if (!raf && alive) raf = requestAnimationFrame(loop); };
    const el = o.hoverEl === undefined ? canvas.parentElement : o.hoverEl;
    const on = () => { st.hoverTo = 1; kick(); }, off = () => { st.hoverTo = 0; kick(); };
    if (el) { el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off); el.addEventListener('focusin', on); el.addEventListener('focusout', off); }
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }) : null;
    if (io) io.observe(canvas);
    document.addEventListener('visibilitychange', kick);
    kick();
    return {
      build(v) { st.buildTo = v ? 1 : 0; kick(); }, hover(v) { st.hoverTo = v ? 1 : 0; kick(); }, variant() { kick(); },
      get built() { return st.build; }, draw, set(b, h) { st.build = st.buildTo = b; st.hover = st.hoverTo = h; kick(); },
      destroy() { alive = false; if (io) io.disconnect(); }
    };
  }
  window.MoonScan = MoonScan;
})();
