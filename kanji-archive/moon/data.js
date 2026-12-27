import {DZ} from './moon.js';
// The places you can tap. at = metres, v = [az, el, height of view], r = rooms, p = where each room is
// sectors lie in the room ring behind the torus and turn with it. th = where a sector is now
export const dview=(q,a)=>{const t=(q+.5)*Math.PI/4+a,x=Math.sin(t),y=Math.cos(t);return{at:[x*2480,y*2480,-1700],az:180-x*30,el:10+y*18,hh:2500}};
const S=(q,ja,en,tx,rows)=>{const a=(q+.5)*Math.PI/4;return{g:'d',q,ja,en,tx,at:[Math.sin(a)*3120,Math.cos(a)*3120,-1500],r:rows,p:[0,1,2].map(j=>{const i=q*3+j,b=(i+.5)*Math.PI/12;return[2990*Math.sin(b),2990*Math.cos(b),DZ(i)-20]})}};
const H=[840,170,260,260,300,240,280,280];
const B=(k,ja,en,tx,rows,p)=>({g:'s',k,ja,en,tx,hq:k,v:[24,16,k===4?1050:k?520:720],r:rows,lp:p});
export const PUPIL=[0,0,-47];
export const SEC={
// the kanji archive, right behind the pupil. PUPIL = middle of the pupil of the open eye
archive:{g:'a',ja:'漢字保管庫',en:'Kanji archive',tx:'When a coffin arrives, the company erases the name from the soul. The words have to go somewhere. They go here, one coffin for each kanji.',at:[0,0,-330],v:[82,10,2300],r:[],say:[['2,136 kanji on five rings','Each one hangs in its own coffin, right behind the pupil of the eye.'],['White','A kanji that is not learned yet hangs in a bare white coffin.'],['Sealed in yellow','When a kanji is complete, its coffin is vacuum sealed in a yellow bag.']]},
A:S(0,'指令区','Command','The ones who steer the moon.',['A1','A2','A3']),B:S(1,'観測区','Targets','They decide what the ship hunts.',['B1','B2','B3']),C:S(2,'受入区','Arrival','Souls arrive here and get a coffin.',['C1','C2','C3']),D:S(3,'積荷区','Cargo','Coffins go through six doors into the closed torus.',['D1','D2','D3']),E:S(4,'発進区','Launch','Nine ships leave from here.',['E1','E2','E3']),F:S(5,'機体区','Robots','Home of the five chosen units.',['F1','F2','F3']),G:S(6,'動力区','Power','Keeps the two rings turning.',['G1','G2','G3']),H:S(7,'居住区','Crew','Where the crew rests and remembers.',['H1','H2','H3']),
eye:{g:'e',ja:'瞳','en':'Eye',tx:'A wall of 88 columns that opens, blinks and speaks.',at:[0,0,500],v:[22,10,4300],r:['N01','N02','N03','N04'],p:[[0,1150,650],[820,0,560],[0,0,270],[-1150,-500,650]]},
ring:{g:'e',ja:'魂環',en:'Soul ring',tx:'Closed all the way round. Inside, 479 million coffins stream around it on plates, and nothing else.',at:[-1500,-400,0],v:[-34,16,6000],r:['N05'],p:[[-2310,0,800]]},
reactor:{g:'e',ja:'主機',en:'Reactor',tx:'It pushes the whole moon, and burns rock from inside it.',at:[0,0,-3900],v:[78,14,6400],r:['N06','N07','N08'],p:[[0,1700,-2800],[0,0,-3900],[0,2150,-5200]]},
works:{g:'e',ja:'推力支柱',en:'Thrust beams',tx:'They push the rock, and bring a little of it back to burn.',at:[1900,800,-5400],off:-1300,v:[64,16,7600],r:['N09','N10','N11'],p:[[963,2326,-5500],[2498,1035,-5736],[3128,-1296,-6594]]},
exhaust:{g:'e',ja:'噴口',en:'Exhaust',tx:'From the accelerator to the nozzle, 5.6 km wide.',at:[0,0,-8500],off:-900,v:[84,9,11500],r:['N12','N13','N14'],p:[[0,900,-6100],[0,2500,-9300],[0,2500,-12300]]},
b1:B(0,'本社','Headquarters','672 m wide. The company sits on its own logo.',['S01','S02','S03'],[[60,300,70],[-190,160,70],[40,110,70]]),b2:B(1,'航法塔','Navigation','Listens where the eye looks.',['S04','S05','S06'],[[-60,86,46],[30,290,20],[30,212,26]]),b3:B(2,'転送局','Transfer station','The first door for a soul.',['S07','S08','S09'],[[0,120,24],[-140,80,62],[140,40,62]]),b4:B(3,'棺工場','Coffin works','The coffins are made of moon.',['S10','S11','S12'],[[160,126,-6],[0,40,88],[100,40,88]]),b5:B(4,'星港','Rock harbour','It catches asteroids and lays them on the moon, layer by layer.',['S13','S14','S15'],[[-206,74,0],[-186,38,163],[186,226,-92]]),b6:B(5,'機体庫','Robot hangar','Five doors to the surface.',['S16','S17','S18'],[[0,40,78],[-60,86,42],[0,112,26]]),b7:B(6,'炉制御局','Reactor control','Keeps the fire asleep.',['S19','S20','S21'],[[0,120,48],[-80,40,78],[100,110,62]]),b8:B(7,'魂読所','Soul reading','Reads one life in four seconds.',['S22','S23','S24'],[[0,140,30],[60,30,98],[-130,8,96]])};
// the train moves, so its place is asked from the model (X.loop). say = what the panel tells, [title, text]
SEC.loop={g:'t',ja:'環状列車',en:'Loop train',tx:'One ring round the moon, with a stop at each of the eight surface buildings. A lap takes 24 minutes. Here it runs six times faster.',at:[0,11100,220],v:[26,11,330],r:[],p:[],say:[
['The rail is above the train','This moon can only hold what moves slower than 33 km/h. The train does 420, so the hooks keep it from flying away.'],
['The cabins roll','A cabin makes one full turn between two stops, so the floor stays under the feet. Numbers upside down mean full speed.'],
['The coffin drums never turn','The cargo does not need to know where down is.'],
['The last frame is empty','It has the opening for a drum, like all the others. The company has never said what it is for.']]};
// vw = buttons for the view, [name, az, el, height]
SEC.patrol={g:'t',ja:'巡回艇',en:'Patrol speeders',tx:'Three open speeders, each with a crew of four robots. They float one metre above a track round the moon, at 120 km/h. Here they run at true speed.',at:[0,11200,430],v:[32,14,13.5],r:[],p:[],vw:[['Side',0,3,11.5],['Front',68,9,12],['Crew',38,26,4.6],['Back',-140,16,12.5]],say:[
['The towers push it down','This moon can only hold what moves slower than 33 km/h. The four black towers blow gas at the sky, so the speeder does not fly away.'],
['The towers are open below too','On a hill they blow up to hold it down. In a dip they blow at the ground to lift it.'],
['The seat holds the coffin','There are no belts. A yellow clamp locks the coffin on the back of each robot, and the coffin holds the robot.'],
['Four seats','Front: one drives, one looks ahead. Back: one reads souls, one collects.'],
['Eight gates','One in front of each surface building, with its number. A lap takes 35 minutes.']]};
export const GROUP=[['a','入口','Way in'],['d','部屋環','Room ring'],['e','主機','Eye and reactor'],['s','地表','Surface buildings'],['t','地表路','On the surface']];
