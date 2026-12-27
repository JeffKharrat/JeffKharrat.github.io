// Diorama kit: rooms in metres, y up, origin in the middle of the floor. Walls that face the camera are taken away.
import * as T from '../lib/three.module.js';export {T};
export const PI=Math.PI,TAU=2*PI,V=(x,y,z)=>new T.Vector3(x,y,z);
const COL={b:[0x1a2fab,0x12279f,0x0d1f8c],d:[0x12248f,0x0c1c78,0x091663],w:[0xe9eae7,0xd9dbdf,0xc6cad6],y:[0xe0aa15,0xcf9a0e,0xb7870a],k:[0x15151c,0x0b0b0c,0x050508],r:[0x1d32a4,0x172ba0,0x11238f],g:[0x3fd28a,0x3fd28a,0x3fd28a]};
const hex=h=>V((h>>16&255)/255,(h>>8&255)/255,(h&255)/255);
// this page only shows the bare model: no drawn lines, greys with light. AL = grey of each material
export const PLAIN={value:1};let noLines=false;const AL={b:[.52,.53,.56],d:[.34,.35,.38],w:[.80,.80,.79],y:[.86,.66,.16],k:[.13,.13,.14],r:[.555,.545,.53],g:[.45,.72,.58]},al=m=>V(...AL[m||'b']);
export const RISE={value:1e9},OFF={value:.0022};let nid=1,scene,rnd,AS;
export const rand=(a=1,b)=>{rnd=(rnd*16807)%2147483647;const u=rnd/2147483647;return b===undefined?u*a:a+(b-a)*u};
export const pick=a=>a[Math.floor(rand(a.length))];
const VS=`out vec3 wp,vw; flat out float vid; out vec2 vuv; uniform float id; uniform float inst;
void main(){ vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
 p=instanceMatrix*p; vid=id+float(gl_InstanceID)*inst;
#else
 vid=id;
#endif
 vec4 e=modelViewMatrix*p; vw=e.xyz; p=modelMatrix*p; wp=p.xyz; vuv=uv; gl_Position=projectionMatrix*e; }`;
