// The patrol speeders: three open craft with a crew of four, on a swept track round the moon. Metres. Moon: x right, y up, z out of the eye.
// Local axes of a speeder: x the way it goes, y up to the sky, z to the front. y = 0 is the underside of the hull.
import * as K from './kit.js';import {ground} from './train.js';
const {T,V,PI,TAU,ex,c,b,lns,ln,grp,inst,mat,put}=K,Q=PI/4;
export const ZP=430,RM=11150,SPEED=120/3.6,LAPS=TAU*RM/SPEED,FLEET=3,HOVER=1.1,BUMP=.7;    // one lap in 35 minutes
// where the hips of the four robots are: [x, z, floor, pose file in a/, 1 = looks to the other side]. The front one on the far side drives
export const SEATS=[[1.3,-.74,.42,'drive'],[1.3,.74,.42,'ride',1],[-.4,-.74,.74,'ride'],[-.4,.74,.74,'ride',1]];
const box=new T.BoxGeometry(1,1,1),bag=()=>({b:[],w:[],y:[],k:[],d:[]}),B=(L,m,x,y,z,w,h,d,rz=0,rx=0,ry=0)=>L[m].push(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(w,h,d))),flush=L=>{for(const m in L)inst(box,L[m],m)};
const decal=(w,h,m,fn,px=512)=>{const cv=document.createElement('canvas');cv.width=px;cv.height=Math.round(px*h/w);const g=cv.getContext('2d');g.scale(px/w,px/w);g.translate(w/2,h/2);fn(g);const e=new T.Mesh(new T.PlaneGeometry(w,h),mat(m,{map:new T.CanvasTexture(cv),soft:2}));put.parent().add(e);return e};
const word=(g,t,x,y,h,f='900 100px J',w=0)=>{g.save();g.font=f;g.textAlign='center';g.textBaseline='middle';const s=h/100,l=g.measureText(t).width*s;g.translate(x,y);g.scale(w&&l>w?s*w/l:s,s);g.fillText(t,0,4);g.restore()};
const both=(z,fn)=>{for(const q of[-1,1]){const D=fn();for(const e of[].concat(D)){e.position.z=q*z;if(q<0){e.rotation.y=PI}}}};
const LOGO=['M120,0L182,0L182,28L142,28ZM0,78L130,78L130,86L64.4,170L13.6,170L54.2,118L0,118Z','M104,40L182,40L182,170L142,170L142,66L104,66ZM194,58L239.3,0L336,0L336,40L258.8,40L194,123ZM228.9,97.8L254.2,65.4L336,170L285.2,170Z'];
const logo=(w,i,m)=>decal(w,w/2,m,g=>{const k=w/336;g.scale(k,k);g.translate(-168,-85);g.fill(new Path2D(LOGO[i]))});
const oct=(a,d,k)=>[[-a+k,-d],[a-k,-d],[a,-d+k],[a,d-k],[a-k,d],[-a+k,d],[-a,d-k],[-a,-d+k]];
// upright block with cut corners, open from end to end if h2 is given
const post=(P,h,y,m,hole)=>ex(P,h,0,y,0,m,{rx:-PI/2,holes:hole?[hole]:[]});

