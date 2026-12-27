// The loop train: one flat circle round the moon, in front of the eight surface buildings. Metres. Moon: x right, y up, z out of the eye.
// Local axes of every part: x along the way (clockwise seen from the front), y up to the sky, z to the front. y = 0 is the axle of the train.
import * as K from './kit.js';
const {T,V,PI,TAU,ex,rev,c,lns,ln,grp,inst,mat,put}=K;
export const ZT=220,DROP=46,RIDE=150,STOP=30,HOP=RIDE+STOP,LAP=8*HOP;   // seconds, true speed: one lap in 24 minutes
export const NAMES=['本社','航法塔','転送局','棺工場','港','機体庫','炉制御局','魂読所'];
const Q=PI/4,WID=[760,320,360,360,480,360,340,320],DEP=[360,260,260,240,360,240,240,280],HALL=215,FLAT=265;
const R=12.9,TOP=17,LEN=[54,34,34,66,66,34,34,40],GAP=5;
// where each car sits from the middle of the train, and what it is
export const CARS=(()=>{let x=(LEN.reduce((a,b)=>a+b)+GAP*7)/2;return['head','cab','cab','cof','cof','cab','cab','tail'].map((k,i)=>{const o={k,x:x-LEN[i]/2,l:LEN[i]};x-=LEN[i]+GAP;return o})})();
export const LONG=LEN.reduce((a,b)=>a+b)+GAP*7;
const DRUMS=CARS.flatMap(o=>o.k==='cab'?[o.x]:o.k==='cof'?[o.x+16,o.x-16]:[]);

// ---- motion. t in seconds of real time. th = angle from the top, clockwise. spin = how far the cabins have turned
const G=.0076;export const motion=(t,rad=11200)=>{const L=((t%LAP)+LAP)%LAP,k=Math.floor(L/HOP),s=L-k*HOP;let u=0,v=0,a=0,f=-PI/2;
 if(s<STOP){const e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};f=-PI/2*(e(s/7)+e((s-STOP+7)/7))}
 else{const q=(s-STOP)/RIDE,D=Q*rad;u=q-Math.sin(TAU*q)/TAU;v=D/RIDE*(1-Math.cos(TAU*q));a=D/RIDE/RIDE*TAU*Math.sin(TAU*q);f=Math.atan2(v*v/rad-G,-a);if(q<.002)f=PI;if(q>.998)f=0;f-=TAU}
 // f = direction of the feet. In a stop it goes from the front (0) through the moon (-90) to the back (-180); on the way through the sky to the front (-360)
 return{k,s,th:(k+u)*Q,v,a,feet:f,out:v*v/rad,stop:s<STOP}};

// ---- the ground: height of the rock under the circle, read from the rock itself
export function ground(M,Zs,N){const b=atob(M.P),u8=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u8[i]=b.charCodeAt(i);const q=new Int16Array(u8.buffer),n=M.rows,m=M.cols,G=new Float32Array(N);
 const at=(i,j)=>((i%n)*m+j%m)*3;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const A=at(i,j),B=at(i,j+1),D=at(i+1,j),E=at(i+1,j+1);for(const t of[[A,B,D],[B,E,D]])for(const Z of Zs){const w=[];for(let e=0;e<3;e++){const a=t[e],d=t[(e+1)%3],za=q[a+2]-Z,zb=q[d+2]-Z;if(za*zb<0){const u=za/(za-zb);w.push([q[a]+(q[d]-q[a])*u,q[a+1]+(q[d+1]-q[a+1])*u])}}
  if(w.length<2)continue;let[a,d]=w,ta=Math.atan2(...a),tb=Math.atan2(...d);if(tb-ta>PI)tb-=TAU;if(ta-tb>PI)ta-=TAU;if(ta>tb)[ta,tb]=[tb,ta];
  for(let k=Math.ceil(ta/TAU*N);k<=tb/TAU*N;k++){const h=k/N*TAU,s=Math.sin(h),o=Math.cos(h),dx=d[0]-a[0],dy=d[1]-a[1],det=o*dx-s*dy;if(Math.abs(det)<1e-6)continue;const r=(a[1]*dx-a[0]*dy)/det,g=((k%N)+N)%N;if(r>G[g])G[g]=r}}}return G}