const FS=`precision highp float; in vec3 wp,vw; flat in float vid; in vec2 vuv; uniform vec3 c0,c1,c2,al; uniform float soft,plain; uniform sampler2D map; uniform float useMap,rise; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ if(wp.y>rise) discard; if(useMap>.5&&texture(map,vuv).a<.5) discard; vec3 n=normalize(cross(dFdx(vw),dFdy(vw))*mat3(viewMatrix)); vec3 a=abs(n); vec3 c=a.y>.72?c0:(a.x>a.z?c1:c2); if(a.y<=.72) c=mix(c2,c1,smoothstep(.2,.8,a.x)); if(plain>.5) c=al; o0=vec4(c,vid*4.+soft); o1=vec4(n,vw.z); }`;
const mat=(m,o={})=>{const c=COL[m||'b'];return new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:FS,side:T.DoubleSide,uniforms:{al:{value:al(m)},plain:PLAIN,c0:{value:hex(c[0])},c1:{value:hex(c[1])},c2:{value:hex(c[2])},id:{value:nid++},inst:{value:o.inst||0},soft:{value:o.soft||0},map:{value:o.map||null},useMap:{value:o.map?1:0},rise:RISE}})};
let parent;const add=(g,m,o)=>{const e=new T.Mesh(g,mat(m,o));parent.add(e);return e};
// a group; if n=[nx,nz] is given it is hidden when it stands between the camera and the room
export const grp=(fn,{x=0,y=0,z=0,ry=0,n,s=1}={})=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(s);if(n)g.userData.n=n;parent.add(g);const p=parent;parent=g;fn(g);parent=p;return g};
// ---- solids
export const b=(x,y,z,w,h,d,m,ry=0,rz=0,rx=0)=>{const e=add(new T.BoxGeometry(w,h,d),m);e.position.set(x,y+h/2,z);e.rotation.set(rx,ry,rz,'YXZ');return e};
export const c=(x,y,z,r,h,m,{r2=r,seg=48,ax='y',open=false,a0=0,a=TAU}={})=>{const e=add(new T.CylinderGeometry(r2,r,h,seg,1,open,a0,a),m);if(ax==='y')e.position.set(x,y+h/2,z);else{e.position.set(x,y,z);ax==='x'?e.rotation.z=PI/2:e.rotation.x=PI/2}return e};
export const s=(x,y,z,r,m,o={})=>{const e=add(new T.SphereGeometry(r,40,24,o.p0||0,o.p??TAU,o.t0||0,o.t??PI),m);e.position.set(x,y,z);if(o.sy)e.scale.y=o.sy;return e};
export const tor=(x,y,z,R,r,m,ax='y',a=TAU,rot=0)=>{const e=add(new T.TorusGeometry(R,r,24,96,a),m);e.position.set(x,y,z);ax==='y'?e.rotation.x=PI/2:ax==='x'?e.rotation.y=PI/2:0;if(rot)e.rotateZ(rot);return e};
// flat outline [[x,y],..] pushed out by depth d along z, holes optional
export const ex=(P,d,x,y,z,m,{ry=0,rx=0,holes=[]}={})=>{const S=new T.Shape(P.map(p=>new T.Vector2(...p)));holes.forEach(h=>S.holes.push(new T.Path(h.map(p=>new T.Vector2(...p)))));const e=add(new T.ExtrudeGeometry(S,{depth:d,bevelEnabled:false}),m);e.position.set(x,y,z);e.rotation.set(rx,ry,0,'YXZ');return e};
// closed profile [[r,y],..] turned round the y axis from a0 over a, with white cut faces
export const rev=(P,m,{x=0,y=0,z=0,a0=0,a=TAU,cut='w',seg=96,ax='y'}={})=>grp(g=>{const pos=[],idx=[],n=P.length,N=Math.max(3,Math.ceil(seg*a/TAU));for(let i=0;i<=N;i++){const t=a0+a*i/N;P.forEach(p=>pos.push(p[0]*Math.sin(t),p[1],p[0]*Math.cos(t)))}for(let i=0;i<N;i++)for(let j=0;j<n;j++){const k=(j+1)%n,A=i*n+j,B=i*n+k;idx.push(A,B,B+n,A,B+n,A+n)}const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));q.setIndex(idx);add(q,m);if(a<TAU-.01&&cut)for(const t of[a0,a0+a]){const e=add(new T.ShapeGeometry(new T.Shape(P.map(p=>new T.Vector2(...p)))),cut);e.rotation.y=t-PI/2}if(ax==='z')g.rotation.x=PI/2;if(ax==='x')g.rotation.z=-PI/2},{x,y,z});
export const pipe=(P,r,m)=>{const q=P.map(p=>V(...p));for(let i=0;i<q.length-1;i++){const d=q[i+1].clone().sub(q[i]),L=d.length();if(L<1e-6)continue;const e=add(new T.CylinderGeometry(r,r,L,32),m);e.position.copy(q[i]).addScaledVector(d,.5);e.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());if(i)add(new T.SphereGeometry(r*1.02,28,18),m).position.copy(q[i])}};
export const beam=(A,B,t,m)=>{const a=V(...A),d=V(...B).sub(a),L=d.length();const e=add(new T.BoxGeometry(t,L,t),m);e.position.copy(a).addScaledVector(d,.5);e.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return e};
// ---- drawn lines (w in sheet pixels)
export const ln=(P,w=1.5,m='w')=>lns(P.slice(1).map((p,i)=>[P[i],p]),w,m);
// real = the line stands for a thin part (rail, rope, brace), so the bare model keeps it
export const lns=(L,w=1.5,m='w',real=0)=>{if(noLines&&!real)return null;const A=[],B=[],S=[],I=[];L.forEach(([p,q],i)=>{for(const[e,s]of[[0,1],[0,-1],[1,1],[1,-1]]){A.push(...(e?q:p));B.push(...(e?p:q));S.push(e?-s:s,0)}const k=i*4;I.push(k,k+1,k+2,k+2,k+1,k+3)});const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(A,3));g.setAttribute('oth',new T.Float32BufferAttribute(B,3));g.setAttribute('uv',new T.Float32BufferAttribute(S,2));g.setIndex(I);const c=hex(COL[m][0]);
 const e=new T.Mesh(g,new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:{al:{value:al(m)},plain:PLAIN,c:{value:c},w:{value:w},res:RES,px:PX,off:OFF,rise:RISE},vertexShader:`in vec3 oth;uniform float w,px,off;uniform vec2 res;out float vz;out float wy;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vz=m.z;wy=(modelMatrix*vec4(position,1.)).y;vec4 a=projectionMatrix*m,b=projectionMatrix*modelViewMatrix*vec4(oth,1.);vec2 d=(b.xy/b.w-a.xy/a.w)*res;d=length(d)>0.?normalize(d):vec2(1,0);a.xy+=vec2(-d.y,d.x)*uv.x*w*px/res*a.w;a.z-=off*a.w;gl_Position=a;}`,fragmentShader:`precision highp float;in float vz;in float wy;uniform float rise,plain;uniform vec3 c,al;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){if(wy>rise)discard;o0=vec4(plain>.5?al*.8:c,-1.);o1=vec4(0,1,0,vz);}`}));e.frustumCulled=false;if(!real)e.userData.pl=0;parent.add(e);return e};
