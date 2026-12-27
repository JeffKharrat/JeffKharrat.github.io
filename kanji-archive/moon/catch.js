// The rock harbour catches an asteroid, breaks it in its hand and lets it rain on the moon. t = seconds since it began, null = the quiet state. Everything follows from t.
import * as K from './kit.js';import {C0,HAND,NEW,groundAt} from './moon.js';const {T,V,PI,TAU}=K;
const cl=x=>Math.max(0,Math.min(1,x)),st=(a,b,t)=>{t=cl((t-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,u)=>a+(b-a)*u;
export const LONG=36,CUTS=[0,9.4,17.5,27];                                              // length, and when each of the four views begins
export const LINES=[[0,'The rock harbour throws its net at an asteroid of 240\u00a0m.'],[5,'Six lines pull it in, very slowly.'],[9.4,'The hand closes until the rock breaks.'],[13,'Then it opens, and lets the pieces go.'],[17.5,'They drift around the moon and come down everywhere, as one more layer.'],[27,'The moon pulls so weakly that a boulder needs nine minutes to fall one kilometre.'],[31.5,'It lands at the speed of a bicycle.']];
export function harbour(X){const H=X.harbour,g=X.sec.b5;let sd=7;const r=()=>(sd=sd*16807%2147483647)/2147483647,m=new T.Matrix4,q=new T.Quaternion,ax=V(.5,.7,.4).normalize(),z1=V(0,0,1),one=V(1,1,1),ico=new T.IcosahedronGeometry(1,1);
 {const P=ico.attributes.position;for(let i=0;i<P.count;i++){const h=1+.16*Math.sin(P.getX(i)*5+P.getY(i)*3)+.12*Math.cos(P.getZ(i)*6-P.getX(i)*2);P.setXYZ(i,P.getX(i)*h*1.1,P.getY(i)*h*.85,P.getZ(i)*h)}}ico.computeVertexNormals();H.bits.geometry=ico;
 const ground=(x,z)=>{const d=V(x,-Math.sqrt(1.12e4**2-x*x),z-C0.z);const R=groundAt(...d.toArray());return d.setLength(R).add(C0)};               // the ground near the harbour
 // boulders of older layers lie around the harbour. They are natural rock, in heaps
 const old=[];for(let h=0;h<13;h++){const a=r()*TAU,D=480+r()*1500,x=Math.sin(a)*D,z=Math.cos(a)*D;for(let i=0;i<12;i++){const e=r()*r()*260,f=r()*TAU,k=9+r()*r()*46,Z=z+Math.cos(f)*e;if(Z>70&&Z<390)continue;const p=ground(x+Math.sin(f)*e,Z);p.y-=k*.25;q.setFromAxisAngle(ax,r()*TAU);old.push(new T.Matrix4().compose(p,q.clone(),V(k,k,k)))}}
 const M=X.put,add=(n,mm)=>{let e;const gg=K.grp(()=>{e=K.inst(ico,mm||Array.from({length:n},()=>new T.Matrix4()),'w')});M.add(gg);e.raycast=()=>{};e.frustumCulled=false;return e};
 const heaps=add(0,old),RAIN=90,rain=add(RAIN),land=add(26),dust=(()=>{let e;const gg=K.grp(()=>{e=K.inst(new T.TorusGeometry(1,.035,4,28),Array.from({length:26},()=>new T.Matrix4()),'y')});M.add(gg);e.raycast=()=>{};e.frustumCulled=false;return e})();
 const S0=V(0,-1,0),W=Array.from({length:RAIN},()=>{let d;do d=V(r()-.5,r()-.5,r()-.5).normalize();while(Math.abs(d.z)>.68||d.y<-.93);const an=S0.angleTo(d),n=S0.clone().cross(d).normalize();return{n,an,R:groundAt(...d.toArray()),o:r(),h:500+r()*900,s:48+r()*50}});
 const L=Array.from({length:26},(_,i)=>{const a=-.8*r(),D=420+r()*520,p=ground(D*Math.cos(a),D*Math.sin(a)+50);return{p,t:27.4+i*.24+r()*.5,s:9+r()*r()*30,h:260+r()*420,w:3.6+r()*1.2}});
 const B=Array.from({length:80},()=>{const d=V(r()-.5,r()-.5,r()-.5).normalize();return{d,e:Math.cbrt(r())*86,s:15+r()*19,a:r()*TAU,v:.75+r()*.6,g:r()*1.8}});
 const tip=V(0,0,0),c=V(0,0,0),dir=V(0,0,0),up=V(0,1,0);
 return(t,clock,hh)=>{const play=t!==null&&t<LONG,s=play?t:-1,near=hh<9000;NEW.value=play?(s<17.5?0:s>LONG-1?0:mix(0,3.3,st(18,26.5,s))):0;
  // the hand
  const open=play?.55*st(0,1.2,s)*(1-st(8.6,10.4,s))-.1*st(10.6,12,s)*(1-st(12.4,13.6,s))+.55*st(12.8,14.4,s)*(1-st(33,35,s)):0;H.arms.forEach(a=>{a.rotation.x=open});
  // the rock, its net and the six lines
  const u=play?cl(s/8.4):1,k=(1-u)**2.2,whole=!play||s<12.2||s>34.5,sh=s>10.6&&s<12.2?Math.sin(s*70)*2.2:0;H.rock.visible=whole&&!(play&&s>34.5);H.net.visible=H.lines.visible=whole&&!(play&&s>34.5);
  c.set(900*k+sh,HAND.c+2700*k,500*k);H.rock.position.copy(c);H.net.position.copy(c);H.rock.rotation.set(k*2.2,k*1.6,0);H.net.rotation.copy(H.rock.rotation);H.net.scale.setScalar(play&&s>10.6?1-.05*st(10.6,12,s):1);
  const lw=Math.max(3.4,Math.min(9,hh/380));if(H.lines.visible)for(let i=0;i<6;i++){const a=i*PI/3,y0=318*Math.cos(open)-40*Math.sin(open),z0=40*Math.cos(open)+318*Math.sin(open);tip.set(Math.sin(a)*(HAND.r+z0),HAND.y+y0,Math.cos(a)*(HAND.r+z0));dir.copy(tip).sub(c).setLength(HAND.R*1.05).add(c);const v=dir.clone().sub(tip),l=Math.max(1,v.length());q.setFromUnitVectors(z1,v.normalize());m.compose(tip.clone().add(dir).multiplyScalar(.5),q,V(lw,lw,l));H.lines.setMatrixAt(i,m)}H.lines.instanceMatrix.needsUpdate=true;
  // the pieces leave the hand, turning like a net that is thrown
  H.bits.visible=play&&s>=12.2&&s<17.6;if(H.bits.visible){B.forEach((o,i)=>{const h=Math.max(0,s-13-o.g*.9)*o.v,e=o.e*(1+.1*Math.max(0,s-12.2)),w=o.a+h*.5,R=h*h*34;tip.set(o.d.x*e+Math.sin(w)*R,HAND.c+o.d.y*e+h*95+h*h*12,o.d.z*e+Math.cos(w)*R);q.setFromAxisAngle(ax,o.a+s*.6);m.compose(tip,q,V(o.s,o.s,o.s));H.bits.setMatrixAt(i,m)});H.bits.instanceMatrix.needsUpdate=true}
  // rain over the whole moon. The stones are drawn bigger than they are, or nobody could see them
  rain.visible=!near;if(!near){const far=play?s*.12:clock*.022;W.forEach((o,i)=>{const v=((o.o+far)%1+1)%1,R=mix(11500,o.R+20,v*v)+o.h*4*v*(1-v),e=o.s*(play?1.5:1)*Math.min(1,v*12,(1-v)*20);tip.copy(S0).applyAxisAngle(o.n,o.an*v).multiplyScalar(R).add(C0);q.setFromAxisAngle(ax,o.o*9+clock*.5);m.compose(tip,q,V(e,e,e));rain.setMatrixAt(i,m)});rain.instanceMatrix.needsUpdate=true}
  heaps.visible=near;
  // boulders land beside the harbour: slow, one small hop, a ring of dust
  land.visible=dust.visible=play&&s>=26.9;if(land.visible){L.forEach((o,i)=>{const v=(s-o.t)/o.w,f=v<1?1-Math.max(0,v)**2*.75-.25*Math.max(0,v):0,hop=v>1?Math.max(0,1-((v-1.12)/.12)**2)*16:0;tip.copy(o.p);tip.y-=f*o.h+hop+o.s*.45;q.setFromAxisAngle(ax,i+Math.min(v,1.24)*1.4);const e=v<-.15?0:o.s;m.compose(tip,q,V(e,e,e));land.setMatrixAt(i,m);
    const w=cl((v-1)*1.6),d=v>1&&w<1?o.s*(1+3.2*Math.sqrt(w)):0;q.setFromUnitVectors(z1,up);tip.copy(o.p);tip.y-=4;m.compose(tip,q,V(d,d,d));dust.setMatrixAt(i,m)});land.instanceMatrix.needsUpdate=dust.instanceMatrix.needsUpdate=true}}}
