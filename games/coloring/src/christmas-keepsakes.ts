// Christmas scenes in a 600 × 450 art box. Parts stack from back to front.
import { C, circle, ellipse, n, rect, rrect, type ColorTool } from './levels';

function part(id: string, d: string, color: string, detail?: string) {
  return { id, d, color, detail };
}
type Part = ReturnType<typeof part>;
const sky = (color: string) => part('sky', rect(0, 0, 600, 450), color);
const row = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join(' ');

function star(x: number, y: number, r: number) {
  return row(10, i => {
    const a = i * Math.PI / 5 - Math.PI / 2;
    const radius = i % 2 ? r * 0.46 : r;
    return (i ? 'L' : 'M') + n(x + radius * Math.cos(a)) + ' ' + n(y + radius * Math.sin(a));
  }) + ' Z';
}

function fir(x: number, y: number, s: number) {
  return 'M' + [[0,0],[21,34],[12,32],[32,64],[20,61],[44,99],[0,90],[-44,99],[-20,61],[-32,64],[-12,32],[-21,34]]
    .map(([dx,dy]) => [n(x + dx*s),n(y + dy*s)].join(' ')).join(' L') + ' Z';
}

function parcel(id: string, x: number, y: number, w: number, h: number, color: string): Part[] {
  const mid = x + w/2;
  return [
    part(id, rrect(x,y,w,h,4), color, `M${x} ${y+10} h${w}`),
    part(id+'-silk', rect(mid-6,y,12,h), C.gold),
    part(id+'-bow', `M${mid} ${y} c-32 1 -29 -31 -13 -21 q10 6 13 21 c29 1 32 -31 15 -21 q-10 5 -15 21 Z`, C.red),
  ];
}

const stage = [
  sky(C.navy),
  part('backdrop-stars', [[123,71],[204,115],[393,77],[467,113],[153,201],[422,219]].map(([x,y]) => star(x,y,12)).join(' '), C.gold),
  part('scenery', fir(154,175,1.5)+fir(460,167,1.65), C.forest),
  part('boards', rect(0,337,600,113), C.wood, 'M0 377 H600 M0 422 H600 M120 337 l-54 113 M480 337 l54 113 M230 337 l-18 113 M370 337 l18 113'),
  part('curtains', 'M0 0 H140 Q144 104 53 204 Q69 269 92 340 Q63 359 41 343 Q17 359 0 346 Z M600 0 H460 Q456 104 547 204 Q531 269 508 340 Q537 359 559 343 Q583 359 600 346 Z', C.red, 'M85 0 Q98 108 43 191 M37 0 Q55 106 30 193 M36 222 Q34 304 41 343 M515 0 Q502 108 557 191 M563 0 Q545 106 570 193 M564 222 Q566 304 559 343'),
  part('cords', 'M0 188 L54 198 L60 211 L0 206 Z M600 188 L546 198 L540 211 L600 206 Z', C.gold),
  part('legs', rect(255,283,37,90)+rect(308,283,37,90), C.navy),
  part('boots', 'M248 343 H295 V391 H218 Q210 369 248 366 Z M305 343 H352 V366 Q391 369 382 391 H305 Z', C.black, 'M249 355 h44 M307 355 h44 M222 382 h71 M307 382 h70'),
  part('arms', rrect(209,185,40,99,17)+rrect(351,185,40,99,17), C.red),
  part('gloves', circle(229,287,18)+circle(371,287,18), C.cream),
  part('coat', 'M249 182 Q300 168 351 182 L361 312 Q299 331 239 312 Z', C.red),
  part('shoulders', rrect(205,181,49,22,9)+rrect(346,181,49,22,9), C.gold, 'M217 192 v9 M230 192 v9 M359 192 v9 M373 192 v9'),
  part('frogging', row(3,i => `M264 ${211+i*23} q36 13 72 0 v8 q-36 14 -72 0 Z`), C.gold),
  part('belt', rect(241,282,118,19), C.black),
  part('buckle', rrect(284,279,32,25,4), C.gold),
  part('curls', circle(246,141,21)+circle(244,167,19)+circle(354,141,21)+circle(356,167,19), C.white),
  part('face', rrect(250,100,100,85,23), C.peach, 'M265 128 q7 -7 14 0 M321 128 q7 -7 14 0 M272 135 v4 M328 135 v4'),
  part('jaw', rrect(278,159,44,32,5), C.white,'M279 172 h42 M292 162 v10 M307 162 v10'),
  part('whiskers','M300 149 C282 132 274 159 258 146 Q266 174 300 156 Q334 174 342 146 C326 159 318 132 300 149 Z', C.black),
  part('hat', 'M244 115 L237 39 Q300 18 363 39 L356 115 Z', C.navy,'M244 51 Q300 34 356 51'),
  part('hat-band', rect(242,96,116,18), C.red),
  part('crest', star(300,70,23), C.gold),
  ...parcel('left-gift',82,322,87,53,C.mint), ...parcel('right-gift',438,337,80,59,C.pink),
];

