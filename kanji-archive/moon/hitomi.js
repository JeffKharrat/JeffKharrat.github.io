// 瞳 The wall of the eye inside the map: 88 columns, up and down, each cut into cubes. Same shapes and numbers as the talking eye page.
import * as K from './kit.js';import {edge} from './life.js';import {makeMachine} from './machine.js';
const {T,PI,TAU,grp,inst,tor,rev,c}=K;export const F=5.889;                     // metres in the moon for one metre of the talking eye page
const N=44,COL=12,LONG=290,HALF=228,OPEN=70,RINGS=[[30,16,18,58],[42,20,38,42],[54,24,62,27],[66,28,90,13],[78,32,122,0]],TURN=[1/30,-1/42,1/54,-1/66,1/78],SLIDE=[1,.5,.18,.05,0];
const C=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],B=C(0xE9EAE7),Y=C(0xDBA511);
let seed=3;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
function boxes(n,seams){const g=new T.InstancedBufferGeometry,b=new T.BoxGeometry(1,1,1);g.index=b.index;g.attributes.position=b.attributes.position;g.attributes.normal=b.attributes.normal;g.instanceCount=n;
 const d={},mk=(k,s)=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);d[k]=a.array};mk('lo',3);mk('hi',3);mk('fill',3);mk('info',2);mk('light',3);
 const m=new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:{px:K.PXU,plain:K.PLAIN},defines:seams?{SEAMS:1}:{},vertexShader:`in vec3 lo,hi,fill,light;in vec2 info;out vec3 q,sz,nn,wn,col,li;flat out float id;out float lamp;out vec2 r;out float vz,vt;out vec3 rn;
 void main(){q=(position+.5)*(hi-lo);sz=hi-lo;nn=normal;wn=normalize(mat3(modelMatrix)*vec3(0,0,1));col=fill;li=light;id=info.x;lamp=info.y;vec3 p=lo+q;r=p.xy;vec4 v=modelViewMatrix*vec4(p,1.);rn=normalize(mat3(modelMatrix)*normal);vt=v.z;vz=(modelViewMatrix*vec4(p.xy,24.,1.)).z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`precision highp float;in vec3 q,sz,nn,wn,col,li;flat in float id;in float lamp;in vec2 r;in float vz,vt;in vec3 rn;uniform float px,plain;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
 float ed(float a,float s){float w=max(fwidth(a),1e-4);float d=min(a,s-a)/w/px;return(1.-smoothstep(.35,1.1,d))*clamp(s/w/px/7.-.4,0.,1.);}
 void main(){if(dot(r,r)>73000.)discard;vec3 a=abs(nn);vec2 p=a.z>.5?q.xy:a.x>.5?q.zy:q.xz,s=a.z>.5?sz.xy:a.x>.5?sz.zy:sz.xz;
  float sh=a.z>.5?1.:nn.y>.5?.80:nn.y<-.5?.52:.66;sh*=1.+clamp(li.y/46.,-.6,1.)*.34;if(a.z>.5&&li.x>0.)sh*=1.-.42*(1.-smoothstep(li.x-.6,li.x+.6,q.x));if(a.z>.5&&li.z>0.)sh*=1.-.34*(1.-smoothstep(li.z-.6,li.z+.6,sz.y-q.y));
  if(li.z<0.){float g=mod(-li.z,100.);if((li.z<-99.?sz.y-q.y:q.y)<g)sh*=.42;}   // a joint that opened between two cubes
  vec3 c=col*sh;
  #ifdef SEAMS
  float e=max(ed(p.x,s.x),ed(p.y,s.y));if(a.z>.5&&lamp>0.&&abs(q.y-sz.y*.5)<2.2&&abs(q.x-sz.x*.5)<sz.x*.3)c=vec3(.914,.918,.906);c=mix(c,mix(c,vec3(.914,.918,.906),sh*.9),e*.55);
  #endif
  o0=vec4(c,id*4.);o1=vec4(wn,vz);
  if(plain>.5){float j=min(min(p.x,s.x-p.x),min(p.y,s.y-p.y));vec3 g=col.r>.5?(col.b>.5?vec3(.80,.80,.79):vec3(.86,.66,.16)):vec3(.50,.51,.54)*(col.g>.17?1.06:.95);o0.rgb=g*mix(.55,1.,smoothstep(0.,.55,j));o1=vec4(rn,vt);}}`});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.raycast=()=>{};o.d=d;o.push=()=>{for(const k of['lo','hi','light'])g.attributes[k].needsUpdate=true};K.put.parent().add(o);return o}
export function hitomi(fl){const H={};
 c(0,0,-330,1690,40,'d',{ax:'z',seg:96});
 rev([[1590,-330],[1690,-330],[1690,660],[1590,660]],'b',{ax:'z',seg:128});tor(0,0,640,1625,62,'w','z');       // back plate, drum and lip stand still
 grp(g=>{g.position.z=500;g.scale.setScalar(F);
  const cols=[],cubes=[];for(let i=0;i<N*2;i++)for(const up of[1,-1]){const q={x:(i-N+.5)*COL,up,dz:[0,0,1.5,3,-1.5][Math.floor(rnd()*5)],lag:rnd(),gold:rnd()>.86,tone:i%2?C(0x1B31A9):C(0x172BA3),first:cubes.length};cols.push(q);
   for(let z=0,k=0;z<LONG;k++){const h=k?[12,12,18,24][Math.floor(rnd()*4)]:8+6*Math.floor(rnd()*2);cubes.push([z,z+h]);if(k&&rnd()>.985)cubes.at(-1).lamp=1;z+=h}q.last=cubes.length}
  const id=K.ids(1),lid=boxes(cubes.length,true),tip=boxes(cols.length,false);
  cols.forEach((q,i)=>{for(let k=q.first;k<q.last;k++){lid.d.fill.set(q.tone,k*3);lid.d.info.set([id,cubes[k].lamp?1:0],k*2)}tip.d.fill.set(q.gold?Y:B,i*3);tip.d.info.set([id,0],i*2)});
  // the eyeball: five rings of coffins that turn, and a pupil. All of it looks around together
  const ball=grp(()=>{},{}),M=new T.Object3D,rings=[];let hole,rim;
  const into=(o,fn)=>{const t=grp(fn);o.add(t);return t};
  into(ball,()=>{RINGS.forEach(([n,L,r0,d],k)=>{const g=grp(()=>{});g.position.z=-d-34;g.sets=[];into(g,()=>{const W=[],G=[],I=[];for(let j=0;j<n;j++){((j*7+k*3)%13?W:G).push(j);if(k%2===0)I.push(j)}
     for(const[l,m,z,e]of[[W,'w',.96,0],[G,'y',.96,0],[I,'b',.6,1]])if(l.length){const im=inst(fl,l.map(()=>new T.Matrix4),m,1);im.raycast=()=>{};g.sets.push([im,l,z,e])}});
    rev([[r0+L+1.2,-d-40],[r0+L+3,-d-40],[r0+L+3,-d-30],[r0+L+1.2,-d-30]],'w',{ax:'z',seg:128});rev([[Math.max(1,r0-4),-d-42],[r0+L+4,-d-42],[r0+L+4,-d-39],[Math.max(1,r0-4),-d-39]],'d',{ax:'z',seg:96});rings.push(g)});
   hole=c(0,0,-94,14.4,2,'k',{ax:'z',seg:64});hole=hole.parent===ball?hole:hole;rim=grp(()=>rev([[14,-94],[16.4,-94],[16.4,-88],[14,-88]],'y',{ax:'z',seg:64}))});
  let wide=null;const iris=q=>{if(wide!==null&&Math.abs(q-wide)<.002)return;wide=q;const R=14.4*q;hole.scale.set(q,1,q);rim.scale.set(q,q,1);
   rings.forEach((g,k)=>{const[n,L,r0]=RINGS[k];g.sets.forEach(([im,l,z,e])=>{l.forEach((j,i)=>{const a=j/n*TAU,r=r0+L/2+(R-14.4)*SLIDE[k]*(R<14.4?.7:1);M.position.set(Math.sin(a)*r,Math.cos(a)*r,e*3);M.rotation.z=-a;M.scale.set(L*z*(e?.92:1),L*z*(e?1.2:1),L*.3);M.updateMatrix();im.setMatrixAt(i,M.matrix)});im.instanceMatrix.needsUpdate=true})})};
  const fall=x=>{x=Math.max(0,Math.min(1,x));return 1-x*x*(3-2*x)};
  const relief=(p,x,y,d,up,s,fx)=>{const g=Math.exp(-((x/(p.w*.75+45))**2)),safe=1-fall((250-Math.hypot(x,y))/90);let z=0;if(fx.wall){z+=p.out*(p.out>0?58:30)*g*fall(d/135);if(p.out<0)z-=p.out*34*Math.exp(-(((Math.abs(x)-p.w-14)/34)**2))*fall(d/70)}if(fx.press)z+=p.press*(up?26:14)*g*fall(d/60);return z*safe};
  const machine=makeMachine(cols,COL);                                             // s.dt: seconds since the last picture; without it the columns stand exactly where they are asked to be. s.old: 0 perfect .. 1 very old
  // s = {pose | poseAt(lag,x), m: 0 eye .. 1 mouth, e: how open the eye is, pupil, gx, gy, skew, t, fx}
  H.draw=s=>{const h=COL/2+.02,gap=.25,back=-14,fx=s.fx||{},any=fx.wall||fx.press,want=cols.map(q=>{const p=s.poseAt?s.poseAt(q.lag,q.x):s.pose,u=Math.min(1,Math.abs(q.x)/HALF),eye=Math.pow(1-u*u,.85)*OPEN*s.e;return{y:s.m*edge(p,q.x,s.skew||0)[q.up>0?0:1]+(1-s.m)*eye*q.up,w:p.w,out:p.out*s.m,press:p.press*s.m}}),at=machine(want,s.dt,s.old||0);
   cols.forEach((q,i)=>{const p=at[i],up=q.up>0,sq=fx.press?p.press*Math.exp(-((q.x/(p.w*.75+45))**2)):0;
    const y=p.y-sq*10+(up?0:sq*4);let z0=0;
    for(let k=q.first;k<q.last;k++){const joint=Math.min(k-q.first,5)*p.slack,a=cubes[k][0]+joint,b=cubes[k][1]+joint,yc=y+q.up*(a+b)/2,z=any?relief(p,q.x,yc,a,up,s,fx):0;if(k===q.first)z0=z;let sx=0,sy=0;
     if(any&&a<150){for(let j=1;j<4;j++)sx=Math.max(sx,(relief(p,q.x-j*COL,yc,a,up,s,fx)-z-2)*1.6-(j-1)*COL);if(up||k>q.first)sy=(relief(p,q.x,yc+(b-a),Math.max(0,a+q.up*(b-a)),up,s,fx)-z-2)*1.1}
     let g=k===q.first?gap:-.02;const o=k*3,open=k>q.first&&k-q.first<6&&p.slack>.01&&!K.PLAIN.value;if(open){g-=p.slack;sy=up?-p.slack:-100-p.slack}   // the drawing fills the joint with a dark band, the bare model leaves it open
     const A=lid.d.lo,Z=lid.d.hi,I=lid.d.light;I[o]=Math.min(sx,COL);I[o+1]=z;I[o+2]=open?sy:Math.min(sy,b-a);A[o]=q.x-h;Z[o]=q.x+h;A[o+1]=up?y+a+g:y-b-.02;Z[o+1]=up?y+b+.02:y-a-g;A[o+2]=back;Z[o+2]=24+q.dz+z}
    const f=24+q.dz+z0,e=up?y+gap:y-gap;tip.d.lo.set([q.x-h,up?e:e-1.9,f-3],i*3);tip.d.hi.set([q.x+h,up?e+1.9:e,f+.8],i*3)});
   lid.push();tip.push();iris(s.pupil??1);ball.position.set(s.gx||0,s.gy||0,0);ball.rotation.set(-(s.gy||0)*.0028,(s.gx||0)*.0028,0);rings.forEach((g,k)=>g.rotation.z=-(s.t??0)*TURN[k]*PI)}});
 return H}