const RES={value:new T.Vector2(1,1)},PX={value:1};
export const grid=(x0,z0,x1,z1,st,y=.01,w=.8,sz=st)=>{const L=[];for(let x=x0;x<=x1+1e-6;x+=st)L.push([[x,y,z0],[x,y,z1]]);for(let z=z0;z<=z1+1e-6;z+=sz)L.push([[x0,y,z],[x1,y,z]]);lns(L,w)};
export const ring=(x,y,z,r,w=1.5,m='w',a0=0,a=TAU)=>{const P=[];const n=Math.ceil(64*a/TAU)+1;for(let i=0;i<=n;i++){const t=a0+a*i/n;P.push([x+r*Math.sin(t),y,z+r*Math.cos(t)])}ln(P,w,m)};
export const arrow=(A,B,w=3,m='y')=>{const a=V(...A),b=V(...B),d=b.clone().sub(a).normalize(),L=a.distanceTo(b),e=add(new T.ConeGeometry(L*.11,L*.24,20),m);e.position.copy(b).addScaledVector(d,-L*.12);e.quaternion.setFromUnitVectors(V(0,1,0),d);ln([A,[...b.clone().addScaledVector(d,-L*.2)]],w,m)};
// ---- words and pictures on a flat plate
export const txt=(t,x,y,z,h,{ry=0,rx=0,m='w',f='900 200px J'}={})=>{const cv=document.createElement('canvas'),q=cv.getContext('2d');q.font=f;const w=Math.ceil(q.measureText(t).width)+20;cv.width=w;cv.height=260;q.font=f;q.textBaseline='middle';q.fillText(t,10,138);const map=new T.CanvasTexture(cv);const e=add(new T.PlaneGeometry(h*w/200,h*1.3),m,{map,soft:2});e.position.set(x,y,z);e.rotation.set(rx,ry,0,'YXZ');if(!rx)e.userData.n=[-Math.sin(ry),-Math.cos(ry)];return e};
// ---- models
const G={};export const need=async n=>Object.assign(AS,await(await fetch(BASE+'a/'+n+'.json',{cache:'no-cache'})).json());
const raw=t=>{const r=atob(t),q=new Uint8Array(r.length);for(let i=0;i<r.length;i++)q[i]=r.charCodeAt(i);return q.buffer};
const geo=n=>{if(G[n])return G[n];const A=AS[n];if(!A)throw{need:n.replace(/^r_|\d$/g,'')};const g=new T.BufferGeometry,q=new Int16Array(raw(A[0])),P=new Float32Array(q.length);for(let i=0;i<q.length;i++)P[i]=q[i]*A[2];g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(new T.BufferAttribute(new(A[3]===2?Uint16Array:Uint32Array)(raw(A[1])),1));g.userData.keep=1;return G[n]=g};
const inst=(g,M,m,soft=0)=>{if(!M.length)return;const e=new T.InstancedMesh(g,mat(m,{inst:1,soft}),M.length);nid+=M.length;M.forEach((q,i)=>e.setMatrixAt(i,q));e.frustumCulled=false;parent.add(e);return e};
const mx=(x,y,z,ry=0,k=1,rx=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(k,k,k));
// boxes [[x,y,z,w,h,d,ry]]
export const bs=(L,m)=>inst(new T.BoxGeometry(1,1,1),L.map(([x,y,z,w,h,d,ry=0])=>new T.Matrix4().compose(V(x,y+h/2,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),V(w,h,d))),m);
export const cs=(L,m,seg=24)=>inst(new T.CylinderGeometry(1,1,1,seg),L.map(([x,y,z,r,h,ax])=>new T.Matrix4().compose(V(x,ax?y:y+h/2,z),new T.Quaternion().setFromEuler(new T.Euler(ax==='z'?PI/2:0,0,ax==='x'?PI/2:0)),V(r,h,r))),m);
export const ss=(L,m)=>inst(new T.SphereGeometry(1,18,12),L.map(([x,y,z,r])=>mx(x,y,z,0,r)),m);
// coffins, real 2.1 m outline: [x,y,z,ry,rx,rz], h = height; the face plate is dark
export const outline=[[0,0]];export const cof=(L,h=2.1,m='w',face=true)=>{const k=h/2.09,M=L.map(([x,y,z,ry=0,rx=0,rz=0])=>mx(x,y,z,ry,k,rx,rz));inst(geo('cof'),M,m,1);if(face){const f=new T.BoxGeometry(.15,.2,.05);f.translate(0,1.83,.105);inst(f,M,m==='k'?'y':'k');const q=new T.BoxGeometry(.05,1.35,.05);q.translate(0,.85,.17);inst(q,M,m==='w'?'b':'k')}};
// every figure is Jeff's lowpoly Karatto, always with the coffin on its back. Three colours: 0 shell, 1 amber, 2 black parts.
// a list of figures stands in quiet poses without weapons. The fifth value picks a pose: 1 = sit, or its name (stand sit drive ride carry work point rail kneel oath stroll asleep)
const COLS=['w','y','d'];
export const ppl=(L,m='w')=>{const A={};L.forEach(([x,z,ry=rand(TAU),y=0,s],i)=>(A[s===1?'sit':s||['stand','oath','stroll','asleep'][i%4]]??=[]).push(mx(x,y,z,ry)));for(const k in A)for(const g of[0,1,2])inst(geo(`r_${k}${g}`),A[k],g?(m==='y'&&g===1?'k':COLS[g]):m,2);if(A.carry){const c=new T.BoxGeometry(.38,.3,.3);c.translate(0,1.1,.4);inst(c,A.carry,'y')}};
// seated crew that looks along +x: L = [x, z, height of the floor, 1 = mirrored]
export const riders=(L,pose,m='w')=>{for(const g of[0,1,2])inst(geo(`r_${pose}${g}`),L.map(([x,z,y,o])=>mx(x,y,z,PI/2).multiply(new T.Matrix4().makeScale(o?-1:1,1,1))),g?g>1?'d':'y':m,2)};
export const bot=(x,z,ry=0,pose='sentry',y=0,k=1)=>{for(const g of[0,1,2])inst(geo(`r_${pose}${g}`),[mx(x,y,z,ry,k)],COLS[g],2)};
// ---- furniture
export const desk=(x,z,ry=0,{y=0,w=1.8,scr=1,chair=1,m='b',man=0}={})=>grp(()=>{b(0,.7,0,w,.06,.8,'w');b(-w/2+.06,0,0,.08,.7,.7,m);b(w/2-.06,0,0,.08,.7,.7,m);for(let i=0;i<scr;i++){const X=(i-(scr-1)/2)*.62;b(X,.86,-.22,.56,.38,.04,'k');b(X,.76,-.22,.08,.1,.06,m)}if(chair){b(0,.42,.75,.5,.07,.5,'y');b(0,.49,.98,.5,.55,.06,'y');c(0,0,.75,.05,.42,'w');}if(man)ppl([[0,.78,PI,0,1]])},{x,y,z,ry});
export const stair=(x,y,z,w,rise,run,ry=0,m='b',n=Math.max(3,Math.round(rise/.2)))=>grp(()=>{for(let i=0;i<n;i++)b(0,0,run*(i+.5)/n,w,rise*(i+1)/n,run/n,m)},{x,y,z,ry});
export const rail=(P,h=1.05,m='w',st=1.6)=>{const L=[];for(let i=0;i<P.length-1;i++){const[a,q]=[P[i],P[i+1]],d=Math.hypot(q[0]-a[0],q[1]-a[1],q[2]-a[2]),n=Math.max(1,Math.round(d/st));for(let j=0;j<=n;j++){const u=j/n,p=a.map((v,k)=>v+(q[k]-v)*u);L.push([p,[p[0],p[1]+h,p[2]]])}for(const f of[1,.5])L.push([[a[0],a[1]+h*f,a[2]],[q[0],q[1]+h*f,q[2]]])}lns(L,1.3,m,1)};
export const ladder=(x,y,z,h,ry=0,w=.5)=>grp(()=>{const L=[[[-w/2,0,0],[-w/2,h,0]],[[w/2,0,0],[w/2,h,0]]];for(let q=.3;q<h;q+=Math.max(.3,h/60))L.push([[-w/2,q,0],[w/2,q,0]]);lns(L,1.4,'w',1)},{x,y,z,ry});
export const cont=(x,y,z,l=6,h=2.6,w=2.4,ry=0,m='b')=>grp(()=>{b(0,0,0,l,h,w,m);const L=[];const n=Math.round(l/.6);for(let i=1;i<n;i++)for(const s of[-1,1])L.push([[-l/2+l*i/n,.15*h,s*(w/2+.01)],[-l/2+l*i/n,.85*h,s*(w/2+.01)]]);lns(L,.9,m==='b'||m==='d'?'w':'d')},{x,y,z,ry});
export const truss=(A,B,t=1,m='b',w=1.2)=>{const a=V(...A),q=V(...B),d=q.clone().sub(a),L=d.length();d.normalize();const u=Math.abs(d.y)>.9?V(1,0,0):V(0,1,0),r=d.clone().cross(u).normalize(),v=r.clone().cross(d).normalize(),n=Math.max(2,Math.round(L/t/1.1));const C=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>r.clone().multiplyScalar(i*t/2).addScaledVector(v,j*t/2)),P=(k,j)=>a.clone().addScaledVector(d,L*k/n).add(C[j]),X=[];C.forEach(o=>beam([...a.clone().add(o)],[...q.clone().add(o)],t*.1,m==='b'?'w':m));for(let k=0;k<n;k++)for(let j=0;j<4;j++){const i=(j+1)%4;X.push([[...P(k,j)],[...P(k+1,i)]],[[...P(k,j)],[...P(k,i)]])}lns(X,w,m==='b'?'w':m);
 const Q=X.map(([p,o])=>{const s=V(...p),e=V(...o).sub(s),l=e.length();return new T.Matrix4().compose(s.addScaledVector(e,.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),e.normalize()),V(t*.05,l,t*.05))});const g=inst(new T.BoxGeometry(1,1,1),Q,m==='b'?'w':m);if(g){g.userData.pl=1;g.userData.nofit=1;g.visible=!!PLAIN.value}};