// flat shape in (z, y) pushed d metres along x, centred
const slab=(P,d,holes=[])=>{const S=new T.Shape(P.map(p=>new T.Vector2(...p)));holes.forEach(h=>S.holes.push(new T.Path(h.map(p=>new T.Vector2(...p)))));const g=new T.ExtrudeGeometry(S,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);g.rotateY(-PI/2);return g};
const decal=(w,h,m,fn,px=512)=>{const cv=document.createElement('canvas');cv.width=px;cv.height=Math.round(px*h/w);const g=cv.getContext('2d');g.scale(px/w,px/w);g.translate(w/2,h/2);fn(g);const map=new T.CanvasTexture(cv);const e=new T.Mesh(new T.PlaneGeometry(w,h),mat(m,{map,soft:2}));put.parent().add(e);return e};
const word=(g,t,x,y,h,f='900 100px J',w=0)=>{g.save();g.font=f;g.textAlign='center';g.textBaseline='middle';const s=h/100,l=g.measureText(t).width*s;g.translate(x,y);g.scale(w&&l>w?s*w/l:s,s);g.fillText(t,0,4);g.restore()};
const coffin=()=>{const o=[[0,0],[.18,.02],[.26,.5],[.36,1.3],[.33,1.55],[.17,1.72],[.15,1.95],[.08,2.07],[0,2.09]],S=new T.Shape([...o,...o.slice(1,-1).reverse().map(p=>[-p[0],p[1]])].map(p=>new T.Vector2(...p)));const g=new T.ExtrudeGeometry(S,{depth:.3,bevelEnabled:false});g.translate(0,0,-.15);return g};

