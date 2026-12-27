// The surface: seven buildings with the details of the prefabs, the terraces they stand on, the stations of the elevators and one road round the moon.
// Metres, y away from the ground, y = 0 is the deck. Everything small is a box in one list per colour, so a building costs a few draws and not a hundred.
import * as K from './kit.js';import {ground} from './train.js';
const {T,V,PI,TAU,ex,c,s,rev,beam,lns,grp,inst,mat,put,txt,rand}=K,Q=PI/4;
const box=new T.BoxGeometry(1,1,1),E=new T.Euler,q0=new T.Quaternion;
const bag=()=>{const L={};const B=(m,x,y,z,w,h,d,ry=0,rz=0,rx=0)=>(L[m]??=[]).push(new T.Matrix4().compose(V(x,y+h/2,z),q0.clone().setFromEuler(E.set(rx,ry,rz,'YXZ')),V(w,h,d)));B.flush=()=>{for(const m in L)inst(box,L[m],m)};
 // a bar from one point to another
 B.bar=(m,p,q,t)=>{const a=V(...p),d=V(...q).sub(a),l=d.length();(L[m]??=[]).push(new T.Matrix4().compose(a.addScaledVector(d,.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(t,l,t)))};return B};
export const WID=[760,320,360,360,480,360,340,320],DEP=[360,260,260,240,360,240,240,280];
// a flat stone step with broken corners, y = its top
const step=(w,z0,z1,y,m,k=60)=>{const j=()=>rand(.55,1.35)*k,P=[[-w+j(),-z1],[w-j(),-z1],[w,-z1+j()],[w,-z0-j()],[w-j(),-z0],[-w+j(),-z0],[-w,-z0-j()],[-w,-z1+j()]];ex(P,340+y,0,-340,0,m,{rx:-PI/2})};
// what every building has: the deck, three terraces, a wall with ribs, lamps, a yard with boxes and masts, and the station of its elevator
function deck(k,B){const w=WID[k],d=DEP[k];
 B('b',0,-340,0,w,330,d);B('w',0,-12,0,w+10,12,d+10);
 const L=[];for(let x=-w/2+40;x<w/2;x+=40)L.push([[x,.8,-d/2],[x,.8,d/2]]);for(let z=-d/2+40;z<d/2;z+=40)L.push([[-w/2,.8,z],[w/2,.8,z]]);lns(L,.6);
 step(w/2+58,-d/2-52,d/2+8,-62,'r',34);step(w/2+130,-d/2-118,d/2+70,-140,'r',60);step(w/2+230,-d/2-230,d/2+130,-230,'r',90);
 for(let x=-w/2+20;x<=w/2-20;x+=40){B('w',x,-62,-d/2-3,6,50,6);if(k===0||k===4)B('w',x,-140,d/2+3,6,128,6)}for(let z=-d/2+20;z<=d/2-20;z+=40)for(const q of[-1,1])B('w',q*(w/2+3),-62,z,6,50,6);
 for(let x=-w/2;x<=w/2;x+=w/8)B('y',x,0,-d/2,5,7,5);for(const q of[-1,1])for(let z=-d/2+d/4;z<d/2;z+=d/4)B('y',q*w/2,0,z,5,7,5);
 for(let i=0;i<7;i++)B(['b','w','y','b','d'][i%5],-w/2+26+(i%4)*17,(i>3)*10,-d/2+18+(i>3)*2,15,10,10);                                         // boxes in the yard
 B('w',w/2-18,0,-d/2+18,3,74,3);for(let i=0;i<4;i++)B('k',w/2-18,30+i*12,-d/2+18,18-i*3,2,2);                                                  // the mast
 // the way down to the road, on two legs
 B('w',w/4,-8,-d/2-60,22,8,Math.max(20,300-d/2-0)-20);for(const q of[-1,1])B('b',w/4+q*11,-1,-d/2-60,2,5,Math.max(20,300-d/2)-20);
 // elevator station: an open hall in the rock between the support and the deck. The cabins stop inside it
 B('b',0,-352,0,700,18,Math.max(d,330));for(const x of[-320,-160,160,320])for(const z of[-140,140]){B('w',x,-502,z,24,152,24);B('y',x,-502,z,34,12,34)}
 B('d',0,-500,-150,620,148,10);for(let i=-1;i<2;i++)for(const x of[i*240]){B('k',x,-500,-143,70,60,6);B('y',x,-438,-143,80,8,8)}B('w',0,-430,152,664,10,8);for(const q of[-1,1])B('b',q*330,-502,0,14,152,250);
}
// ---- pieces the buildings share
const win=(B,x,y,z,w,h,nx,ny,m='y',keep=.6)=>{for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)if(rand()<keep)B(m,x-w/2+w*(i+.5)/nx,y+h*(j+.3)/ny,z,w/nx*.5,h/ny*.35,2)};
const seams=(B,x,y,z,w,h,n,m='w',t=2)=>{for(let i=0;i<=n;i++)B(m,x-w/2+w*i/n,y,z,t,h,t)};
const legs=(B,x0,x1,z,h,n)=>{for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);for(const q of[-1,1])B.bar('w',[x+q*9,0,z],[x,h,z],3.4);B('b',x,0,z,26,3,9)}};
const roof=(B,x,y,z,n)=>{for(let i=0;i<n;i++){B('w',x+i*20,y,z,14,8,14);B('k',x+i*20,y+8,z,10,1.5,10)}};
const mast=(B,x,y,z,h)=>{B('w',x,y,z,2.4,h,2.4);for(let i=0;i<3;i++)B('k',x,y+h*(.5+i*.16),z,h*(.2-i*.04),1.6,1.6)};
const word=(t,x,y,z,h,m='w',ry=0)=>txt(t,x,y,z,h,{m,ry});
const BLD=[
 // 1 headquarters: the logo stays clean. Only its foot, a gate and the roofs get details
 (B,M)=>{M.hq.forEach(p=>ex(p,130,0,0,-65,'w'));
  const inP=(P,x,y)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!==(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])r=!r;return r};
  for(let y=14;y<330;y+=14)for(let x=-330;x<330;x+=16)if(M.hq.some(P=>inP(P,x-6,y-2)&&inP(P,x+6,y+6))&&rand()<.7)for(const z of[65,-65])B('d',x,y,z,9,4,2);
  B('b',-12,0,72,64,46,16);B('y',-12,46,72,72,5,20);B('k',-12,0,80,34,34,3);for(const q of[-1,1])B('w',-12+q*34,0,78,6,46,8);                                          // the gate
  for(let i=0;i<4;i++)B('w',-12,0,92+i*7,60+i*10,5-i*1.2,7);for(let i=0;i<6;i++)for(const q of[-1,1])B('y',-12+q*(70+i*44),0,120,4,16,4);
  for(const q of[-1,1]){B('b',-12+q*190,0,130,70,20,34);B('w',-12+q*190,20,130,74,4,38);win(B,-12+q*190,3,148,64,16,7,1)}
  roof(B,-320,184,-30,5);roof(B,-320,184,24,5);roof(B,200,340,-30,6);roof(B,-60,340,-30,4);mast(B,10,340,30,60);mast(B,318,340,40,44);mast(B,-322,184,50,36);
  for(const[x,y,w]of[[-221,104,230],[259,260,150]]){B('k',x,y+1,66,w,3,2);B('k',x,y+76,66,w,2,2)}},
 // 2 navigation: a hull on legs that listens
 B=>{legs(B,-84,84,52,16,6);legs(B,-84,84,-52,16,6);B('d',0,0,0,60,16,70);
  ex([[-112,34],[-96,16],[96,16],[112,34],[105,86],[-105,86]],150,0,0,-75,'b');B('w',0,84,0,214,4,154);B('w',0,40,75.5,216,2,2);B('w',0,68,75.5,212,2,2);seams(B,0,34,75.5,190,52,9);
  win(B,34,42,76.5,130,26,10,2);word('航法',-58,55,77.5,30);
  s(-60,86,0,44,'w');rev([[44.6,-3],[47,-3],[47,3],[44.6,3]],'k',{x:-60,y:92,cut:null,seg:48});for(let i=0;i<8;i++){const a=i*Q;B('b',-60+47*Math.sin(a),86,47*Math.cos(a),7,9,7,a)}
  B('b',30,86,0,26,150,26);for(let i=0;i<4;i++)B('w',30,104+i*24,0,32,3,32);B('b',30,200,0,46,26,46);B('w',30,226,0,52,4,52);win(B,30,206,24,42,14,4,1);B.bar('w',[30,88,62],[30,198,14],4);B.bar('w',[86,88,0],[44,198,0],4);
  grp(g=>{g.rotation.set(.7,0,-.35);const P=[],n=10;for(let i=0;i<=n;i++){const r=92*i/n;P.push([r+.1,r*r*.0042])}for(let i=n;i>=0;i--)P.push([92*i/n+.1,(92*i/n)**2*.0042-5]);rev(P,'w',{seg:48});rev([[91,34],[95,34],[95,39],[91,39]],'k',{cut:null,seg:48});for(let i=0;i<4;i++){const a=i*PI/2;beam([80*Math.sin(a),27,80*Math.cos(a)],[0,96,0],2.4,'w')}s(0,96,0,9,'y')},{x:30,y:240});
  roof(B,76,88,-50,2);mast(B,96,88,56,52);mast(B,82,88,60,34)},
 // 3 transfer station: the frame where a body becomes cells
 B=>{const o=100,i=84;ex([[-o,0],[o,0],[o,200],[-o,200]],46,0,8,-23,'w',{holes:[[[-i,16],[i,16],[i,184],[-i,184]]]});
  for(let a=-3;a<=3;a++)for(let e=0;e<14;e++){const w=e>11?1:e>9?.6:e>7?2.4:e>3?2:1.3;if(Math.abs(a)<=w||rand()<.1)B(rand()<.12?'y':'w',a*10,30+e*10.5,0,8,8,8)}
  for(const z of[-23.5,23.5]){for(const q of[-1,1])for(let j=0;j<8;j++)B(j%4?'k':'y',q*92,30+j*21,z,7,9,1.5)}word('転送局',0,200,24.2,13,'k');
  for(const q of[-1,1]){B('k',q*84,24,0,2,168,30);B.bar('b',[q*96,150,-24],[q*96,0,-84],9);B.bar('b',[q*96,90,-24],[q*96,0,-54],7)}
  for(let j=0;j<4;j++)B('b',0,0,34+j*8,150-j*8,8-j*2,8);for(const q of[-1,1])B('y',q*60,0,64,3,14,3);
  for(const x of[-140,140]){B('b',x,0,0,56,120,120);B('w',x,120,0,60,4,124);for(let j=1;j<4;j++)B('w',x,j*30,0,58,2,122);win(B,x,6,60.5,50,110,5,12);roof(B,x-10,124,-30,2);B('d',x,0,61,18,20,3);B('w',x,20,64,26,3,10)}
  B('b',-112,84,0,24,14,16);B('b',112,84,0,24,14,16);mast(B,-140,124,40,46);mast(B,150,124,40,30);for(let j=0;j<5;j++)B('w',88+j*13,0,96,2,9,34)},
 // 4 coffin works: rock goes in on the right, coffins come out in front
 B=>{B('b',0,0,0,280,60,170);seams(B,0,0,85.5,280,60,10);B('w',0,58,0,284,3,174);for(let i=0;i<5;i++){ex([[0,0],[54,0],[0,34]],170,-140+i*54,61,-85,'w');for(let j=0;j<6;j++)B('y',-140.8+i*54,66,-70+j*28,1.6,22,20)}B('w',135,60,0,10,10,170);
  for(let i=0;i<3;i++){const x=-110+i*74;c(x,60,-50,8,140,'b',{seg:24});c(x,200,-50,10,7,'w',{seg:24});for(let j=0;j<3;j++)c(x,110+j*30,-50,9,4,j===1?'y':'w',{seg:24})}B.bar('w',[-110,150,-50],[38,150,-50],3);B.bar('w',[-110,154,-50],[38,154,-50],1.6);
  win(B,0,40,86,270,16,16,1);for(let i=0;i<5;i++){const x=-110+i*52;B('k',x,0,87,30,34,3);B('w',x,34,88,36,4,6);for(const q of[-1,1])B('w',x+q*17,0,88,3,34,5);for(let j=0;j<3;j++)B('y',x-9+j*9,0,98+j*3,5,1.5,11)}
  B('w',-104,64,85.6,60,0.1,1);B('b',160,0,-30,26,92,40);ex([[-24,0],[-10,-26],[10,-26],[24,0]],48,160,118,-54,'w');B('k',160,118,-30,40,2,40);B.bar('b',[160,84,-30],[124,72,-30],14);B.bar('w',[172,96,20],[172,0,60],5);
  roof(B,-120,62,72,1);mast(B,146,63,70,44);word('棺',160,56,-9.4,24)},
 null,
 // 6 hangar: five doors and five black sails, like the unit bays
 B=>{B('b',0,0,0,290,72,140);B('w',0,72,0,296,5,146);B('b',0,77,-20,190,19,96);B('w',0,96,-20,194,5,100);B('b',0,101,-24,110,23,70);B('w',0,124,-24,114,5,74);win(B,0,104,12,100,16,9,1);
  for(let i=0;i<5;i++){const x=-112+i*56;B('k',x,0,71,44,58,3);for(const q of[-1,1])B('w',x+q*24,0,72,5,64,6);B('y',x,60,73,43,4,8);word('0'+(i+1),x,68.6,73.4,8);K.cof([[x,8,76]],40,'y');
   const h=[30,48,74,56,38][i];ex([[-62,0],[58,0],[46,8],[-30,h],[-62,h+20]],5,x+27,77,0,'d',{ry:-PI/2});B('y',x+24.6,77,46,6,3,22)}
  B('w',0,56,84,300,3,3);for(const x of[-146,146])B('w',x,0,84,4,59,4);B('y',30,50,84,14,8,8);B('y',29,34,84,2,16,2);                                                 // the crane in front of the doors
  for(const x of[-150,150])for(let j=0;j<4;j++)B('b',x,0,-50+j*30,14,40-j*4,18);for(let i=0;i<5;i++)B('y',-112+i*56,0,100,3,1.5,34);mast(B,40,129,-30,56)},
 // 7 reactor control: cooling fins, pipes and two tanks
 B=>{B('b',0,0,0,240,58,150);B('w',0,55,0,246,4,156);seams(B,0,0,75.5,240,56,8);win(B,0,6,76,230,46,16,4,'y',.5);B('b',0,58,0,60,120,90);for(let j=0;j<4;j++)B('w',0,70+j*18,0,62,2,92);B('k',0,138,45.5,46,20,2);B('y',0,140,46,40,16,3);B('w',0,178,0,74,12,100);B('k',0,190,0,50,5,70);
  for(const q of[-1,1])for(let i=0;i<6;i++){B('w',q*(42+i*14),58,0,5,112-i*16,120-i*8);B('k',q*(42+i*14),58,60-i*4+1,5.4,(112-i*16)*.4,3)}word('炉',0,108,46.5,34);
  for(const z of[84,92])B('y',0,z===84?10:18,z,250,5,5);for(let i=0;i<7;i++)B('b',-120+i*40,0,88,5,24,16);
  for(const q of[-1,1]){c(q*146,8,-20,17,56,q>0?'w':'y',{seg:24});c(q*146,64,-20,17,8,'b',{r2:9,seg:24});B('b',q*146,0,-20,38,8,38);B('k',q*146,30,-20,34.6,3,34.6,Q);B.bar('w',[q*146,60,-20],[q*118,48,-20],5)}
  roof(B,-14,195,-20,2);mast(B,20,195,30,44)},
 // 8 soul reading: every floor turns a little more
 B=>{for(let i=0;i<6;i++)grp(()=>{const H=bag(),w=220-i*32,d=190-i*28;H('b',0,i*26,0,w,26,d);H('w',0,i*26+23,0,w+2,4,d+2);win(H,0,i*26+3,d/2+.5,w-15,16,12-i*2,1);for(const p of[-1,1])for(const q of[-1,1])H('w',p*(w/2-2),i*26,q*(d/2-2),6,24,6);H('k',0,i*26+27,d/2-6,w*.5,2,4);H.flush()},{ry:i*.13});
  c(0,156,0,3,52,'w',{seg:16});s(0,212,0,8,'y');for(const r of[22,34])rev([[r,-1.4],[r+2.6,-1.4],[r+2.6,1.4],[r,1.4]],r<30?'w':'k',{y:212-(r-22)*.9,cut:null,seg:48});for(let i=0;i<4;i++){const a=i*PI/2+.4;B.bar('w',[0,170,0],[34*Math.sin(a),202,34*Math.cos(a)],1.6)}
  B('b',-130,0,96,40,14,24);B('k',-130,4,108.5,14,8,1);B('w',-130,14,96,44,3,28);
  for(let i=0;i<9;i++){B('w',-70+i*16,0,118,2,12,2);B('w',-70+i*16,0,106,2,12,2)}B('y',-6,12,112,140,2,18);                                                               // the roof over the queue
  B('d',128,0,-60,26,150,14);B('w',128,150,-60,30,4,18);word('魂',128,118,-52.6,22);word('読',128,88,-52.6,22);for(let i=0;i<5;i++)B('y',128,12+i*9,-52.6,14,3,1);mast(B,-134,17,92,38)}];