// ---- one speeder. crew = robots in the seats
export function speeder(no=1,{crew=true}={}){const X={vanes:[],jets:[]};const L=bag();
 // hull: a flat raft of three slabs that slide over each other, like the head of the train
 const slab=(P,w,m,z=0)=>ex(P,w,0,0,z-w/2,m);
 slab([[-3.9,.1],[-3.5,-.14],[3.0,-.14],[4.1,.34],[4.1,.5],[-3.9,.5]],2.5,'d');
 slab([[-2.5,.3],[2.7,.3],[2.7,.42],[.36,.42],[.36,.74],[-1.35,.74],[-1.35,.95],[-2.5,.95]],2.96,'b');                                    // the floor steps up for the back row
 for(let i=0;i<8;i++)B(L,'k',-2.9+i*.8,-.17,0,.3,.1,2.2);
 for(const q of[-1,1]){ex([[-2.62,.18],[-2.62,1.0],[-2.3,1.32],[-1.2,1.32],[-.68,.88],[2.2,.88],[2.62,.62],[2.62,.18],[2.35,0],[-2.4,0]],.3,0,0,q*1.66-.15,'w')
  B(L,'y',.8,.91,q*1.66,2.7,.06,.32);B(L,'k',-1.75,1.35,q*1.66,1.06,.06,.32);B(L,'b',0,.09,q*1.83,4.4,.07,.05)}
 both(1.825,()=>{const a=logo(1.26,0,'k'),d=logo(1.26,1,'y'),n=decal(1.3,.9,'k',g=>word(g,'0'+no,0,0,1.02,'900 100px A',1.25));a.position.set(.85,.5,0);d.position.set(.85,.5,0);n.position.set(-1.72,.72,0);return[a,d,n]});
 // nose: long blunt slab, one slit, one round lamp
 grp(()=>{slab([[2.75,.2],[2.75,.96],[3.5,1.16],[4.65,1.0],[5.35,.62],[5.35,.44],[4.7,.02],[3.4,-.06]],1.9,'w');slab([[3.0,-.02],[3.0,1.3],[3.35,1.38],[4.15,1.22],[4.15,-.02]],1.1,'b');slab([[4.1,.66],[5.42,.66],[5.42,.8],[4.1,.8]],2.0,'k');
 {const l=c(5.08,.24,0,.24,.34,'y',{ax:'x',seg:32});l.rotation.z=-PI/2-.68;const m=c(5.14,.2,0,.15,.36,'k',{ax:'x',seg:32});m.rotation.z=-PI/2-.68}
 for(const q of[-1,1])for(let i=0;i<4;i++)B(L,'k',2.75+i*.22,.5,q*.96,.1,.5,.04);},{x:-.4});
 // the four towers. Open at the top and at the bottom: gas to the sky presses the craft on the moon, gas to the ground lifts it over a hill
 for(const[x,q,h]of[[3.28,-1,1.5],[3.28,1,1.5],[-3.28,-1,2.05],[-3.28,1,2.05]])grp(()=>{const I=bag(),a=.66,d=.56,t=.42;
  post(oct(a,d,.2),h,-.35,'k',oct(t,t-.08,.12).reverse());post(oct(a+.07,d+.07,.22),.16,h-.45,'w',oct(t,t-.08,.12).reverse());post(oct(a+.03,d+.03,.2),.12,-.38,'y',oct(t,t-.08,.12).reverse());
  for(let i=0;i<4;i++)B(I,'w',-.36+i*.24,h*.5-.22,q*(d+.02),.09,h*.52,.05);B(I,'y',0,h-.62,q*(d+.02),.72,.08,.05);
  for(const y of[h-.42,-.22])for(let i=0;i<3;i++){const g=b(-.24+i*.24,y,0,.03,.2,.64,'y');X.vanes.push(g)}
  flush(I);X.jets.push([x,h-.2,q])},{x,z:q*1.98,y:.1}).rotation.x=q*.13;
 for(const x of[3.28,-3.28]){B(L,'b',x,.28,0,.7,.42,3.0);B(L,'w',x,.28,0,.74,.12,3.02)}
 // seats: a bench, and behind it two posts with a yellow clamp. The clamp holds the coffin and the coffin holds the robot
 SEATS.forEach(([x,z,y,k])=>{B(L,'w',x,y+.41,z,.46,.1,.6);B(L,'b',x,y+.18,z,.32,.36,.4);for(const q of[-1,1]){B(L,'w',x-.44,y+.66,z+q*.3,.16,1.32,.1);B(L,'y',x-.38,y+.95,z+q*.19,.14,.3,.13)}B(L,'w',x-.5,y+.4,z,.06,.34,.6);B(L,'k',x-.44,y+1.35,z,.2,.08,.72);
  if(k==='drive'){for(const q of[-1,1]){B(L,'k',x+.47,y+.5,z+q*.25,.05,.62,.05);B(L,'y',x+.47,y+.88,z+q*.25,.06,.2,.06)}B(L,'b',x+.86,y+.3,z,.12,.6,.7);B(L,'k',x+.82,y+.72,z,.06,.34,.66,.5)}});
 B(L,'b',2.1,.75,.74,.1,.7,.7);B(L,'k',2.05,1.12,.74,.06,.36,.72,.4);B(L,'w',.42,.95,0,.14,.5,2.2);B(L,'k',.42,1.23,0,.2,.08,2.3);
 // stern: two gas tanks across the hull, a bellows, one square nozzle, and the sign slab that says who they are
 for(const x of[-2.0,-2.62])c(x,.96+(x<-2.3?-.08:.25),0,.34,2.3,'y',{ax:'z',seg:32});for(const x of[-2.0,-2.62])for(const z of[-.7,.7])c(x,.96+(x<-2.3?-.08:.25),z,.36,.1,'k',{ax:'z',seg:32});
 for(let i=0;i<4;i++)B(L,i%2?'k':'d',-3.9-i*.13,.42,0,.13,i%2?.62:.8,i%2?1.2:1.4);ex([[-.5,.0],[.5,.0],[.72,.42],[.72,.6],[-.72,.6],[-.72,.42]],.5,-4.9,.1,0,'w',{ry:PI/2});B(L,'k',-4.92,.45,0,.05,.34,1.1);
 ex([[-3.95,.5],[-2.95,.5],[-2.95,3.75],[-3.28,4.1],[-3.95,4.1]],.2,0,0,-.1,'y');B(L,'k',-3.45,1.2,0,1.1,.1,.26);
 both(.108,()=>{const s=decal(1,3,'k',g=>{word(g,'巡',0,-1.02,.8);word(g,'回',0,-.18,.8);g.fillRect(-.38,.33,.76,.05);word(g,'0'+no,0,.86,.72,'900 100px A',.8)});s.position.set(-3.46,2.55,0);return s});
 B(L,'k',-3.26,4.2,0,.05,.5,.05);B(L,'w',-3.26,4.46,0,.12,.1,.12);
 flush(L);
 if(crew){const A={};SEATS.forEach(([x,z,y,k,o])=>(A[k]??=[]).push([x,z,y,o]));for(const p in A)K.riders(A[p],p);}
 return X}