function penguin(id: string, x: number, y: number, scarf: string, hat: string): Part[] {
  // Anchor at the center of the face.
  return [
    part(id+'-feet', ellipse(x-22,y+113,23,10)+ellipse(x+22,y+113,23,10), C.orange),
    part(id+'-wings', `M${x-32} ${y+34} q-34 8 -44 52 q9 14 48 -20 Z M${x+32} ${y+34} q34 8 44 52 q-9 14 -48 -20 Z`, C.navy),
    part(id+'-coat', ellipse(x,y+43,49,73), C.navy),
    part(id+'-bib', `M${x} ${y-5} c-29 -25 -48 18 -26 39 c-36 45 -9 71 26 71 c35 0 62 -26 26 -71 c22 -21 3 -64 -26 -39 Z`, C.white, `M${x-21} ${y+7} q5 -7 10 0 M${x+11} ${y+7} q5 -7 10 0`),
    part(id+'-beak', `M${x-12} ${y+16} q12 -6 24 0 l-12 13 Z`, C.orange),
    part(id+'-scarf', `M${x-40} ${y+32} q40 12 80 0 v14 l-12 4 9 24 -17 6 -13 -27 q-24 3 -47 -7 Z`, scarf),
    part(id+'-cap', `M${x-43} ${y-19} q4 -51 48 -49 q32 2 44 48 q-48 -9 -92 1 Z`, hat, `M${x-17} ${y-28} q2 -22 15 -31 M${x+14} ${y-27} q1 -19 -7 -30`),
    part(id+'-brim', rrect(x-46,y-26,92,17,7), scarf),
    part(id+'-pompom', circle(x+6,y-72,12), C.cream),
    part(id+'-songbook', `M${x-37} ${y+61} q20 -2 37 9 q17 -11 37 -9 v32 q-21 0 -37 10 q-17 -10 -37 -10 Z`, hat, `M${x} ${y+70} v32 M${x-28} ${y+72} l17 4 M${x+12} ${y+76} l17 -4`),
  ];
}
const choir = [
  sky(C.navy), part('moon',circle(488,71,39),C.cream),
  part('starlight', [[44,43],[128,78],[208,34],[346,41],[403,96],[561,126]].map(([x,y])=>star(x,y,10)).join(' '),C.gold),
  part('forest',row(7,i=>fir(i*103,96+(i%3)*19,1.35)),C.forest),
  part('snowbank','M0 224 Q98 183 207 210 T427 201 Q520 182 600 202 V450 H0 Z',C.white,'M12 361 q26 -8 50 -2 M215 396 q30 -9 57 -1 M490 418 q30 -8 65 -4'),
  ...penguin('alto',131,244,C.red,C.forest), ...penguin('tenor',465,239,C.gold,C.red),
  ...penguin('soloist',299,277,C.mint,C.purple),
  part('music','M239 118 v38 c-16 -4 -22 12 -11 16 q14 3 18 -10 v-28 l17 -5 v19 c-15 -3 -20 12 -10 16 q14 3 17 -10 v-46 Z M339 175 v27 c-16 -3 -20 13 -10 16 q15 3 17 -11 v-21 q8 9 17 6 q-6 -16 -24 -22 Z',C.gold),
];