// building k in its own place. Returns the group that can be left out when the camera is far away
export function building(k,M){const B=bag();deck(k,B);BLD[k]?.(B,M);B.flush()}

// ---- one road behind the buildings. It climbs a bank to each deck. One strip, no parts of its own except lamps and stones
export const ZR=-300;
export function road(M,groundAt){const N=1440,X={},g0=[-330,-300,-270].map(z=>ground(M,[z],N)),low=g0[0].map((v,i)=>Math.max(...g0.map(g=>g[i]))),h=low.map((_,i)=>{let a=0;for(let k=-3;k<=3;k++)a=Math.max(a,low[(i+k+N)%N]);return a+2});
 const sm=a=>{let r=a;for(let n=0;n<4;n++)r=r.map((_,i)=>(r[(i+N-1)%N]+2*r[i]+r[(i+1)%N])/4);return r},R=sm(h);
 const rad=i=>{const u=(i/N*8)%8,k=Math.round(u)%8,d=Math.abs(u-Math.round(u))*Q*11150,e=Math.max(0,Math.min(1,(d-WID[k]/2-30)/900)),f=e*e*(3-2*e);return Math.max(R[i%N],(M.ground[k]-8)*(1-f)+R[i%N]*f)};
 const P=[],I=[],W=[],m=8;for(let i=0;i<N;i++){const th=i/N*TAU,r=rad(i),H=Math.max(14,r-low[i]+40);const S=[[-15-H*.8,-H],[-15,-3],[-11,-3],[-11,0],[11,0],[11,-3],[15,-3],[15+H*.8,-H]];for(const[z,y]of S)P.push((r+y)*Math.sin(th),(r+y)*Math.cos(th),ZR+z);
  for(let j=0;j<m-1;j++){const A=i*m+j,C=(i+1)%N*m+j;I.push(A,C,A+1,A+1,C,C+1)}
  if(i%4===0)for(const q of[-1,1])W.push(new T.Matrix4().makeRotationZ(-th).multiply(new T.Matrix4().makeTranslation(0,r+3,ZR+q*13)).multiply(new T.Matrix4().makeScale(2,9,2)))}
 const ge=new T.BufferGeometry;ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));ge.setIndex(I);const e=put(ge,'r',{soft:1});e.frustumCulled=false;inst(box,W,'y');
 const L=[];for(let i=0;i<N;i++)if(i%2){const p=j=>{const t=j/N*TAU,r=rad(j%N)+.6;return[r*Math.sin(t),r*Math.cos(t),ZR]};L.push([p(i),p(i+1)])}lns(L,1.2,'w');return X}