// ---- the track, the marks along it, the eight gates and the speeders on it. clock in real seconds
export function patrol(M,{ride=true,start=0}={}){const X={cars:[],start};
 const N=2880,W=5,g=ground(M,[ZP-34,ZP-12,ZP+12,ZP+34],N),mx=g.map((_,i)=>{let m=0;for(let k=-W;k<=W;k++)m=Math.max(m,g[(i+k+N)%N]);return m}),h=mx.map((_,i)=>{let s=0,w=0;for(let k=-W;k<=W;k++){const q=W+1-Math.abs(k);s+=mx[(i+k+N)%N]*q;w+=q}return s/w+.4});
 // height of the track at an angle, smooth between the measured points
 const rad=X.rad=th=>{const u=((th/TAU*N)%N+N)%N,i=Math.floor(u),t=u-i,p=k=>h[(i+k+N)%N],a=p(-1),d=p(0),e=p(1),f=p(2);return d+.5*t*(e-a+t*(2*a-5*d+4*e-f+t*(3*(d-e)+f-a)))};
 X.near=grp(()=>{track(rad,X)});
 {const A=[];for(let i=0;i<720;i++)if(i%2){const p=k=>{const a=k/720*TAU,r=rad(a)+30;return[r*Math.sin(a),r*Math.cos(a),ZP]};A.push([p(i),p(i+1)])}X.line=lns(A,1.4,'w')}
 X.rides=grp(()=>{if(ride)for(let i=0;i<FLEET;i++){let s;const G=grp(()=>{s=speeder(i+1)});G.matrixAutoUpdate=true;X.cars.push(Object.assign(s,{g:G}))}});
 X.update=t=>{X.field((t+X.start)*SPEED);for(let i=0;i<FLEET;i++){const T0=t+X.start,s=T0*SPEED,th=(s/RM+i*TAU/FLEET)%TAU,e=.0005,r=rad(th)+HOVER+BUMP*.12*Math.sin(T0*1.7+i),sl=Math.atan((rad(th+e)-rad(th-e))/(2*e*RM)),sway=1.6*Math.sin(T0*.31+i*2),p=[r*Math.sin(th),r*Math.cos(th),ZP+sway];if(!i){X.pos=p;X.th=th;X.slope=sl}
   const o=X.cars[i];if(!o)continue;o.g.position.set(...p);o.g.rotation.set(.05*Math.cos(T0*.31+i*2),-.015*Math.cos(T0*.31+i*2),-th+sl+.008*Math.sin(T0*1.1),'ZYX');const v=.5*Math.sin(T0*.9+i);o.vanes.forEach(b=>b.rotation.z=v*.5)}};
 X.update(0);return X}