const digits = [
  'm0 1 q0 -2 3 -2 t3 2 v8 q0 2 -3 2 t-3 -2 Z', 'm1 2 3 -3 v12',
  'm0 1 q3 -5 6 -1 q2 3 -2 6 l-4 5 h7', 'm0 0 q7 -4 7 1 q0 3 -4 4 q5 -1 4 4 q-2 4 -7 1',
  'm5 -1 -5 8 h7 m-2 -8 v12', 'm7 -1 h-6 v5 q8 -2 6 5 q-2 4 -7 1',
  'm6 -1 q-7 1 -6 9 q0 4 4 3 q5 -1 2 -6 q-3 -2 -6 1', 'm0 -1 h7 l-5 12',
  'm3 5 c-7 -3 -2 -10 2 -6 q4 3 -2 6 c-8 4 -1 9 3 5 q3 -3 -3 -5',
  'm0 11 q7 -2 7 -9 q-1 -5 -5 -3 q-4 2 -1 6 q3 2 6 -1',
];
function adventDoor(i: number) {
  const x = 99 + i%6 * 68, y = 168 + Math.floor(i/6)*57;
  const label = String(i+1);
  const number = Array.from(label, (d,j) => `M${x+28-(label.length-1)*5+j*11} ${y+16} ${digits[+d]}`).join(' ');
  return part('door-'+(i+1),rrect(x,y,61,50,6),[C.red,C.mint,C.cream,C.sky][(i+Math.floor(i/6))%4],
    number + ` M${x+9} ${y+38} h42 M${x+8} ${y+8} v8`);
}
const advent = [
  sky(C.sky), part('distant-firs',fir(36,158,1.8)+fir(559,139,2.1),C.forest),
  part('drift','M0 360 Q135 322 301 357 T600 345 V450 H0 Z',C.white),
  part('cabinet',rrect(81,132,438,275,9),C.wood),
  part('gable','M66 149 L300 20 L534 149 V158 H66 Z',C.red,'M91 143 L300 31 L509 143 M135 137 l32 -17 M433 120 l32 17'),
  part('roof-snow','M49 143 L294 10 Q300 6 306 10 L551 143 Q547 155 535 151 L493 129 Q484 150 474 121 L388 75 Q377 90 369 65 L300 28 L186 89 Q179 112 167 100 L68 154 Q50 164 49 143 Z',C.white),
  part('clock-rim',circle(300,95,49),C.gold),
  part('clock-face',circle(300,95,38),C.cream, row(12,i=>{
    const a=i*Math.PI/6;
    return `M${n(300+29*Math.sin(a))} ${n(95-29*Math.cos(a))} l${n(4*Math.sin(a))} ${n(-4*Math.cos(a))}`;
  })+' M283 82 L300 95 V72'),
  part('gable-stars',star(202,118,18)+star(398,118,18),C.yellow),
  ...Array.from({length:24},(_,i)=>adventDoor(i)),
  part('plinth',rrect(66,403,468,22,8),C.tan,'M80 415 H520'),
];