// bridge crane over a hall: rails along x at z=±span/2
export const crane=(x,h,span,len,{hook=.5,load,m='y',t=1}={})=>{for(const q of[-1,1])b(0,h-.4*t,q*span/2,len,.4*t,.5*t,'w');b(x-.8*t,h,0,.5*t,.9*t,span,m);b(x+.8*t,h,0,.5*t,.9*t,span,m);const z=span*(hook-.5);b(x,h+.9*t,z,2.4*t,.8*t,1.6*t,'w');if(load!=null){lns([[[x,h,z],[x,load,z]]],2,'y',1);b(x,load-.2*t,z,.9*t,.4*t,.5*t,'y')}};
export const tree=(x,z,h=6,y=0)=>{c(x,y,z,h*.03,h*.5,'w',{seg:8});for(let i=0;i<4;i++){const e=add(new T.IcosahedronGeometry(h*rand(.16,.26),1),'b');e.position.set(x+rand(-.17,.17)*h,y+h*rand(.5,.85),z+rand(-.17,.17)*h)}};
export const rock=(x,y,z,r,m='w')=>{const e=add(new T.IcosahedronGeometry(r,0),m);e.position.set(x,y,z);e.rotation.set(rand(6),rand(6),rand(6));e.scale.set(1,rand(.6,1),rand(.7,1.1));return e};
export const rocks=(L,m='w')=>inst(new T.IcosahedronGeometry(1,0),L.map(([x,y,z,r])=>mx(x,y,z,rand(6),r,rand(6),rand(6))),m);
export const screen=(x,y,z,w,h,ry=0,{m='k',n=5,g=0}={})=>grp(()=>{b(0,0,0,w,h,.12*Math.min(1,h/3),'w');b(0,h*.05,.07*Math.min(1,h/3)+.01,w*.96,h*.9,.02,m);const L=[];for(let i=0;i<n;i++)L.push([[-w*.42,h*(.16+.7*i/Math.max(1,n-1)),.1],[-w*.42+w*rand(.2,.8),h*(.16+.7*i/Math.max(1,n-1)),.1]]);lns(L,1.8,'y')},{x,y,z,ry});
export const door=(x,z,ry=0,w=1.2,h=2.2,y=0,m='y')=>grp(()=>{b(0,0,0,w+.24,h+.12,.1,'w');b(0,0,.04,w,h,.1,'d');b(w*.36,h*.45,.1,w*.1,h*.05,.05,m)},{x,y,z,ry});
// elevator: open frame with a yellow cabin
export const lift=(x,z,w,h,cab=.3,y=0)=>{for(const i of[-1,1])for(const j of[-1,1])b(x+i*w/2,y,z+j*w/2,w*.07,h,w*.07,'w');const L=[];for(let q=y+w;q<y+h;q+=w)L.push([[x-w/2,q,z+w/2],[x+w/2,q,z+w/2]],[[x-w/2,q,z-w/2],[x+w/2,q,z-w/2]],[[x-w/2,q,z-w/2],[x-w/2,q,z+w/2]],[[x+w/2,q,z-w/2],[x+w/2,q,z+w/2]]);lns(L,1.2,'w',1);b(x,y+(h-w)*cab,z,w*.84,w,w*.84,'y')};
// ---- shells. Walls carry their outside direction so the camera can remove them. on: {N:fn,S:fn,E:fn,W:fn} draws on a wall: local x along the wall, y up, z into the room
const plain=(L,H,k)=>{const n=Math.max(2,Math.round(L/(H*.62))),w=L/n;for(let i=1;i<n;i++)b(-L/2+i*w,0,H*.018,H*.035,H,H*.036,'b');b(0,H*.70,H*.03,L*.995,H*.03,H*.06,'w');b(0,H*.75,H*.02,L*.995,H*.012,H*.04,'b');const D=k==='S'?1:0;for(let i=0;i<n;i++){const x=-L/2+(i+.5)*w;if(D&&i===n-2){const h=Math.min(Math.max(2.4,H*.3),6);door(x,.03,0,h*.6,h)}else if((i*7+n)%3)b(x,H*.18,.02,w*.6,H*.4,H*.012,'d');else for(let j=0;j<5;j++)b(x,H*(.26+j*.06),.02,w*.42,H*.022,H*.016,'d')}};
export const room=(w,d,h,{t=.5,floor='b',wall='b',gr=0,on={},low={},slab=t}={})=>{const o=b(0,-slab,0,w+2*t,slab,d+2*t,floor);b(0,-slab-.001,0,w+2*t+.02,slab*.55,d+2*t+.02,'w');if(gr)grid(-w/2,-d/2,w/2,d/2,gr,.012);
 const W=(k,n,L,x,z,ry)=>{const H=h*(low[k]??1);if(!H)return;grp(()=>{b(0,0,-t/2,L,H,t,wall);b(0,H,-t/2,L,Math.max(.12,h*.012),t,'w');for(const q of[-1,1])b(q*(L/2-.03*t),0,-t/2,t*.08,H,t*1.02,'w');(on[k]||(()=>plain(L,H,k)))(L,H)},{x,z,ry,n})};
 W('N',[0,-1],w+2*t,0,-d/2,0);W('S',[0,1],w+2*t,0,d/2,PI);W('E',[1,0],d,w/2,0,-PI/2);W('W',[-1,0],d,-w/2,0,PI/2)};