// ---- the train
export function train(M,{bot=false}={}){const X={cars:[],spin:[]},box=new T.BoxGeometry(1,1,1);
 const bag=()=>({b:[],w:[],y:[],k:[],d:[]}),B=(L,m,x,y,z,w,h,d,rz=0,rx=0,ry=0)=>L[m].push(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(w,h,d))),flush=L=>{for(const m in L)inst(box,L[m],m)};
 // a side plate: a block with cut corners and one round opening for each drum. The drums hang out below it
 const plate=(cx,l,m,z,d=3,cut=[5,5])=>{const h=l/2,r=R+.6,yb=-5,q=Math.acos(yb/r)*1,P=[[-h,yb],[-h,TOP-cut[1]],[-h+cut[1],TOP],[h-cut[0],TOP],[h,TOP-cut[0]],[h,yb]];[...cx].sort((a,b)=>b-a).forEach(x=>{for(let i=0;i<=48;i++){const a=q-2*q*i/48;P.push([x+r*Math.sin(a),r*Math.cos(a)])}});return ex(P,d,0,0,z-d/2,m)};
 // the claw that holds the rail from both sides. The rail keeps the train on the moon
 const shoe=(L,x,l=15)=>{B(L,'b',x,TOP+1.2,0,l,2.4,25);for(const q of[-1,1]){const h=l/2;ex([[-h,-.6],[h,-.6],[h,3.6],[h-4.4,8.6],[-h+1.6,8.6],[-h,7]],2.6,x,TOP+.6,q*11.7-1.3,'k');B(L,'y',x-1,TOP+7.7,q*8.2,l-7,2.2,5.6);for(let i=0;i<3;i++)B(L,'w',x-h+3.2+i*2.6,TOP+4.2,q*13.2,1.1,4.6,.5);B(L,'y',x+h-4.6,TOP+2.4,q*13.2,4,1,.5)}};
 const shell=(L,cx,l,m,cut=[5,5])=>{for(const z of[-9.9,9.9])plate(cx,l,m,z,2.6,cut);const h=l/2;B(L,m,(cut[1]-cut[0])/2,TOP-1.2,0,l-cut[0]-cut[1],2.4,17.4);for(const q of[-1,1]){const k=q>0?cut[0]:cut[1];B(L,'d',q*(h-1),(TOP-k-5)/2,0,2,TOP-k+5,17.4);B(L,m,q*(h-k/2),TOP-k/2-.7,0,k*1.42,1.6,17.4,-q*PI/4)}
  if(cx.length>1){shoe(L,-h+13);shoe(L,h-13)}else shoe(L,0,18);for(const z of[-11.4,11.4]){B(L,m==='w'?'b':'w',0,TOP-2.6,z,l-cut[0]-cut[1]-2,.7,.5);for(const q of[-1,1])B(L,'k',q*(h-1.5),-1.5,z,1.6,4.6,.5)}};
 const joint=(L,x)=>{for(let i=0;i<3;i++)B(L,i%2?'k':'d',x-1.7+i*1.7,4,0,1.2,14-(i%2)*1.6,12-(i%2)*1.6);B(L,'w',x,-4.4,0,GAP+2,1.2,5)};
 // a cabin drum. It turns so that the floor stays under the feet. The heavy line on its face is the floor
 let no=0;const cab=x=>{const n=++no,g=grp(g=>{c(0,0,0,R,19.6,'w',{ax:'z',seg:72});const L=bag();
   for(let i=0;i<30;i++){const a=(i+.5)/30*TAU;if(Math.cos(a)>-.5){B(L,i%7===3?'y':'k',R*Math.sin(a),R*Math.cos(a),0,1.7,.5,14.6,-a)}}
   for(const q of[-1,1]){const z=q*9.8;for(let i=-8;i<=8;i++){const a=i*.142;B(L,i===5?'y':'k',11.55*Math.sin(a),11.55*Math.cos(a),z,1.15,1.25,.5,-a)}
    B(L,'y',0,-6.1,z,22.4,1.0,.7);
    const D=decal(26,26,'k',g=>{g.beginPath();g.arc(0,0,10.3,0,TAU);g.clip();word(g,'0'+n,0,-1.6,17.5,'900 100px A',19.5)});D.position.set(0,0,z+q*.06);if(q<0)D.rotation.y=PI;
    const F=decal(26,26,'b',g=>{g.beginPath();g.arc(0,0,12.5,0,TAU);g.clip();g.fillRect(-13,6.6,26,7);g.globalCompositeOperation='destination-out';word(g,'客室',0,9.3,3.4)});F.position.set(0,0,z+q*.05);if(q<0)F.rotation.y=PI;
    c(0,0,q*10.1,2.3,1,'y',{ax:'z'});c(0,0,q*10.4,1.3,1,'k',{ax:'z'})}
   flush(L)},{x});X.spin.push(g)};
 // a coffin drum, open on both sides, like the cylinder of a revolver. It does not turn
 let cn=0;const mag=x=>grp(()=>{const L=bag();c(0,0,0,R-.5,1.2,'d',{ax:'z',seg:72});rev([[R-.7,-9.4],[R,-9.4],[R,9.4],[R-.7,9.4]],'y',{ax:'z',cut:null,seg:72});c(0,0,0,2.5,20.6,'k',{ax:'z'});for(const q of[-1,1]){c(0,0,q*10.4,1.2,.6,'y',{ax:'z'})}
   const A=[],Y=[],F=[];for(const z of[-8.8,-7.2,7.2,8.8])for(const[r,n]of[[12.1,36],[8.4,24]])for(let i=0;i<n;i++){const a=(i+.5)/n*TAU;(cn===1&&z===8.8&&r===12.1&&i===4?Y:A).push(new T.Matrix4().compose(V(r*Math.sin(a),r*Math.cos(a),z),new T.Quaternion().setFromAxisAngle(V(0,0,1),PI-a),V(1.45,1.45,1.45)))}
   for(let z=-8.8;z<9;z+=17.6){for(const r of[5.1,8.75])rev([[r-.13,z-.5],[r+.13,z-.5],[r+.13,z+.5],[r-.13,z+.5]],'b',{ax:'z',cut:null,seg:60});for(let i=0;i<8;i++){const a=i*Q;B(L,'b',7.6*Math.sin(a),7.6*Math.cos(a),z,.45,10,.9,-a)}}
   for(let z=-5;z<6;z+=2)rev([[4,z-.2],[R-.7,z-.2],[R-.7,z+.2],[4,z+.2]],'b',{ax:'z',cut:null,seg:48});
   const g=coffin();inst(g,A,'w',1);inst(g,Y,'y',1);cn++;flush(L)},{x});
 const mk={
 head(o,L){// three thick slabs that slide over each other, one long slit to look out, one round lamp
  const z=(P,w,m)=>ex(P,w,0,0,-w/2,m);
  z([[-27,-9],[-22,-13],[5,-13],[16,-7],[16,10],[8,TOP],[-22,TOP],[-27,12]],17,'d');
  for(const q of[-1,1]){ex([[-27,-5],[-27,12],[-22,TOP],[4,TOP],[13,8],[27,8],[27,1],[12,-13],[-3,-13],[-11,-5]],3.4,0,0,q*10.2-1.7,'w')}
  z([[12,8],[27,8],[27,1],[18,-7],[10,-7]],16.8,'b');z([[10,1.8],[27.6,1.8],[27.6,5.4],[10,5.4]],18.4,'k');
  B(L,'w',15,9.2,0,24,2.4,20.4);B(L,'k',9.6,13.5,0,.8,4.6,14,.8);
  const e=c(22.6,-2.9,0,3.3,2.4,'y');e.rotation.z=-PI/2-.86;const e2=c(23.0,-3.2,0,2.1,2.6,'k');e2.rotation.z=-PI/2-.86;
  shoe(L,-9,20);for(const q of[-1,1]){const D=decal(27,14,'k',g=>{const k=27/336;g.scale(k,k);g.translate(-168,-85);g.fill(new Path2D('M120,0L182,0L182,28L142,28ZM0,78L130,78L130,86L64.4,170L13.6,170L54.2,118L0,118Z'))}),E=decal(27,14,'y',g=>{const k=27/336;g.scale(k,k);g.translate(-168,-85);g.fill(new Path2D('M104,40L182,40L182,170L142,170L142,66L104,66ZM194,58L239.3,0L336,0L336,40L258.8,40L194,123ZM228.9,97.8L254.2,65.4L336,170L285.2,170Z'))});E.position.set(-7.4,3.8,q*11.96);if(q<0)E.rotation.y=PI;D.position.set(-7.4,3.8,q*11.96);if(q<0)D.rotation.y=PI;
   for(let i=0;i<5;i++)B(L,'k',-24.6+i*2.4,-7.2-.0*i,q*8.7,1.3,3.4,.6);for(let i=0;i<4;i++)B(L,'y',15.5+i*2.6,3.6,q*9.3,1.6,1.8,.3)}
  B(L,'b',-12,-14,0,20,2,12)},
 cab(o,L){shell(L,[0],o.l,'b');for(const q of[-1,1])for(const z of[-11.4,11.4])B(L,'w',q*13.4,TOP-6.6,z,4.6,.8,.5)},
 cof(o,L){shell(L,[16,-16],o.l,'y',[9,5]);for(const z of[-1,1]){const D=decal(9,13,'k',g=>{word(g,'棺',0,0,9.4)});D.position.set(0,9.4,z*11.26);if(z<0)D.rotation.y=PI;B(L,'k',0,-3.6,z*11.3,5,2,.5)}for(let i=0;i<4;i++)B(L,'k',-9+i*6,TOP+.6,0,3.6,1.2,12)},
 tail(o,L){// the last frame has a round opening like the others, and no drum
  plate([-1],o.l,'w',9.9,2.6,[5,11]);plate([-1],o.l,'w',-9.9,2.6,[5,11]);const h=o.l/2;B(L,'w',3,TOP-1.2,0,o.l-16,2.4,17.4);B(L,'d',h-1,3.5,0,2,17,17.4);B(L,'w',h-2.5,TOP-3.2,0,7,1.6,17.4,-PI/4);B(L,'w',-h+5.5,TOP-6.2,0,15.4,1.6,17.4,PI/4);B(L,'d',-h+1,.5,0,2,11,17.4);
  B(L,'b',-1,-5.8,0,27,1.4,22);shoe(L,4,18);for(const z of[-1,1]){B(L,'k',h-1.5,-1.5,z*11.4,1.6,4.6,.5);for(let i=0;i<3;i++)B(L,'k',-h+3+i*1.8,-2.6,z*11.3,.9,3,.4)}B(L,'y',-h-.3,1,0,.6,2.2,9);
  if(bot)grp(()=>K.bot(-1,0,PI/2*.35,'guard',-5.1,1))}};
 CARS.forEach((o,i)=>{X.cars.push(grp(()=>{const L=bag();if(o.k==='cab')cab(0);if(o.k==='cof'){mag(16);mag(-16)}mk[o.k](o,L);if(i<7)joint(L,-o.l/2-GAP/2);flush(L)}))});
 return X}