function track(rad,X){let sd=77;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,n=2880,at=(th,y,z)=>[(rad(th)+y)*Math.sin(th),(rad(th)+y)*Math.cos(th),ZP+z];
 // the ground beside the track: swept flat in the middle, rough on both sides, and down into the rock
 {const Z=[-60,-44,-32,-22,-14,-8.2,-7.4,7.4,8.2,13,20,30,44,62,62],m=Z.length,P=[],I=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++){const z=Z[j],a=Math.abs(z);let y=a<8?0:a<9?.7:.2+rnd()*Math.min(a-8,16)*.2-Math.max(0,z-26)*.16;if(j===0)y=-40;if(j===m-1)y=-80;const th=(i+(a>9&&j<m-2?(rnd()-.5)*.7:0))/n*TAU;P.push(...at(th,y,z+(a>9&&j<m-2&&j?(rnd()-.5)*4:0)))}
  for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const A=i*m+j,C=(i+1)%n*m+j;I.push(A,C,A+1,A+1,C,C+1)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);const e=put(g,'r',{soft:1});e.frustumCulled=false}
 const L=bag(),base=(th,z=0)=>new T.Matrix4().makeRotationZ(-th).multiply(new T.Matrix4().makeTranslation(0,rad(th),ZP+z)),one=(M4,m,x,y,z,w,h,d,rz=0,rx=0)=>L[m].push(M4.clone().multiply(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)),V(w,h,d))));
 // guide posts on both sides, one pair every 49 m, and loose stones
 for(let i=0;i<1440;i++){const m=base((i+.5)/1440*TAU);for(const q of[-1,1]){one(m,'w',0,.8,q*9.2,.5,2.4,.5);one(m,'y',0,2.1,q*9.2,.52,.3,.52)}}
 // loose stones and the joints of the track: one field of 600 m that travels with the first speeder, so a phone draws few of them
 {const F=600,S=[],J=[];for(let i=0;i<900;i++){const z=rnd()<.62?-(10+rnd()*40):10+rnd()*34;S.push({s:rnd()*F,z,y:.1,r:.16+rnd()**4*2.1,q:new T.Quaternion().setFromEuler(new T.Euler(rnd()*6,rnd()*6,rnd()*6))})}for(let i=0;i<50;i++)J.push({s:i*12,z:0,j:1});
  const eS=inst(new T.IcosahedronGeometry(1,0),S.map(()=>new T.Matrix4()),'b'),eJ=inst(box,J.map(()=>new T.Matrix4()),'d'),m=new T.Matrix4,q=new T.Quaternion;
  X.field=d=>{for(const[A,e]of[[S,eS],[J,eJ]]){let ch=0;A.forEach((o,i)=>{const n=Math.round((d-o.s)/F);if(n===o.n)return;o.n=n;ch=1;const th=(o.s+n*F)/RM,p=V(...at(th,o.j?0:.1+o.r*.2,o.z));o.j?m.compose(p,q.setFromAxisAngle(V(0,0,1),-th),V(.22,.1,14.8)):m.compose(p,o.q,V(o.r,o.r*.75,o.r));e.setMatrixAt(i,m)});if(ch)e.instanceMatrix.needsUpdate=true}};for(const e of[eS,eJ])e.raycast=()=>{}}
 // eight gates, one below each building. A slab on two cut legs, with the number of the building
 for(let k=0;k<8;k++){const m=base(k*Q);for(const q of[-1,1]){one(m,'w',0,5,q*13,5,14,3.4);one(m,'k',0,.6,q*13,5.4,1.2,3.8);one(m,'b',0,10,q*10.6,3.6,1.6,6,0,q*.75)}one(m,'w',0,13.6,0,6,4.4,33);one(m,'b',0,16.2,0,7,.9,34);one(m,'y',0,11.2,0,3,.4,20);
  const G=grp(()=>{for(const q of[-1,1]){const D=decal(12,4,'k',g=>{word(g,'巡回路',1.6,0,2.5);word(g,String(k+1),-4.3,0,4,'900 100px A')});D.position.set(q*3.05,13.6,0);D.rotation.y=q*PI/2}const E=decal(4.6,4,'k',g=>word(g,String(k+1),0,0,4.4,'900 100px A'));E.position.set(0,13.6,16.6)});G.matrixAutoUpdate=false;G.matrix.copy(m)}
 flush(L);X.posts=1440}