export const drum=(r,h,{t=.5,floor='b',wall='b',seg=24,on,slab=t,r2=r}={})=>{c(0,-slab,0,r+t,slab,floor,{seg:96});c(0,-slab-.001,0,r+t+.02,slab*.55,'w',{seg:96});for(let i=0;i<seg;i++){const a=(i+.5)/seg*TAU,q=TAU/seg;grp(()=>{rev([[r,0],[r+t,0],[r2+t,h],[r2,h]],wall,{a0:a-q/2,a:q,cut:null});rev([[r2,h],[r2+t,h],[r2+t,h*1.012],[r2,h*1.012]],'w',{a0:a-q/2,a:q,cut:null});on&&grp(()=>on(i,r*q),{x:r*Math.sin(a),z:r*Math.cos(a),ry:a+PI})},{n:[Math.sin(a),Math.cos(a)]})}};
// ---- render
let R,rt,fs,quad,ocam;
let BASE='./';export async function init(canvas,o={}){BASE=o.base||BASE;AS=await(await fetch(BASE+'a/common.json')).json();
 R=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:!!o.keep,powerPreference:'high-performance'});R.outputColorSpace=T.LinearSRGBColorSpace;ocam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const gl=R.getContext();TY=gl.getExtension('EXT_color_buffer_float')?T.FloatType:T.HalfFloatType;cam=new T.OrthographicCamera(-1,1,1,-1,-1,1);
 quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({glslVersion:T.GLSL3,depthTest:false,uniforms:{a:{value:null},n:{value:null},px:PX,vm:{value:new T.Matrix3},pm:{value:1},pk:{value:0}},vertexShader:`void main(){gl_Position=vec4(position.xy,0,1);}`,fragmentShader:`precision highp float;uniform sampler2D a,n;uniform float px,pm,pk;uniform mat3 vm;out vec4 o;
 // the bare model: one light from the upper left, light from the sky, and darker where parts meet. pm = metres in one pixel; pk = the same for one metre of distance, when the camera has a perspective
 const vec3 BG=vec3(.150,.157,.175);
 vec3 bare(ivec2 p,ivec2 mx,vec4 A,vec4 N){if(A.a==0.)return BG+.05*(gl_FragCoord.y/float(mx.y)-.5);if(A.a<-.5)return A.rgb;vec3 e=normalize(vm*N.xyz);float P=pk>0.?max(-N.w,.01)*pk:pm;
  float occ=0.,ja=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<22;i++){float f=(float(i)+ja)/22.,r=(2.+38.*f*f)*px,t=(float(i)+ja)*2.39996;vec2 d=vec2(cos(t),sin(t))*r;ivec2 q=p+ivec2(d);if(q.x<0||q.y<0||q.x>mx.x||q.y>mx.y)continue;vec4 M=texelFetch(n,q,0);vec4 B=texelFetch(a,q,0);if(B.a==0.||B.a<-.5)continue;vec3 v=vec3(d*P,M.w-N.w);float l=length(v);occ+=max(0.,dot(e,v)/l-.12)*smoothstep(4.,1.,l/(r*P));}
  float ao=clamp(1.-occ/22.*2.6,.18,1.);float key=max(0.,dot(e,normalize(vec3(-.5,.62,.6)))),sky=.5+.5*e.y,rim=max(0.,dot(e,normalize(vec3(.8,-.1,.35))));
  vec3 c=A.rgb*(key*vec3(.88,.86,.82)+ao*(sky*vec3(.30,.32,.36)+.10+rim*vec3(.10,.11,.14)))*mix(ao,1.,.35);return pow(c,vec3(.88));}
 void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(bare(p,textureSize(a,0)-1,texelFetch(a,p,0),texelFetch(n,p,0)),1);}`}));quad.frustumCulled=false;fs=new T.Scene;fs.add(quad)}