// ---- the line: rail, hooks, tunnels, stations, and the train on it. clock is multiplied by rate for the map
// X.line = the thin yellow line, X.near = all the rest, which a phone can leave out when the whole moon is in view
export function loop(M,{rate=6,start=0,bot=false,ride=true}={}){const X={rate,start};X.near=grp(()=>{line(M,X,bot,ride)});
 const l=[];for(let i=0;i<=720;i++){const a=i/720*TAU,r=X.rad(a)+38.4;l.push([r*Math.sin(a),r*Math.cos(a),ZT])}X.line=ln(l,2,'y');X.update(0);return X}
function line(M,X,bot,ride){const N=2880,g0=ground(M,[ZT-52,ZT-16,ZT+14],N),box=new T.BoxGeometry(1,1,1);
 const st=k=>M.ground[(k+8)%8]-DROP;const rad=th=>{const u=((th/Q)%8+8)%8,k=Math.floor(u),a=st(k),b=st(k+1),s=(u-k)*Q*11150,D=Q*11150-2*FLAT,x=Math.max(0,Math.min(1,(s-FLAT)/D));return a+(b-a)*(.5-.5*Math.cos(PI*x))};X.rad=rad;
 const rock=th=>g0[((Math.round(th/TAU*N)%N)+N)%N];X.rock=rock;
 const base=(th,r=rad(th))=>new T.Matrix4().makeRotationZ(-th).multiply(new T.Matrix4().makeTranslation(0,r,ZT));
 const L={b:[],w:[],y:[],k:[],d:[]},one=(M4,m,x,y,z,w,h,d,rz=0,rx=0)=>L[m].push(M4.clone().multiply(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)),V(w,h,d))));
 // the rail: one beam above the train, all the way round
 {const P=[[-9,20],[9,20],[9,23],[4,23],[4,26],[8,28],[8,38],[-8,38],[-8,28],[-4,26],[-4,23],[-9,23]],n=1440,pos=[],idx=[],m=P.length;for(let i=0;i<n;i++){const a=i/n*TAU,r=rad(a);for(const[z,y]of P)pos.push((r+y)*Math.sin(a),(r+y)*Math.cos(a),ZT+z)}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const e=(i+1)%n,f=(j+1)%m,A=i*m+j,B=i*m+f,D=e*m+j,E=e*m+f;idx.push(A,B,E,A,E,D)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);put(g,'w').frustumCulled=false;}
 // where the rock is too high the train runs in a square gallery with an open front
 const NB=1440,cov=Array.from({length:NB},(_,i)=>{const t=i/NB*TAU,s=Math.abs(((t/Q+.5)%1)-.5)*Q*11150;return s>300&&Math.max(rock(t),rock(t+.001),rock(t-.001))>rad(t)-22});for(let i=0;i<NB;i++)if(!cov[i]&&cov[(i+1)%NB]&&cov[(i+NB-1)%NB])cov[i]=true;
 const bay=TAU*11150/NB;X.tunnels=[];cov.forEach((o,i)=>{if(!o)return;const t=i/NB*TAU,m=base(t);one(m,'b',0,12,-27,bay+.6,76,6);one(m,'b',0,-24,0,bay+.6,6,60);one(m,'b',0,47,0,bay+.6,8,60);one(m,'w',-bay/2+5,12,26,9,64,8);one(m,'y',0,30,-23.6,14,1.4,1);
  for(const q of[-1,1])if(!cov[(i+q+NB)%NB]){const x=q*bay/2;one(m,'w',x,62,0,16,24,96);one(m,'w',x,-36,0,16,20,96);for(const z of[-1,1])one(m,'w',x,12,z*38,16,78,20);one(m,'k',x+q*8.2,63,0,.8,9,70);one(m,'y',x+q*8.4,-29,0,.8,3,56);X.tunnels.push([t,q])}});
 // hooks: they stand in the rock behind the train and reach over it. They hold it down, not up
 const HK=[],SH=[];X.high=0;for(let k=0;k<8;k++){const D=Q*11150,n=34;for(let i=0;i<n;i++){const s=292+(D-584)*i/(n-1),t=k*Q+s/11150;const j=Math.round(t/TAU*NB)%NB;if(cov[j]||cov[(j+1)%NB]||cov[(j+NB-1)%NB])continue;const m=base(t),h=rad(t)-rock(t)-30;HK.push(m);X.high=Math.max(X.high,h+30);const y0=-30-Math.max(8,h);SH.push(m.clone().multiply(new T.Matrix4().compose(V(0,y0-14,0),new T.Quaternion,V(1,-30-y0+14.2,1))));
   one(m,'w',0,y0-10,-44,40,26,78);for(const x of[-1,1])for(const z of[-74,-14])one(m,'y',x*14,y0+6,z,5,10,5);one(m,'y',0,57,14.3,8,3,1)}}
 X.hooks=HK.length;inst(slab([[-64,-30],[-64,44],[-48,60],[14,60],[14,38],[-16,38],[-27,27],[-27,-30]],16),HK,'b');inst(slab([[-88,0],[-64,1],[-27,1],[-10,0]],16,[[[-58,.12],[-53,.86],[-39,.86],[-35,.12]]]),SH,'b');
 // stations, built into the front wall of each building's block, under its edge. The doors are on the axle, the one point of a drum that never moves
 const BR=[],MATS=[];for(let k=0;k<8;k++){const m=base(k*Q),d0=DEP[k]/2-ZT,W=HALL;const mid=(d0-13)/2,dp=-13-d0,o=(...a)=>one(m,...a);
  o('b',0,-6.4,mid-1,2*W,9,dp+2);o('w',0,-2.6,-13.4,2*W+1,3.4,1.6);o('y',0,-1.6,-14.6,2*W-4,.5,1);                                           // platform
  o('b',0,42,(d0+30)/2,2*W+16,8,30-d0);o('w',0,41,31.4,2*W+20,17,4);for(let i=0;i<=12;i++)o('w',-W+i*W/6,46.5,(d0+30)/2,3,2,30-d0-4);          // roof and its thick edge
  for(let i=0;i<=8;i++){const x=-W+8+i*(2*W-16)/8;BR.push(m.clone().multiply(new T.Matrix4().makeTranslation(x,0,0)));o('w',x,18,d0+5,9,40,10)}
  for(let i=0;i<16;i++)o('y',-W+22+i*(2*W-44)/15,37.4,-20,12,1,2.4);
  DRUMS.forEach((x,i)=>{const cof=i>1&&i<6;o(cof?'y':'w',x,0,-20,cof?11:8,cof?9:8,13.4);o('k',x,0,-13.1,cof?8:5.4,cof?6:5.4,1);o('d',x,5,-27,22,18,Math.min(20,dp-4));o('k',x,8,-26.6+Math.min(20,dp-4)/2,18,4,1);for(const q of[-1,1])o('w',x+q*10.4,5,-26.4+Math.min(20,dp-4)/2,1.6,18,1.6)});
  for(const q of[-1,1]){o('b',q*(W-26),22,d0+12,16,70,20);o('w',q*(W-26),58,d0+12,17,3,21);o('k',q*(W-26),52,d0+22.3,9,7,1)}                       // lifts up to the building
  // the sign: a leaning slab with the number and the name of the stop
  const sx=W+34;MATS.push(m.clone().multiply(new T.Matrix4().makeTranslation(sx,0,0)));o('b',sx-20,42,23,18,8,10);
  const G=grp(()=>{const D=decal(40,150,'k',g=>{word(g,String(k+1),0,-49,46,'900 100px A',34);g.fillRect(-16,-24,32,2.5);const s=NAMES[k],h=s.length>3?21:25;[...s].forEach((ch,i)=>word(g,ch,0,-6+i*h*1.02,h))},400);D.position.set(sx,8,29.2)});G.matrixAutoUpdate=false;G.matrix.copy(m)}
 inst(slab([[-14,-10.8],[-14,-22],[-104,-96],[-104,-10.8]],11,[[[-34,-17],[-92,-17],[-92,-64]]]),BR,'w');
 inst((()=>{const S=new T.Shape([[-20,-78],[20,-78],[20,72],[8,84],[-20,84]].map(p=>new T.Vector2(...p)));const g=new T.ExtrudeGeometry(S,{depth:12,bevelEnabled:false});g.translate(0,0,17);return g})(),MATS,'y');
 for(const k in L)inst(box,L[k],k);X.boxes=Object.values(L).reduce((a,b)=>a+b.length,0);
 // the train on the line
 if(ride)X.train=train(M,{bot});
 X.at=t=>motion(X.start+t*X.rate);X.update=t=>{const p=X.at(t);X.now=p;if(!X.train)return;CARS.forEach((o,i)=>{const th=p.th+o.x/11150,r=rad(th),e=.0004,s=Math.atan((rad(th+e)-rad(th-e))/(2*e*r)),g=X.train.cars[i];g.position.set(r*Math.sin(th),r*Math.cos(th),ZT);g.rotation.z=-th+s});X.train.spin.forEach(g=>g.rotation.z=p.feet+PI/2);const r=rad(p.th);X.pos=[r*Math.sin(p.th),r*Math.cos(p.th),ZT];X.th=p.th};}