function bauble(id: string, x: number, y: number, r: number, color: string, motif: 'candle'|'fir'|'flake') {
  const parts = [
    part(id+'-cord',rect(x-3,0,6,y-r),C.gold),
    part(id+'-cap',rrect(x-16,y-r-11,32,21,4),C.gold,`M${x-7} ${y-r-7} v9 M${x+6} ${y-r-7} v9`),
    part(id+'-glass',circle(x,y,r),color,`M${x-r*.79} ${y-r*.13} q3 -20 17 -31`),
    part(id+'-medallion',circle(x,y,r*.67),C.cream),
  ];
  if (motif==='candle') parts.push(
    part('wax',rrect(x-13,y-7,26,41,5),C.red,`M${x-12} ${y+1} q5 9 10 0 t14 0 M${x-11} ${y+22} l22 -11`),
    part('flame',`M${x} ${y-9} q-20 -7 1 -31 q1 8 7 13 q8 14 -8 18 Z`,C.gold));
  if (motif==='fir') parts.push(part('tree',fir(x,y-49,.84),C.forest,`M${x-13} ${y-12} q14 10 25 5 M${x-21} ${y+10} q20 12 42 4`),part('topper',star(x,y-46,11),C.gold));
  if (motif==='flake') {
    const branch = (angle:number) => {
      const pt = (a:number,b:number) => n(x+a*Math.cos(angle)-b*Math.sin(angle))+' '+n(y+a*Math.sin(angle)+b*Math.cos(angle));
      return 'M'+[[0,-4],[17,-4],[25,-15],[31,-13],[26,-4],[37,-4],[41,0],[37,4],[26,4],[31,13],[25,15],[17,4],[0,4]].map(([a,b])=>pt(a,b)).join(' L')+' Z';
    };
    parts.push(part('crystal',row(6,i=>branch(i*Math.PI/3)),C.sky),part('crystal-heart',circle(x,y,9),C.blue));
  }
  parts.push(part(id+'-beads',row(7,i=>{
    const a=(32+i*19.3)*Math.PI/180;
    return circle(n(x+r*.84*Math.cos(a)),n(y+r*.84*Math.sin(a)),4);
  }),C.gold));
  return parts;
}
function sprig(x:number,y:number,dx:number,dy:number) {
  const len=Math.hypot(dx,dy);
  const point=(along:number,across:number)=>n(x+dx*along-dy/len*across)+' '+n(y+dy*along+dx/len*across);
  const edge=(side:number)=>row(6,i=>' L'+point((i+0.25)/6,side*(25-2*i))+' L'+point((i+0.5)/6,side*(10-i)));
  return 'M'+point(0,0)+edge(1)+' L'+point(1,0)+' '+Array.from({length:6},(_,j)=>{const i=5-j;return 'L'+point((i+.5)/6,-(10-i))+' L'+point((i+.25)/6,-(25-2*i));}).join(' ')+' Z';
}
const ornaments = [
  sky(C.mint),
  part('twinkles',[[38,144],[210,145],[360,104],[563,204],[42,350],[189,370],[409,374],[554,328]].map(([x,y])=>star(x,y,13)).join(' '),C.white),
  ...bauble('lantern',108,239,77,C.red,'candle'), ...bauble('woodland',294,302,99,C.forest,'fir'), ...bauble('ice',493,176,82,C.blue,'flake'),
  part('bough','M0 12 Q220 102 600 8 V26 Q263 123 0 42 Z',C.wood),
  ...[[22,31,75,61],[99,51,89,-46],[153,65,85,61],[223,69,95,-49],[306,63,84,58],[386,54,88,-49],[464,40,90,59],[534,25,62,-26]].map(([x,y,dx,dy],i)=>part('sprig-'+i,sprig(x,y,dx,dy),i%2?C.green:C.forest,`M${x} ${y} l${dx*.86} ${dy*.86}`)),
  part('berries',[[91,50],[243,65],[450,44]].map(([x,y])=>circle(x,y,9)+circle(x+17,y-4,9)+circle(x+11,y+12,9)).join(' '),C.red),
];