let TY,cam,LC;const pcam=new T.PerspectiveCamera;
const drop=sc=>sc?.traverse(o=>{if(o.material)o.material.dispose();if(o.geometry&&!o.geometry.userData.keep)o.geometry.dispose()});
// a scene is made once and can be drawn from any side
// bare = the drawn lines are not even made
export function build(fn,v=0,bare=false){noLines=bare;const S=new T.Scene;scene=S;nid=1;rnd=12345;parent=S;try{fn(v)}finally{noLines=false}S.updateMatrixWorld(true);return S}
export async function make(fn,v){for(;;)try{return build(fn,v)}catch(e){if(!e||!e.need)throw e;drop(scene);await need(e.need)}}
export const free=drop;
// box around everything, and a good height of view for any side
export function bounds(S){const pts=[],q=V(0,0,0),m=new T.Matrix4,M=new T.Matrix4,bx=new T.Box3;S.traverse(o=>{if(!o.isMesh||o.userData.nofit)return;const P=o.geometry.attributes.position,st=Math.max(1,Math.floor(P.count/120));const put=(A,s)=>{for(let i=0;i<P.count;i+=s){q.fromBufferAttribute(P,i).applyMatrix4(A);bx.expandByPoint(q);pts.push(q.clone())}};if(o.isInstancedMesh){const s=Math.max(st,Math.floor(P.count/8)),k=Math.max(1,Math.floor(o.count/150));for(let i=0;i<o.count;i+=k){o.getMatrixAt(i,M);put(m.multiplyMatrices(o.matrixWorld,M),s)}}else put(o.matrixWorld,st)});const c=bx.getCenter(V(0,0,0));let rad=0;pts.forEach(p=>rad=Math.max(rad,p.distanceTo(c)));return{box:bx,c,rad,pts}}
export function fit(B,az,el,asp,pad=.06){const d=dirOf(az,el),r=V(Math.cos(az*PI/180),0,-Math.sin(az*PI/180)),u=d.clone().cross(r);let a=0,b=0;const q=V(0,0,0);B.pts.forEach(p=>{q.subVectors(p,B.c);a=Math.max(a,Math.abs(q.dot(r)));b=Math.max(b,Math.abs(q.dot(u)))});return Math.max(2*b,2*a/asp)*(1+2*pad)}
export const dirOf=(az,el)=>{const a=az*PI/180,e=el*PI/180;return V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))};
// walls between the camera and the room are taken away
export const cull=(S,az)=>{const a=az*PI/180;S.traverse(o=>{if(o.userData.n){const n=o.userData.n;let A=0;for(let p=o.parent;p;p=p.parent)A+=p.rotation.y;const X=n[0]*Math.cos(A)+n[1]*Math.sin(A),Z=-n[0]*Math.sin(A)+n[1]*Math.cos(A);o.visible=X*Math.sin(a)+Z*Math.cos(a)<.12}})};
// draw scene S. o: at (Vector3), dir, up, hh (metres from top to bottom), near, far, w,h (pixels), px (pixels per css pixel)
// only the camera, for the marks on the picture
export const aim=({at,dir,up=V(0,1,0),hh,near,far,w,h,sx=0,sy=0})=>{const ww=hh*w/h;cam.position.copy(at);cam.up.copy(up);cam.lookAt(q0.copy(at).sub(dir));cam.left=-ww/2-sx*ww;cam.right=ww/2-sx*ww;cam.top=hh/2-sy*hh;cam.bottom=-hh/2-sy*hh;cam.near=-near;cam.far=far;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);LC={ww,hh,w,h};return ww};
// fov = draw it with a perspective camera that sees the same height hh at the point `at`
export function draw(S,{at,dir,up=V(0,1,0),hh,near,far,w,h,px,sx=0,sy=0,fov=0}){if(!S.userData.pl){S.userData.pl=1;S.traverse(o=>{if(o!==S&&o.userData.pl!==undefined)o.visible=o.userData.pl===1})}const ww=aim({at,dir,up,hh,near,far,w,h,sx,sy});let eye=cam;if(fov){const k=Math.tan(fov*PI/360),D=hh/2/k;eye=pcam;pcam.fov=fov;pcam.aspect=w/h;pcam.near=Math.max(D*.02,D-near);pcam.far=D+far;pcam.position.copy(at).addScaledVector(dir,D);pcam.up.copy(up);pcam.lookAt(at);pcam.updateProjectionMatrix();pcam.updateMatrixWorld(true)}OFF.value=2*.0022*hh/(near+far);
 RES.value.set(w,h);PX.value=px;if(!rt||rt.width!==w||rt.height!==h){rt?.dispose();rt=new T.WebGLRenderTarget(w,h,{count:2,type:TY,minFilter:T.NearestFilter,magFilter:T.NearestFilter})}const cv=R.domElement;if(cv.width!==w||cv.height!==h){R.setPixelRatio(1);R.setSize(w,h,false)}R.setClearColor(0,0);R.setRenderTarget(rt);R.clear();R.render(S,eye);R.setRenderTarget(null);const U=quad.material.uniforms;U.a.value=rt.textures[0];U.n.value=rt.textures[1];U.pm.value=hh/h;U.pk.value=fov?2*Math.tan(fov*PI/360)/h:0;U.vm.value.setFromMatrix4(eye.matrixWorldInverse);R.render(fs,ocam);}
