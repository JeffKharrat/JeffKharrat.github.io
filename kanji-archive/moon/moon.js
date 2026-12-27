// The hollow moon in metres. x right, y up, z out of the eye (the direction of travel). The middle of the donut is 0,0,0.
import * as K from './kit.js';import {hitomi} from './hitomi.js';import {loop} from './train.js';import {patrol} from './speeder.js';import {building,road} from './surface.js';
const {T,V,PI,TAU,b,c,s,tor,ex,rev,beam,ln,lns,truss,ring,bs,grp,rand,pick,inst,mat,put}=K;
const raw=t=>{const r=atob(t),q=new Uint8Array(r.length);for(let i=0;i<r.length;i++)q[i]=r.charCodeAt(i);return q.buffer};
export const R0=2310,TR=750,TZ=787,C0=V(0,0,-1230),CUT={n:{value:V(0,0,1)},off:{value:2e4}};
const pw=(q,p=.8)=>Math.sign(q)*Math.abs(q)**p;const tp=(v,k=0)=>[R0+(TR+k)*pw(Math.cos(v)),(TZ+k)*pw(Math.sin(v))];
export const dk=k=>{const a=k*PI/4;return[Math.sin(a),Math.cos(a)]};           // direction of support k, clockwise from the top
const Z=y=>(130-y)*3;                                                          // depth in the older plans to metres
// natural rock outside, steps inside. The half that faces the camera can be cut away; the cut is hatched
function rock(M){const n=M.rows,m=M.cols,q=new Int16Array(raw(M.P)),P=new Float32Array(q),I=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++){const e=(i+1)%n,f=(j+1)%m,A=i*m+j,B=i*m+f,D=e*m+j,E=e*m+f;I.push(A,B,D,B,E,D)}
 readGround(M,q);const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(new T.BufferAttribute(new Uint32Array(I),1));g.computeVertexNormals();
 const e=new T.Mesh(g,new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:{n:CUT.n,off:CUT.off,c0:{value:C0},px:K.PXU,plain:K.PLAIN,lm:{value:layerMap()},fresh:NEW},vertexShader:`out vec3 wp,nn;void main(){wp=position;nn=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`precision highp float;in vec3 wp,nn;uniform vec3 n,c0;uniform float off,px,plain,fresh;uniform highp sampler2D lm;uniform mat4 projectionMatrix;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
 void main(){float d=dot(wp-c0,n)-off;if(d>0.)discard;vec3 p=wp,N=normalize(nn);if(!FF){ // looking into the rock: this is the cut
   vec3 D=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);p=wp-D*d/dot(D,n);float h=mod((gl_FragCoord.x+gl_FragCoord.y)/px,9.);o0=vec4(h<1.?vec3(.17,.27,.76):vec3(.055,.12,.50),3.*4.+2.);if(plain>.5)o0.rgb=vec3(.30,.27,.25);
   vec3 q=p-c0;float r=length(q),R=texture(lm,vec2(atan(q.y,q.x)/6.28318+.5,acos(q.z/r)/3.14159)).r,ang=acos(-q.y/r);
   if(R>9000.){float w=sin(q.x*.0011+q.y*.0017)+sin(q.y*.0031-q.x*.0023+q.z*.002)*.6,e=R-r,k=(e+w*45.)/170.,f=fwidth(e)/170.;if(k<5.&&e>-60.){bool pl=plain>.5;float od=mod(floor(max(k,0.)),2.);vec3 a=pl?mix(vec3(.47,.44,.41),vec3(.38,.355,.33),od):mix(vec3(.13,.25,.76),vec3(.08,.165,.62),od);if(k<1.&&ang<fresh)a=vec3(.85,.64,.07);float g=abs(fract(k+.5)-.5);if(k>.5&&g<f*.6*px)a=pl?vec3(.22,.2,.19):vec3(.62,.70,.97);o0.rgb=a;}}
   N=n;}
  else{float l=dot(N,normalize(vec3(-.35,.75,.55)))*.5+.5;bool inn=dot(wp-c0,N)<0.;float q=l*7.,w=fwidth(q);float ln=w<.9?1.-smoothstep(.6,1.4,abs(fract(q+.5)-.5)/max(w,1e-4)/px):0.;l=floor(q+.5)/7.;vec3 a=inn?vec3(.040,.095,.42):vec3(.055,.13,.55),b=inn?vec3(.075,.16,.60):vec3(.14,.25,.80);o0=vec4(mix(mix(a,b,l),vec3(.45,.55,.93),ln*(inn?.25:.6)),(inn?5.:4.)*4.+1.);if(plain>.5)o0.rgb=inn?vec3(.44,.42,.40):vec3(.60,.59,.57);}
  vec4 v=viewMatrix*vec4(p,1.);o1=vec4(N,v.z);}`.replace('FF','gl_FrontFacing')}));e.frustumCulled=false;e.userData.rock=1;put.parent().add(e);return e}
const flat=()=>{const o=[[0,0],[.18,.02],[.26,.5],[.36,1.3],[.33,1.55],[.17,1.72],[.15,1.95],[.08,2.07],[0,2.09]].map(p=>[p[0]/2.09,p[1]/2.09]);const S=new T.Shape([...o,...o.slice(1,-1).reverse().map(p=>[-p[0],p[1]])].map(p=>new T.Vector2(...p)));const g=new T.ExtrudeGeometry(S,{depth:.12,bevelEnabled:false});g.translate(0,-.5,-.06);return g};
const M4=(x,y,z,w,h,d,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromAxisAngle(V(0,0,1),rz),V(w,h,d));
export function build(M,o={}){const X={sec:{},rings:[],cabs:[],put:put.parent()};const sec=(id,fn,g)=>X.sec[id]=grp(fn,g);
 X.rock=rock(M);
 // ---- donut, eight sectors
 const fl=flat();X.a=0;X.spin=grp(()=>{X.torus=torus();
  X.docks=docks();
  roomRing(sec)});
 // ---- eye
 sec('eye',g0=>{g0.scale.setScalar(.87);
  rev([[72,-2840],[84,-2840],[84,-1036],[72,-1036]],'k',{ax:'z',seg:48});
  X.eye=hitomi(fl)});
 // ---- reactor, open on the side of the camera
 const op=62*PI/180,A={ax:'z',a0:op,a:TAU-2*op,cut:'d',seg:96},half=(x,z,Rr,r,m)=>tor(0,0,z,Rr,r,m,'z',TAU-2*op,op-PI/2);
 const roll=fn=>{const g=grp(fn);(X.rolls??=[]).push(g);return g};
 sec('reactor',()=>{roll(()=>{const P=[];for(let i=0;i<=20;i++){const t=-PI/2+i*PI/20;P.push([Math.max(1,1230*Math.cos(t)),-2000+1080*Math.sin(t)])}rev([...P,[1200,-570],[1800,-570],[1920,-760],[1920,-3420],[1800,-3600],[1,-3600]],'b',A);const L=[];for(const t of[op,TAU-op]){const e=t===op?-9:9,pt=(r,z)=>[r*Math.sin(t)+e*Math.cos(t),-(r*Math.cos(t)-e*Math.sin(t)),z];for(let z=-3540;z<-600;z+=110){const u=(z+2000)/1080,r0=Math.abs(u)<1?1240*Math.sqrt(1-u*u):8;L.push([pt(r0,z),pt(1880,z)]);for(let i=0;i<4;i++){const r=rand(r0,1880);L.push([pt(r,z),pt(r,z+110)])}}const S=[];for(let i=0;i<=24;i++){const w=-PI/2+i*PI/24;S.push(pt(1236*Math.cos(w),-2000+1086*Math.sin(w)))}ln(S,3)}lns(L,.8);
   for(let i=0;i<5;i++){half(0,Z(490+i*160),2090,125,i%2?'w':'w');}
   for(let j=0;j<5;j++)for(let i=0;i<16;i++){const q=op+(TAU-2*op)*(i+.5)/16,t=(-56+j*28)*PI/180,p=k=>[1230*k*Math.cos(t)*Math.sin(q),-1230*k*Math.cos(t)*Math.cos(q),-2000+1080*k*Math.sin(t)];beam(p(1),p(.8),40,i%5==2?'y':'w')}});
   X.fire=grp(()=>{s(0,0,0,370,'y');for(let i=0;i<3;i++)tor(0,0,0,500+i*110,i?7:16,i?'y':'w',['x','y','z'][i])},{z:-2000})},{z:-1900});
 mount(sec,A,roll,half);archive(sec,A,roll,half);
 const bell=[[2330,250],[2420,235],[2560,300],[2800,430],[3150,580],[3600,730],[4080,850],[4560,930]].map(([y,r])=>[r*3,Z(y)]);
 sec('exhaust',()=>{roll(()=>{rev([[640,-5500],[760,-5500],[760,-6700],[640,-6700]],'b',{...A,cut:'w'});for(let i=0;i<6;i++){const z=-5620-i*185;rev([[760,z],[1010,z],[1010,z-90],[760,z-90]],'w',A)}
   rev([...bell,...bell.slice().reverse().map(([r,z])=>[r+110,z])],'b',{...A,cut:'w'});[[2800,464],[3150,614],[3600,764],[4080,884],[4480,935]].forEach(([y,r])=>rev([[r*3-10,Z(y)],[r*3+90,Z(y)],[r*3+90,Z(y)-140],[r*3-10,Z(y)-140]],'w',A))});
  });
 // ---- thrust beams, mills and cutters
 sec('works',()=>{for(let k=0;k<8;k++){const a=(k+.5)*PI/4,e=V(Math.sin(a),Math.cos(a),0),p=e.clone().multiplyScalar(1960).setZ(-4800),d=e.clone().multiplyScalar(.62).setZ(-.78).normalize(),w=p.clone().sub(C0),B=w.dot(d),t=-B+Math.sqrt(B*B-w.lengthSq()+6500*6500),q=p.clone().addScaledVector(d,t);truss([...p],[...q],270,'b',1);ln([[...p],[...q]],2,'y');X.beams??=[];X.beams.push([p,q]);
   if(!o.noburn){const g=grp(()=>{b(0,-160,0,520,320,420,'w');b(0,-60,0,540,60,440,'k');tor(0,0,330,170,60,'y','z')});g.position.copy(p.clone().addScaledVector(d,t*.96));g.quaternion.setFromUnitVectors(V(0,0,1),d)}}
  if(!o.noburn)X.stones=inst(new T.IcosahedronGeometry(75,0),Array.from({length:64},()=>new T.Matrix4()),'w')});
 // ---- supports with elevators
 X.collar=sec('collar',()=>{for(const q of[-1,1])rev([[3135,q*330-55],[3240,q*330-55],[3240,q*330+55],[3135,q*330+55]],'w',{ax:'z',seg:192});rev([[3205,-280],[3240,-280],[3240,280],[3205,280]],'b',{ax:'z',seg:192});for(const q of[-1,1]){const P=[];for(let i=0;i<=192;i++){const a=i/192*TAU;P.push([3244*Math.sin(a),3244*Math.cos(a),q*120])}ln(P,2,'y')}});
 X.sup=[];X.supG=grp(()=>{for(let k=0;k<8;k++){const[x,y]=dk(k),g=M.ground[k],p=[x*3250,y*3250,0],q=[x*(g-520),y*(g-520),0];grp(()=>{truss(p,q,470,'b',1);ln([p,q],2.4,'y');{const f=3290,e=b(0,-60,0,900,120,900,'w');e.position.set(x*f,y*f,0);e.rotation.z=-k*PI/4}grp(o=>{for(const q of[-1,1]){b(0,-60,q*300,900,120,300,'w');b(q*300,-60,0,300,120,300,'w')}o.position.set(x*(g-560),y*(g-560),0);o.rotation.z=-k*PI/4})});X.cabs.push([x,y,g,[.18,.47,.76].map(()=>{const e=b(0,0,0,250,330,250,'y');e.rotation.z=-k*PI/4;return e})])}})
 // ---- eight buildings, at their true size
 const win=(x,y,z,w,h,nx,ny,m='y')=>{const L=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)if(rand()<.6)L.push([x-w/2+w*(i+.5)/nx,y+h*(j+.3)/ny,z,w/nx*.5,h/ny*.35,2]);bs(L,m)};
 for(let k=0;k<8;k++){const[x,y]=dk(k);sec('b'+(k+1),g=>{if(k===4)X.harbour=harbour(()=>{},win);building(k,M);g.rotation.z=-k*PI/4;g.position.set(x*M.ground[k],y*M.ground[k],0)})}
 // ---- the road behind the buildings
 X.road=grp(()=>road(M));
 // ---- the loop train, in front of the eight buildings
 sec('loop',()=>{X.loop=loop(M,{rate:o.rate||6,start:62})});
 // ---- the patrol speeders, on their track in front of the train
 sec('patrol',()=>{X.patrol=patrol(M,{start:62})});
 // ---- everything that moves. t in seconds, dir = direction of the camera
 const m=new T.Matrix4,q=new T.Quaternion;
 X.update=(t,dir)=>{if(!X.hold)X.a+=(t-(X.t0??t))*.0328;X.t0=t;X.spin.rotation.z=-X.a;const h=Math.hypot(dir.x,dir.y);if(h>.02)X.rolls.forEach(g=>g.rotation.z=Math.atan2(dir.x,-dir.y));X.docks(t);X.loop.update(t);X.patrol.update(t);X.fire.rotation.set(t*.3,t*.2,0);
  X.cabs.forEach(([x,y,g,L],k)=>L.forEach((e,i)=>{const u=((t*.03+i/3+k*.07)%1+1)%1,f=3300+(g-575-3300)*(i%2?u:1-u);e.position.set(x*f,y*f,0)}));
  if(X.stones){for(let i=0;i<64;i++){const[p,e]=X.beams[i%8],u=(((i>>3)/8+t*.05)%1+1)%1;q.setFromAxisAngle(V(.6,.8,0),t+i);m.compose(e.clone().lerp(p,u*.93+.02),q,V(1,1,1));X.stones.setMatrixAt(i,m)}X.stones.instanceMatrix.needsUpdate=true}};
 return X}

// ---- the room ring: 24 blocks of three stacked cubes behind the torus. Down is outwards, so every floor lies on the far side from the axis.
export const TIER=[[1545,2005],[2045,2500],[2540,3060]],ZF=-840;
export const DEP=i=>[[620,820,1290],[760,980,1130],[560,900,1290]][i%3].map((d,j)=>d+[0,60,-50,30][(i*5+j*3)%4]);
export const DZ=i=>ZF-DEP(i)[2];
// everything is gathered per sector first, so the phone draws eight small lists and not two thousand parts
const roomRing=sec=>{
 rev([[1640,-700],[2980,-700],[2980,ZF],[1640,ZF]],'b',{ax:'z',seg:192});
 for(const[r0,r1]of[[2005,2045],[2500,2540]])rev([[r0,ZF],[r1,ZF],[r1,ZF-700],[r0,ZF-700]],'w',{ax:'z',seg:192});
 rev([[3060,ZF-560],[3096,ZF-560],[3096,ZF-640],[3060,ZF-640]],'w',{ax:'z',seg:192});const box=new T.BoxGeometry(1,1,1);
 for(let q=0;q<8;q++)sec('ABCDEFGH'[q],g=>{const L={b:[],w:[],d:[],y:[],s:[],k:[]},N={a:[],b:[]};
  for(let i=q*3;i<q*3+3;i++){const a=(i+.5)*PI/12,D=DEP(i),R=new T.Matrix4().makeRotationZ(-a),B=(x,y,z,w,h,d,m)=>L[m].push(R.clone().multiply(M4(x,y+h/2,z,w,h,d))),p=(x,y,z)=>[x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a),z],ln=(P,k='a')=>P.slice(1).forEach((e,j)=>N[k].push([p(...P[j]),p(...e)]));
   TIER.forEach(([r0,r1],j)=>{const w=2*r0*Math.tan(PI/24)-14,h=r1-r0,d=D[j],zc=ZF-d/2,t=12;
    B(0,r0,ZF-t/2,w,h,t,'d');B(-w/2+t/2,r0,zc,t,h,d,'b');B(w/2-t/2,r0,zc,t,h,d,'b');B(0,r0,zc,w,t,d,'b');B(0,r1-t,zc,w,t,d,j===2?'s':'b');
    const n=j===2?5:4,fh=h/n;for(let f=1;f<=n;f++){const y=r1-t-(f-1)*fh;if(f>1){B(0,y,zc+12,w-2*t,6,d-26,'b');ln([[-w/2+t,y,ZF-d+24],[w/2-t,y,ZF-d+24]])}let x=-w/2+20;while(x<w/2-50){const u=Math.min(rand(46,150),w/2-20-x),k=fh*rand(.45,.8);for(const e of[.2,.62]){const dd=d*rand(.2,.34);B(x+u/2,y-k,ZF-d*(e+.12),u-8,k,dd,pick(['b','b','d','w','d']))}x+=u}}
    // the back of a block: a steel frame, glass and shutters. All of it goes into the same lists as the rooms, so nothing more is drawn one by one
    {const zb=ZF-d,nx=j+3,cw=w/nx;for(let u=0;u<=nx;u++)B(-w/2+u*cw+(u?u===nx?-7:0:7),r0,zb,u%nx?8:14,h,18,'w');for(let f=0;f<=n;f++)B(0,r0+f*fh-(f===n?10:f?4:0),zb,w,f%n?8:10,16,'w');
     for(let u=0;u<nx;u++)for(let f=0;f<n;f++){const x=-w/2+(u+.5)*cw,y=r0+f*fh,q=((u*7+f*5+i*3+j)*37%100)/100;if(q<.3)B(x,y+6,zb+5,cw-10,fh-12,4,'d');else if(q<.38)B(x,y+6,zb+5,cw-10,fh-12,4,'y');else if(q<.7)ln([[x-cw*.3,y+fh*.35,zb-1],[x-cw*.05,y+fh*.75,zb-1]],'b')}
     if(j){B(0,r1-fh+4,zb-26,96,fh*.72,56,'w');B(0,r1-fh+8,zb-56,64,fh*.6,6,'k');B(0,r1-fh*.24,zb-56,70,8,8,'y');}}
    if(j===2){const k=fh*.9;B(0,r1-t-k,ZF-d+70,190,k,120,'y');for(let u=-3;u<=3;u++)for(let e=1;e<9;e++)if(rand()<.6)ln([[u*w/8-18,r1+1,ZF-e*d/9],[u*w/8+18,r1+1,ZF-e*d/9]],'b')}
    ln([[-w/2,r0,ZF-d],[w/2,r0,ZF-d],[w/2,r1,ZF-d],[-w/2,r1,ZF-d],[-w/2,r0,ZF-d]])});
   const w=2*1545*Math.tan(PI/24)/2-40;B(w,1560,ZF-505,26,1490,26,'w');B(w,rand(1700,2800),ZF-505,40,60,40,'y')}
  g.skin=inst(box,L.s,'b');for(const m of'bwdyk')inst(box,L[m],m);lns(N.a,1.8);lns(N.b,1.6)})};

// ---- the torus: a dark hull with real plates on it, a service trench along the front, ribs with clamps. Nothing inside is modelled.
const DEG=PI/180,on=(t,v,k)=>{const[r,z]=tp(v,k);return[r*Math.sin(t),-r*Math.cos(t),z]};
// a frame that stands on the hull at t,v: x along the ring, z away from the hull
const stand=(t,v,k,w,h,d)=>{const p=V(...on(t,v,k)),x=V(Math.cos(t),Math.sin(t),0),y=V(...on(t,v+.01,k)).sub(V(...on(t,v-.01,k))).normalize(),n=x.clone().cross(y).normalize();return new T.Matrix4().makeBasis(x,y,n).setPosition(p).multiply(new T.Matrix4().makeScale(w,h,d))};
const ROWS=[[-58,-44],[-44,-30],[-30,-15],[-15,0],[0,15],[15,30],[30,44],[44,57],[57,70],[70,83],[97,110],[110,123],[123,136],[136,150],[150,165],[165,180],[180,195],[195,210],[210,224],[224,238]];
const torus=()=>grp(()=>{
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,28).rotateX(PI/2);
 for(let q=0;q<8;q++)grp(()=>{const g=.02,a0=PI-(q+1)*PI/4+g,a=PI/4-2*g,P=[],N=72;for(let i=0;i<N;i++)P.push(tp(i/N*TAU));rev(P,'d',{ax:'z',a0,a,seg:256,cut:null});
  const S={b:{p:[],i:[]},d:{p:[],i:[]}},L=[],G={b:[],w:[],y:[]},H={w:[],d:[]};
  // one plate from t0 to t1 and v0 to v1, k thick, with sloped edges
  const plate=(t0,t1,v0,v1,k,m)=>{const{p,i:I}=S[m],n0=p.length/3,rm=tp((v0+v1)/2)[0],nt=Math.max(1,Math.ceil((t1-t0)*rm/170)),nv=3,X=nt+3,Y=nv+3,gt=5/rm,gv=5/800,it=10/rm,iv=10/800;
   for(let y=0;y<Y;y++)for(let x=0;x<X;x++){const ex=x===0||x===X-1,ey=y===0||y===Y-1,ux=x===0?0:x===X-1?1:(x-1)/nt,uy=y===0?0:y===Y-1?1:(y-1)/nv,e=ex||ey,A=t0+gt+(ex?0:it),B=t1-gt-(ex?0:it),C=v0+gv+(ey?0:iv),D=v1-gv-(ey?0:iv);p.push(...on(A+(B-A)*ux,C+(D-C)*uy,e?-3:k))}
   for(let y=0;y<Y-1;y++)for(let x=0;x<X-1;x++){const c=n0+y*X+x;I.push(c,c+1,c+X,c+1,c+X+1,c+X)}};
  const line=(t0,t1,v0,v1)=>{const n=Math.max(1,Math.round(Math.max((t1-t0)*8,Math.abs(v1-v0)*8)));for(let i=0;i<n;i++)L.push([on(t0+(t1-t0)*i/n,v0+(v1-v0)*i/n,5),on(t0+(t1-t0)*(i+1)/n,v0+(v1-v0)*(i+1)/n,5)])};
  ROWS.forEach(([d0,d1],j)=>{const v0=d0*DEG,v1=d1*DEG,vm=(v0+v1)/2,r=tp(vm)[0];line(a0,a0+a,v0,v0);let t=a0;while(t<a0+a-1e-6){let w=pick([150,190,240,300,380])/r;if(a0+a-t-w<130/r)w=a0+a-t;const e=t+w,u=rand();if(e<a0+a-1e-6)line(e,e,v0,v1);
    if(u<.09){ // an open service pit with machines in it
     const n=4+Math.floor(rand(4));for(let i=0;i<n;i++)G[pick(['b','b','w'])].push(stand(t+w*(.14+.72*(i+.5)/n),v0+(v1-v0)*rand(.28,.72),6,w*r*.55/n,rand(40,110),rand(14,34)));G.y.push(stand(t+w*.5,v0+(v1-v0)*.88,8,26,7,12))}
    else if(u<.3){const m=(t+e)/2;plate(t,m,v0,v1,rand(11,20),'b');plate(m,e,v0,v1,rand(11,20),'b');line(m,m,v0,v1)}
    else if(u<.48){plate(t,e,v0,vm,rand(11,20),'b');plate(t,e,vm,v1,rand(11,20),'b');line(t,e,vm,vm)}
    else{const k=rand(12,24);plate(t,e,v0,v1,k,u>.93?'d':'b');
     if(u>.52&&u<.62){const m=t+w*rand(.3,.7);H.w.push(stand(m,vm,k+3,34,34,12));H.d.push(stand(m,vm,k+8,25,25,8));G.y.push(stand(m,vm,k+13,40,5,5))}              // round hatch
     else if(u<.7){const m=t+w*.5;G.w.push(stand(m,vm,k+2,70,46,8));G.b.push(stand(m,vm,k+5,58,34,8))}                                                         // square hatch
     else if(u<.76)for(let i=0;i<5;i++)G.w.push(stand(t+w*(.3+.1*i),vm,k+3,8,80,10))}                                                                            // vents
    t=e}});line(a0,a0+a,83*DEG,83*DEG);line(a0,a0+a,238*DEG,238*DEG);
  // service trench: two curbs, two pipes, a lamp every 130 m
  for(const d of[83.4,96.6]){const[A,B]=[tp((d-.9)*DEG,-4),tp((d+.9)*DEG,-4)];rev([A,B,[B[0],B[1]+44],[A[0],A[1]+44]],'w',{ax:'z',a0,a,seg:200,cut:null})}
  for(const d of[87.4,92.6]){const[r0,z]=tp(d*DEG,12);rev([0,1,2,3,4,5].map(i=>[r0+15*Math.cos(i*PI/3),z+15*Math.sin(i*PI/3)]),'b',{ax:'z',a0,a,seg:200,cut:null})}
  for(let t=a0+.02;t<a0+a;t+=130/R0)G.y.push(stand(t,90*DEG,8,34,9,16));
  for(let t=a0+.05;t<a0+a-.03;t+=.112)G.w.push(stand(t,90*DEG,20,26,150,14));
  for(const m in S){const e=new T.BufferGeometry;e.setAttribute('position',new T.Float32BufferAttribute(S[m].p,3));e.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(S[m].p.length/3*2),2));e.setIndex(S[m].i);put(e,m)}
  for(const m in G)inst(box,G[m],m);inst(cyl,H.w,'w');inst(cyl,H.d,'d');lns(L,.8)});
 // eight ribs, each held by clamps
 const C=[],D=[];for(let k=0;k<8;k++){const P=[],N=72,t=PI-k*PI/4;for(let i=0;i<N;i++)P.push(tp(i/N*TAU,46));rev(P,'w',{ax:'z',a0:t-.02,a:.04,seg:160,cut:'w'});for(let d=-52;d<=232;d+=14.2){C.push(stand(t,d*DEG,46,150,64,34));for(const s of[-1,1])D.push(stand(t+s*44/tp(d*DEG)[0],d*DEG,66,22,22,10))}}
 inst(box,C,'b');inst(cyl,D,'w')});

// ---- loading doors. Carriers leave the cargo rooms (blocks 10 to 12), cross the joint and dock in a lock on the torus. One lock at the fuel line (block 17) lets chosen coffins out.
// A lock has a black wall behind its doors, so the inside of the torus can never be seen.
export const LANES=[[9,-1],[9,1],[10,-1],[10,1],[11,-1],[11,1],[16,0]];
const docks=()=>{const box=new T.BoxGeometry(1,1,1),G={b:[],w:[],y:[],k:[],d:[]},A=V(0,3150,-1000),B=V(0,2925,-560),d=B.clone().sub(A),len=d.length();d.normalize();const x=V(1,0,0),y=d.clone().cross(x).multiplyScalar(-1);if(y.y<0)y.negate();const rot=new T.Matrix4().makeBasis(x,y,x.clone().cross(y));const sg=Math.sign(V(0,0,1).applyMatrix4(rot).dot(d));
 // f(s, side, up, w,h,l): a box on lane L, s metres along the way from the ring to the torus
 const F=LANES.map(([i,o])=>{const a=(i+.5)*PI/12,M=new T.Matrix4().makeRotationZ(-a);return(s,sx,up,w,h,l)=>M.clone().multiply(new T.Matrix4().makeTranslation(...A.clone().addScaledVector(d,s).add(V(o*165+sx,0,0)).addScaledVector(y,up))).multiply(rot).multiply(new T.Matrix4().makeScale(w,h,l))});
 F.forEach((f,i)=>{const out=i===6,c=out?'y':'w';
  for(const[s,l]of[[20,190],[len-8,150]]){const e=s<100?1:-1;                                                    // a house on the ring and a lock on the torus
   for(const q of[-1,1])G.b.push(f(s,q*118,0,24,190,l));G.b.push(f(s,0,88,260,22,l),f(s,0,-88,260,22,l));G.k.push(f(s-e*l*.42,0,0,214,156,6));G.b.push(f(s-e*l*.47,0,0,214,156,8));for(const q of[-1,0,1])G.w.push(f(s-e*l*.5,q*64,0,8,150,10));
   const m=s+e*(l/2+4);for(const q of[-1,1])G[c].push(f(m,q*122,0,34,214,18));G[c].push(f(m,0,98,278,30,18),f(m,0,-98,278,30,18));G.y.push(f(m+e*4,0,124,60,14,14));for(const q of[-1,1])G.w.push(f(s,q*66,102,16,12,l*.86))}
  for(const q of[-1,1])G.w.push(f(len/2+6,q*78,-72,12,12,len-160));for(let k=0;k<9;k++)G.b.push(f(120+k*(len-250)/8,0,-84,220,10,14));for(const s of[165,len-140])for(const q of[-1,1])G.b.push(f(s,q*78,-120,16,80,16))});
 for(const m in G)inst(box,G[m],m);
 const body=inst(box,LANES.map(()=>new T.Matrix4()),'w'),band=inst(box,LANES.flatMap(()=>[0,1,2].map(()=>new T.Matrix4())),'y'),leaf=inst(box,LANES.flatMap(()=>[0,1,2,3].map(()=>new T.Matrix4())),'d'),st=(a,b,u)=>{u=Math.max(0,Math.min(1,(u-a)/(b-a)));return u*u*(3-2*u)};
 for(const e of[body,band,leaf])e.raycast=()=>{};
 return t=>{F.forEach((f,i)=>{let u=((t/16+i*.37)%1+1)%1;const near=st(0,.1,u)*(1-st(.34,.44,u)),far=st(.42,.52,u)*(1-st(.78,.88,u)),p=st(.1,.8,u);let s=10+(len-22)*p,a=near,b=far;if(i===6){s=10+(len-22)*(1-p);a=far;b=near}
   body.setMatrixAt(i,f(s,0,-6,150,112,132));[-46,0,46].forEach((z,k)=>band.setMatrixAt(i*3+k,f(s+z,0,-6,153,115,k===1?8:14)));
   const g=[119,len-87];[a,b].forEach((o,j)=>[-1,1].forEach((q,k)=>leaf.setMatrixAt(i*4+j*2+k,f(g[j],q*(53+o*98),0,106-0*o,158,8))))});
  for(const e of[body,band,leaf])e.instanceMatrix.needsUpdate=true}};

// ---- the eye mount: a cone of steel that holds the eye on the front of the reactor. Closed, nothing goes through it. The room ring turns around it.
const GUL=[[1455,-290],[1400,-560],[1210,-900],[930,-1350],[740,-1850],[660,-2300],[640,-2640]];
const gul=z=>{let i=0;while(i<GUL.length-2&&z<GUL[i+1][1])i++;const[a,b]=[GUL[i],GUL[i+1]],u=Math.max(0,Math.min(1,(z-a[1])/(b[1]-a[1])));return a[0]+(b[0]-a[0])*u};
const mount=(sec,A,roll,half)=>sec('mount',()=>{roll(()=>{rev([...GUL,...GUL.slice().reverse().map(([r,z])=>[r-46,z])],'b',{...A,cut:'w'});for(const z of[-420,-800,-1250,-1750,-2250])half(0,z,gul(z)+34,42,'w');for(let i=0;i<14;i++){const a=A.a0+A.a*(i+.5)/14;for(let j=0;j<GUL.length-1;j++){const f=([r,z])=>[(r+16)*Math.sin(a),-(r+16)*Math.cos(a),z];beam(f(GUL[j]),f(GUL[j+1]),30,'b')}}});
  for(const z of[-900,-1750,-2620])rev([[84,z-16],[gul(z)-46,z-16],[gul(z)-46,z+16],[84,z+16]],'b',{ax:'z',seg:64})});

// ---- the kanji archive: a round hall between the back of the eye and the first wall of the mount. Open to the camera like the cone, so its five layers can be seen.
// Yellow = still sealed, white = learned. Drawn six times bigger than it is, or nobody could find it.
const archive=(sec,A,roll,half)=>sec('archive',()=>roll(()=>{const r=600,z0=-322,dz=112,W=[],Y=[],q=new T.Quaternion,z1=V(0,0,1);
 for(let i=0;i<=5;i++){const z=z0-i*dz;rev([[1,z],[r+34,z],[r+34,z-9],[1,z-9]],i%5?'d':'w',{...A,cut:'w'});half(0,z-4,r+36,i%5?7:15,'y')}
 rev([[r+14,z0],[r+30,z0],[r+30,z0-5*dz],[r+14,z0-5*dz]],'b',{...A,cut:'w'});
 for(let i=0;i<5;i++)for(let k=0;k<3;k++)for(let j=0;j<40;j++){const a=A.a0+.05+(A.a-.1)*(j+.5)/40,R=r-14-(2-k)*130,m=new T.Matrix4().compose(V(R*Math.sin(a),-R*Math.cos(a),z0-9-(i+.5)*(dz-0)+4),q.setFromAxisAngle(z1,a).clone(),V(20+k*7,18,76));(rand()<[.72,.5,.3,.14,.05][i]?W:Y).push(m)}
 const g=new T.BoxGeometry(1,1,1);inst(g,W,'w');inst(g,Y,'y')}));

// ---- the outside of the rock: distance from the middle of the moon to the ground, in any direction. The columns of the model lie at equal angles.
let GR=null;const TH=(x,y,z)=>Math.acos(z/Math.hypot(x,y,z));
const readGround=(M,q)=>{const m=M.cols,n=M.rows,at=(i,j)=>{const k=(i*m+j)*3;return[q[k]-C0.x,q[k+1]-C0.y,q[k+2]-C0.z]};const p0=Math.atan2(at(0,0)[1],at(0,0)[0]);let e=0;while(e<n-1&&TH(...at(e+1,0))<TH(...at(e,0)))e++;
 GR=(x,y,z)=>{const L=Math.hypot(x,y,z),t=Math.acos(z/L),f=(((Math.atan2(y,x)-p0)/TAU%1+1)%1)*m,j=Math.floor(f)%m,u=f-Math.floor(f);const R=[j,(j+1)%m].map(c=>{for(let i=0;i<e;i++){const a=at(i,c),b=at(i+1,c),ta=TH(...a),tb=TH(...b);if(t<=ta&&t>=tb){const k=(ta-t)/((ta-tb)||1);return Math.hypot(...a)*(1-k)+Math.hypot(...b)*k}}return 0});return R[0]&&R[1]?R[0]*(1-u)+R[1]*u:0}};
export const groundAt=(...d)=>GR(...d);
// a small map of the ground for the drawing of the layers in the cut rock
const layerMap=()=>{const w=128,h=64,D=new Uint16Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=(y+.5)/h*PI,p=(x+.5)/w*TAU-PI;D[y*w+x]=T.DataUtils.toHalfFloat(GR(Math.sin(t)*Math.cos(p),Math.sin(t)*Math.sin(p),Math.cos(t)))}const e=new T.DataTexture(D,w,h,T.RedFormat,T.HalfFloatType);e.minFilter=e.magFilter=T.LinearFilter;e.wrapS=T.RepeatWrapping;e.needsUpdate=true;return e};
export const NEW={value:0};                                                    // how far the newest layer has come, as an angle from the harbour

// ---- the rock harbour, in its own metres: y is away from the ground. Six curved arms stand like an open hand, and a net on six lines brings the rock down into it.
export const HAND={r:95,y:30,c:225,R:118};
const RIB=[[0,0],[62,54],[100,130],[106,205],[84,270],[40,318]];
const lump=(R,det,seed)=>{let sd=seed;const r=()=>(sd=sd*16807%2147483647)/2147483647,g=new T.IcosahedronGeometry(R,det),P=g.attributes.position,p=V(0,0,0),C=Array.from({length:8},()=>[V(r()-.5,r()-.5,r()-.5).normalize(),.25+r()*.4]);for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).normalize();let h=.98+.13*Math.sin(p.x*3.1+seed)*Math.cos(p.y*4.3)+.06*Math.sin(p.z*7+p.x*5)+.035*Math.sin(p.y*13+p.z*11);for(const[c,w]of C){const d=p.distanceTo(c)/w;if(d<1)h-=.17*(1-d*d)}P.setXYZ(i,p.x*R*h*1.05,p.y*R*h*.9,p.z*R*h)}return g};
const harbour=(pad,win)=>{const X={};pad(480,360);
 c(0,0,0,126,30,'b',{seg:64});c(0,24,0,130,8,'w',{seg:64});c(0,30,0,74,3,'k',{seg:48});tor(0,34,0,78,5,'y','y');                                    // the quay, and the pit where the lines run in
 for(let i=0;i<6;i++)grp(()=>{b(0,0,150,40,46,40,'b');c(0,34,176,15,46,'w',{ax:'x'});c(0,34,176,16,12,'y',{ax:'x'})},{ry:i*PI/3+PI/6});              // six winches
 b(-186,0,126,90,34,72,'b');win(-186,4,163,84,28,8,2);b(186,0,-130,30,206,30,'w');b(186,206,-130,76,20,76,'w');b(186,210,-130,78,9,78,'k');              // customs and the tower
 b(-206,58,0,64,6,96,'w');beam([-170,0,-36],[-200,58,-36],7,'b');beam([-170,0,36],[-200,58,36],7,'b');for(const q of[-1,1])b(-206,64,q*44,64,8,3,'y');           // the catch deck
 b(188,0,126,70,22,50,'b');win(188,3,152,64,18,6,1);
 X.arms=Array.from({length:6},(_,i)=>{const a=i*PI/3,piv=grp(()=>{},{x:HAND.r*Math.sin(a),y:HAND.y,z:HAND.r*Math.cos(a),ry:a});const arm=grp(()=>{for(let j=0;j<RIB.length-1;j++){beam([0,RIB[j][1],RIB[j][0]],[0,RIB[j+1][1],RIB[j+1][0]],22-j*2.4,j%2?'w':'b')}s(0,0,0,20,'w');for(let j=1;j<RIB.length-1;j++)b(0,RIB[j][1]-8,RIB[j][0],28-j*3,16,28-j*3,'w');s(0,RIB[5][1],RIB[5][0],11,'y')});piv.add(arm);return arm});
 const g=lump(HAND.R,4,11);X.rock=new T.Mesh(g,mat('w',{soft:1}));X.rock.raycast=()=>{};put.parent().add(X.rock);
 X.net=grp(()=>{const w=new T.IcosahedronGeometry(HAND.R*1.09,2),P=w.attributes.position,L=[],seen={};for(let i=0;i<P.count;i+=3)for(let j=0;j<3;j++){const A=[0,1,2].map(k=>P.array[(i+j)*3+k]),B=[0,1,2].map(k=>P.array[(i+(j+1)%3)*3+k]),k=[A,B].map(p=>p.map(v=>v.toFixed(0)).join()).sort().join('|');if(!seen[k]){seen[k]=1;L.push([A,B])}}lns(L,1.8,'y')});
 X.lines=inst(new T.BoxGeometry(1,1,1),Array.from({length:6},()=>new T.Matrix4()),'y');X.bits=inst(new T.IcosahedronGeometry(1,1),Array.from({length:80},()=>new T.Matrix4()),'w');for(const e of[X.lines,X.bits])e.raycast=()=>{};return X};