const cocoa = [
  sky(C.sky),part('forest',fir(21,115,1.7)+fir(584,105,1.8),C.forest),
  part('snow','M0 297 Q123 254 275 291 T600 273 V450 H0 Z',C.white),
  part('stall-back',rect(71,90,458,227),C.mint,'M95 101 V299 M149 101 V299 M458 101 V299 M507 101 V299'),
  part('posts',rect(60,64,23,276)+rect(517,64,23,276),C.wood),
  part('apron',ellipse(302,262,74,64),C.red,'M270 248 q30 10 64 0 v30 q-31 24 -64 0 Z'),
  part('bear-ears',circle(248,163,21)+circle(350,163,21),C.white),
  part('inner-ears',circle(248,163,10)+circle(350,163,10),C.peach),
  part('bear',ellipse(299,188,57,51),C.white,'M269 180 q5 -7 12 0 M317 180 q5 -7 12 0'),
  part('muzzle',ellipse(299,202,27,21),C.cream,'M299 201 v6 q-8 9 -15 0 M299 207 q8 9 15 0'),
  part('nose',ellipse(299,195,11,7),C.black),
  part('scarf','M248 216 Q300 237 348 216 L351 231 L330 239 L345 259 L330 272 L308 242 Q271 242 246 230 Z',C.forest),
  part('santa-cap','M255 153 Q263 102 308 101 Q343 101 369 132 Q338 118 338 153 Z',C.red),
  part('fur',rrect(252,143,90,16,7)+circle(368,133,10),C.cream),
  part('counter',rrect(48,285,504,24,7),C.wood),
  part('front',rect(65,309,470,113),C.red,'M84 314 v102 M109 314 v102 M491 314 v102 M516 314 v102'),
  part('sign',rrect(137,324,326,80,23),C.cream,'M160 337 H440 M160 390 H440'),
  part('sign-stars',star(178,365,16)+star(422,365,16),C.gold),
  part('cocoa-lettering',rect(207,344,186,39),C.tan,'M237 351 q-21 -4 -21 12 t21 11 M256 351 q-11 0 -11 13 t11 13 t11 -13 t-11 -13 M298 351 q-21 -4 -21 12 t21 11 M320 351 q-11 0 -11 13 t11 13 t11 -13 t-11 -13 M345 377 l11 -26 12 26 M350 367 h13'),
  part('tin',rrect(102,210,69,75,11),C.blue,'M107 225 h59 M107 270 h59'),
  part('tin-star',star(136,248,17),C.gold),
  part('lid',rrect(98,201,77,15,5),C.gold),
  part('marshmallows',rrect(423,222,32,32,7)+rrect(455,227,38,29,7)+rrect(442,204,35,30,7),C.cream),
  part('bowl','M409 248 H504 Q494 288 458 285 Q421 285 409 248 Z',C.forest,'M416 256 h81'),
  ...[193,356].flatMap((x,i)=>[
    part('mug-handle-'+i,`M${x+30} 251 q30 -8 24 13 q-4 12 -25 10 l2 -8 q20 -1 16 -8 q-2 -3 -16 3 Z`,C.red),
    part('mug-'+i,`M${x} 244 h37 v25 q-1 16 -18 16 q-18 0 -19 -16 Z`,i?C.pink:C.red,`M${x+7} 253 v13`),
    part('cocoa-'+i,ellipse(x+18.5,244,18.5,5),C.brown),
  ]),
  ...Array.from({length:9},(_,i)=>{
    const x=39+i*58;
    return part('awning-'+i,`M${x+12-i*2} 34 h56 l${i*2-10} 49 v8 q-28 27 -58 0 v-8 Z`,i%2?C.cream:C.red);
  }),
  part('ridge',rrect(47,24,506,17,8),C.forest),
];
export const christmasKeepsakes: { id:string; name:string; tool:ColorTool; parts:Part[] }[] = [
  {id:'nutcracker-stage',name:'The Nutcracker’s Christmas Stage',tool:'marker',parts:stage},
  {id:'penguin-carols',name:'Penguin Carol Singers',tool:'crayon',parts:choir},
  {id:'advent-clock',name:'The Christmas Countdown Clock',tool:'marker',parts:advent},
  {id:'keepsake-bough',name:'Grandma’s Keepsake Ornaments',tool:'paintstick',parts:ornaments},
  {id:'polar-cocoa',name:'Polar Bear’s Christmas Cocoa Stand',tool:'marker',parts:cocoa},
];