const q0=V(0,0,0);export const camera=()=>cam;
export const renderer=()=>R;
// gives back the memory of the pictures while something else runs
export const rest=()=>{rt?.dispose();rt=null};
// where a point lands, 0..1 from the left and from the top; d = distance towards the camera
export const at=(x,y,z)=>{const q=V(x,y,z).applyMatrix4(cam.matrixWorldInverse);return[(q.x-cam.left)/(cam.right-cam.left),(cam.top-q.y)/(cam.top-cam.bottom),q.z]};
const F4=new Float32Array(4),H4=new Uint16Array(4);
export const seen=(x,y,z,tol=.05)=>{const p=at(x,y,z),X=Math.floor(p[0]*LC.w),Y=Math.floor((1-p[1])*LC.h);if(X<0||Y<0||X>=LC.w||Y>=LC.h)return false;let d;if(TY===T.FloatType){R.readRenderTargetPixels(rt,X,Y,1,1,F4,undefined,1);d=F4[3]}else{R.readRenderTargetPixels(rt,X,Y,1,1,H4,undefined,1);d=T.DataUtils.fromHalfFloat(H4[3])}return d!==0&&d-p[2]<LC.hh*tol};
export const tint=(o,m)=>o.traverse(e=>{const u=e.material?.uniforms;if(!u?.c0)return;u.c0o??=[u.c0.value,u.c1.value,u.c2.value];const c=m?COL[m].map(hex):u.c0o;[u.c0.value,u.c1.value,u.c2.value]=c;u.al0??=u.al.value;u.al.value=m?al(m):u.al0});
add.parent=()=>parent;export {mat,COL,hex,add as put,inst,mx,PX as PXU};

export const ids=n=>{const a=nid;nid+=n;return a};
