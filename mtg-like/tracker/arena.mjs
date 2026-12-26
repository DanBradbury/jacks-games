import {Battle} from './battle.mjs';

const $=id=>document.getElementById(id);
const canvas=$('board'), ctx=canvas.getContext('2d'), controls=$('controls'), dialog=$('detail');
const key='hearthbound-browser-s01-v1', images={}, hits=new Map(), lifts=new Map();
const gold='#debd79', cream='#fff0cf', muted='#c5cbb4';
let catalog,game,preview,scale,W,H,hover='',focus='',blocking='',known=false,saving=false,notice='',error='';
let flash='',flashStart=0,arriving=new Set(),frame=0,held=false,holdTimer;
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const current=()=>game||preview;
function persist(){localStorage.setItem(key,JSON.stringify(game.s))}
function paint(){if(!frame)frame=requestAnimationFrame(draw)}
function resize(){
 const {width,height}=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
 scale=Math.min(width/560,height/735);W=width/scale;H=height/scale;
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);paint();
}
function box(x,y,w,h,fill,stroke=null,r=7){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.25;ctx.stroke()}
}
function text(str,x,y,size,color=cream,align='left',serif=false,max){
 ctx.font=(serif?'bold ':'600 ')+size+'px '+(serif?'Georgia,serif':'system-ui,sans-serif');
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;
 if(max)ctx.fillText(str,x,y,max);else ctx.fillText(str,x,y);
}
let activeHits;
function hit(id,label,x,y,w,h,fn,{card,angle=0,disabled=false}={}){
 activeHits.add(id);
 let node=hits.get(id);
 if(!node){
  node=document.createElement('button');node.className='hit';node.dataset.key=id;
  node.onpointerenter=e=>{if(e.pointerType!=='touch'){hover=id;paint()}};
  node.onpointerleave=()=>{if(hover===id)hover='';clearTimeout(holdTimer);paint()};
  node.onfocus=()=>{focus=id;paint()};node.onblur=()=>{if(focus===id)focus='';paint()};
  node.oncontextmenu=e=>{if(node.card){e.preventDefault();clearTimeout(holdTimer);inspect(node.card)}};
  node.onkeydown=e=>{if(node.card&&(e.key.toLowerCase()==='i'||e.key==='ContextMenu')){e.preventDefault();inspect(node.card)}};
  node.onpointerdown=e=>{held=false;clearTimeout(holdTimer);if(node.card&&e.pointerType==='touch')holdTimer=setTimeout(()=>{held=true;inspect(node.card)},500)};
  node.onpointerup=node.onpointercancel=()=>clearTimeout(holdTimer);
  node.onclick=()=>{if(!held&&node.getAttribute('aria-disabled')!=='true')node.perform();held=false};
  hits.set(id,node);controls.append(node);
 }
 node.card=card;node.perform=fn;node.setAttribute('aria-label',label);node.setAttribute('aria-disabled',String(disabled));
 Object.assign(node.style,{left:x*scale+'px',top:y*scale+'px',width:w*scale+'px',height:h*scale+'px',transform:'rotate('+angle+'rad)'});
}
function button(id,label,x,y,w,h,fn,enabled=true){
 box(x,y,w,h,enabled?(hover===id?'#aa8042':'#735931'):'#444b43',enabled?gold:'#778071');
 text(label,x+w/2,y+h/2,15,cream,'center',false,w-12);hit(id,label,x,y,w,h,fn,{disabled:!enabled});
}
function overlay(html){
 $('content').innerHTML=html;clearTimeout(holdTimer);if(!dialog.open)dialog.showModal();
}
function closeOverlay(){if(dialog.open)dialog.close()}
$('close').onclick=closeOverlay;
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeOverlay()}});
function art(id){
 const c=current().s.cards[id],tile=c?(Number(id.slice(2))-1)%5:0;
 return {file:c?c.hero.toLowerCase():'enemies',cols:c?3:2,row:Math.floor(tile/3),col:tile%3};
}
function faceUrl(id){return '/faces/'+id+'.webp'}
function inspect(id){
 const g=current(),s=g.s,c=s.cards[id],a=art(id);
 if(c && images[id]?.naturalWidth){
  const power=g.unit(id)?g.attack(id):c.atk;
  overlay('<img class="printed-face" src="'+faceUrl(id)+'" alt="'+escape(c.hero+', '+c.name+'. '+c.ability+'. '+c.rule)+'"><p><strong>'+escape(c.name)+'</strong> · Match cost '+c.cost+' · '+power+' attack / '+c.def+' defense</p>');
  return;
 }
 overlay('<small>'+escape(c?c.hero+' · Cost '+c.cost:'Enemy · Pack fighter')+'</small><h2>'+escape(g.name(id))+'</h2><div class="inspect-art" style="background-image:url(/'+a.file+'.jpg);background-size:'+a.cols*100+'% 200%;background-position:'+a.col*100/(a.cols-1)+'% '+a.row*100+'%"></div><p><b>'+escape(c?.ability||'Pack reinforcements')+'.</b> '+escape(c?.rule||catalog.enemies.find(e=>e[0]==='Briar Wolf')[4])+'</p><p><b>'+(c?.atk??s.wolfAtk)+' attack · '+(c?.def??s.wolfDef)+' defense</b></p>');
}
function showHistory(){overlay('<h2>Battle history</h2><ol>'+game.s.events.map(v=>'<li>'+escape(v)+'</li>').join('')+'</ol>');$('content').lastElementChild.lastElementChild?.scrollIntoView({block:'nearest'})}
function announce(msg,ids=[]){flash=msg;flashStart=performance.now();arriving=new Set(ids);$('announce').textContent=msg;paint()}
function effectMenu(){
 const e=game.s.effects[0];if(!e)return;
 overlay('<small>CARD ABILITY</small><h2>'+escape(e.label)+'</h2><div class="choices">'+e.ids.map(id=>'<button data-pick="'+escape(id)+'">'+escape(id==='Pass'?'Pass':game.name(id))+'</button>').join('')+'</div>');
 for(const b of $('content').querySelectorAll('[data-pick]'))b.onclick=()=>{closeOverlay();move('pick',b.dataset.pick)};
}
function phaseLabel(){
 const s=game.s;
 return ({family:'Family turn',familyAttack:'Wolves block',familyCleanup:'Family combat complete',enemy:'Enemy turn',damage:'Resolve damage',roundEnd:'Round complete',finished:s.outcome==='Win'?'Victory':s.outcome==='Loss'?'Defeat':'Draw'})[s.phase];
}
function move(action,id){
 const g=game,s=g.s,prev=s.phase,serial=s.wolfSerial;
 blocking='';notice='';
 if(action==='round')g.familyTurn();else if(action==='enemy')g.enemyTurn();else g[action](id);
 persist();
 const births=s.wolves.filter(w=>Number(w.id.slice(1))>serial).map(w=>w.id);
 if(births.length)announce(g.name(births[0])+' joins the pack',births);
 else if(prev!==s.phase)announce(phaseLabel());
 else if(action==='play')announce(g.name(id)+' enters play',[id]);
 if(s.effects.length)effectMenu();
 paint();
}
function start(){game=Battle.start(catalog,known?'Known':'Learning');game.familyTurn();persist();announce('Two Briar Wolves enter ready',['W1','W2'])}
async function save(){
 if(saving||game.s.saved)return;saving=true;paint();const s=game.s;
 try{
  const res=await fetch('/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:s.id,scenario:'S01',mode:'Fixed',build:'0.4',outcome:s.outcome,rounds:s.rounds,family:s.family,enemy:s.enemy,setup:s.setup,notes:'Played in browser'})});
  const reply=await res.json();if(!res.ok)throw Error(reply.error);
  s.saved=true;persist();notice='Saved to Log and Rounds.';
 }catch(e){notice=e.message;overlay('<h2>Report pending</h2><p>'+escape(notice)+'</p>')}
 saving=false;paint();
}
function cardState(id,zone){
 const g=current(),s=g.s,c=s.cards[id],u=g.unit(id);
 if(!game)return 'Opening fighter';
 if(zone==='hand')return s.phase==='family'&&s.energy<c.cost?'Need '+c.cost+' energy':'Cost '+c.cost;
 const paired=Object.entries(s.blocks).find(([,b])=>b===id);
 if(s.silenced===id)return 'Cannot block';
 if(paired)return 'Blocks '+g.name(paired[0]);
 if(s.blocks[id])return 'Blocked by '+g.name(s.blocks[id]);
 if(s.attackers.includes(id))return 'Attacking';
 if(s.guard===id)return 'Guarding';
 if(c&&s.phase==='family'&&u.born===s.round&&!g.canAttack(id))return 'New · can block';
 return u.ready?'Ready':'Exhausted';
}
function cardAction(id,zone){
 const g=game,s=g.s;
 if(s.effects.length){if(s.effects[0].ids.includes(id))move('pick',id);else effectMenu();return}
 if(s.phase==='family'){
  if(zone==='hand'&&s.energy>=s.cards[id].cost)return move('play',id);
  if(zone==='field'&&g.canAttack(id))return move('toggle',id);
 }
 if(s.phase==='enemy'){
  if(zone==='wolves'&&s.attackers.includes(id)){blocking=blocking===id?'':id;paint();return}
  if(zone==='field'&&blocking&&g.unit(id).ready){g.block(blocking,id);blocking='';persist();paint();return}
 }
 inspect(id);
}
function drawCard(id,zone,x,y,w,h,angle=0){
 const g=current(),s=g.s,c=s.cards[id],a=art(id),img=images[a.file],key=zone+':'+id;
 const hot=hover===key||focus===key,old=lifts.get(key)||0,lift=old+((hot?1:0)-old)*.26;
 lifts.set(key,lift);if(Math.abs(lift-(hot?1:0))>.02)paint();
 const selected=s.attackers?.includes(id)||blocking===id;
 const age=performance.now()-flashStart,enter=arriving.has(id)&&age<600?Math.max(0,1-age/600):0;
 const dy=y-lift*13-enter*20;
 ctx.save();ctx.translate(x,dy);ctx.rotate(angle*(1-lift));ctx.scale(1+.055*lift,1+.055*lift);
 ctx.shadowColor='#020908';ctx.shadowBlur=7+lift*8;ctx.shadowOffsetY=4;
 box(-w/2,-h/2,w,h,'#18251e',hot||selected||enter? '#ffe29a':'#9c895e',6);
 ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 const px=-w/2+4,py=-h/2+4,ww=w-8,hh=h-8,head=h*.17,foot=h*.23,ah=hh-head-foot;
 const state=cardState(id,zone);
 if(c && images[id]?.naturalWidth){
  ctx.save();
  ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,5);ctx.clip();
  ctx.drawImage(images[id],-w/2,-h/2,w,h);ctx.restore();
  if(game&&zone==='field'){
   const battleStats=' · '+g.attack(id)+'/'+c.def;
   box(-w/2,-h/2-15,w,15,'#11251ff5',null,3);
   text(state+battleStats,0,-h/2-8,10,cream,'center',false,w-4);
  }
 }else{
  box(px,py,ww,hh,c?'#e0d3ad':'#d6d0b9',null,3);
  text(g.name(id),0,py+head/2,Math.min(15,w*.13),'#302c21','center',true,ww-6);
  if(img?.naturalWidth){
   const tw=img.naturalWidth/a.cols,th=img.naturalHeight/2,ratio=Math.min(tw/ww,th/ah);
   const sw=ww*ratio,sh=ah*ratio;
   ctx.drawImage(img,a.col*tw+(tw-sw)/2,a.row*th+(th-sh)*.38,sw,sh,px,py+head,ww,ah);
  }
  text(state,0,py+head+ah+foot*.28,Math.min(12,w*.115),'#344035','center',false,ww-4);
  const atk=c?(zone==='hand'||!game?c.atk:g.attack(id)):s.wolfAtk;
  text(atk+' / '+(c?.def??s.wolfDef),0,py+hh-foot*.21,Math.min(15,w*.14),'#292619','center',true,ww-4);
 }
 if(selected||hot){ctx.strokeStyle=selected?'#e4b954':'#fff0bd';ctx.lineWidth=2.5;ctx.strokeRect(px-1,py-1,ww+2,hh+2)}
 ctx.restore();
 if(game)hit(key,g.name(id)+' · '+state,x-w/2,y-h/2,w,h,()=>cardAction(id,zone),{card:id,angle});
}
function row(ids,zone,y,maxW,h,fan=false){
 if(!ids.length)return;
 const ratio=zone==='wolves'?.77:63/88;
 h=Math.min(h,maxW/ratio);
 const w=h*ratio,step=ids.length===1?0:Math.min(w*1.13,(W-65-w)/(ids.length-1));
 const placements=ids.map((id,i)=>{const k=i-(ids.length-1)/2,frac=ids.length===1?0:2*k/(ids.length-1);
  return [id,zone,W/2+k*step,y+(fan?Math.abs(frac)**2*13:0),w,h,fan?frac*.075:0];
 });
 const raised=placements.findIndex(([id])=>zone+':'+id===hover);
 if(raised>=0)placements.push(...placements.splice(raised,1));
 for(const placement of placements)drawCard(...placement);
}
function centerBand(y){
 const s=game.s,e=s.effects[0],small=W<900;
 const title=e?'Ability · '+e.label.split(' · ')[0]:phaseLabel();
 let hint='',action='',fn;
 if(e){hint='Choose a target to resolve this ability.';action='Choose target';fn=effectMenu}
 else switch(s.phase){
 case 'family':hint='Click hand to play · click fighters to attack';action=s.attackers.length?'Attack with '+s.attackers.length:'Pass to wolves';fn=()=>move('declare');break;
 case 'familyAttack':hint=s.arrived?game.name(s.arrived)+' entered before blocks.':'Blocks assigned.';action='Resolve hits';fn=()=>move('resolve');break;
 case 'familyCleanup':hint=s.events.at(-1);action='Enemy turn →';fn=()=>move('enemy');break;
 case 'enemy':hint=blocking?'Click a ready family fighter to block '+game.name(blocking)+'.':'Click an attacking wolf, then a ready blocker.';action='Resolve hits';fn=()=>move('resolve');break;
 case 'roundEnd':hint='Ready the family and refill energy.';action='Next round →';fn=()=>move('round');break;
 case 'finished':hint=notice||'Match complete · '+s.round+' rounds';action=s.saved?'Play again':saving?'Saving…':'Save report';fn=s.saved?again:save;break;
 }
 const width=Math.min(W-30,910),x=(W-width)/2;
 box(x,y-31,width,62,s.phase==='enemy'?'#3e2823f5':'#132820f5','#968253',8);
 text(title,x+15,y-10,small?18:21,gold,'left',true,width-210);
 text(hint||'',x+15,y+13,small?12:14,cream,'left',false,width-200);
 button('phase',action,x+width-157,y-20,143,40,fn,!saving);
 if(blocking)button('unblock','Take the hit',x+width-157,y+34,143,30,()=>{game.block(blocking,'');blocking='';persist();paint()});
 if(s.phase==='finished'&&!s.saved)button('again','Play again',x+width-157,y+34,143,30,again,!saving);
}
function again(){if(!game.s.saved&&!confirm('Start another match and discard this unsaved result?'))return;
 localStorage.removeItem(key);game=null;blocking='';flash='';notice='';paint()}
function draw(now){
 frame=0;activeHits=new Set();ctx.clearRect(0,0,W,H);
 const bg=images.felt;
 if(bg?.naturalWidth){const r=Math.max(W/bg.width,H/bg.height);ctx.drawImage(bg,(W-bg.width*r)/2,(H-bg.height*r)/2,bg.width*r,bg.height*r)}
 else{ctx.fillStyle='#244335';ctx.fillRect(0,0,W,H)}
 ctx.fillStyle='#07140e31';ctx.fillRect(0,0,W,H);
 const pad=Math.max(14,W*.035);
 box(0,-6,W,57,'#101c17eb',null,0);
 text('✦  Hearthbound',pad,25,23,gold,'left',true);text('Reference Race',W/2,25,21,cream,'center',true,W*.26);
 button('exit','Tracker',W-pad-83,9,83,33,()=>location.assign('/'));
 if(error||!preview){text(error||'Preparing the table…',W/2,H/2,22,cream,'center',true,W-25)}
 else if(!game){
  const s=preview.s;
  row(s.wolves.map(u=>u.id),'wolves',H*.24,125,Math.min(156,H*.20));
  row(s.hand,'hand',H*.80,145,Math.min(177,H*.21),true);
  const bw=Math.min(W-40,650),x=(W-bw)/2,y=H*.395;
  box(x,y,bw,176,'#10271ef0','#bda56a',12);
  text('Reference Race',W/2,y+37,37,cream,'center',true);
  text('Bring the wolf pack from '+s.enemy+' HP to zero.',W/2,y+76,18,muted,'center');
  button('familiar','Rules: '+(known?'known':'learning'),W/2-169,y+112,150,40,()=>{known=!known;paint()});
  button('deal','Deal & begin',W/2+5,y+108,164,47,start);
 }else{
  const s=game.s,h=Math.min(H*.17,155),handH=Math.min(H*.20,180);
  text('BRIAR PACK   ·   '+s.enemy+' HP',pad,74,16,cream);text('ROUND '+s.round+' / 12',W-pad,74,15,gold,'right');
  row(s.wolves.map(u=>u.id),'wolves',H*.235,126,h);
  row(s.field.map(u=>u.id),'field',H*.58,126,h);
  if(!s.field.length)text('Family battlefield',W/2,H*.58,20,'#c1b997','center',true);
  text('FAMILY   ·   '+s.family+' HP',pad,H*.711,16,cream);text('ENERGY   '+s.energy,W-pad,H*.711,17,gold,'right');
  const hoveredHand=hover.startsWith('hand:')?s.cards[hover.slice(5)]:null;
  if(hoveredHand)text('Cost '+hoveredHand.cost+' · '+hoveredHand.ability+' · '+hoveredHand.rule,W/2,H*.72,13,cream,'center',false,W*.60);
  row(s.hand,'hand',H*.841,143,handH,true);
  centerBand(H*.408);
  box(0,H-32,W,32,'#101c17eb',null,0);
  text('Deck '+s.deck.length+'   ·   Discard '+s.discard.length,pad,H-16,12,muted);
  text(W>850?'Hover to lift   ·   Right-click to inspect':'Hold or right-click to inspect',W/2,H-16,12,muted,'center');
  button('history','History',W-pad-76,H-30,76,26,showHistory);
  if(flash&&now-flashStart<2000){
   const alpha=Math.min(1,(2000-(now-flashStart))/350);ctx.save();ctx.globalAlpha=alpha;
   const fw=Math.min(385,W*.64);box((W-fw)/2,H*.32,fw,30,'#322919ed','#c7a557');
   text(flash,W/2,H*.32+15,15,cream,'center',true,fw-12);ctx.restore();paint();
  }
 }
 for(const [id,node] of hits)if(!activeHits.has(id)){node.remove();hits.delete(id);lifts.delete(id);if(hover===id)hover=''}
}
new ResizeObserver(resize).observe(canvas);
for(const file of ['felt','lyla','jack','brianna','enemies']){
 const img=new Image();images[file]=img;img.onload=paint;img.src='/'+file+'.jpg';
}
try{
 const res=await fetch('/catalog');catalog=await res.json();if(!res.ok)throw Error(catalog.error);
 for(const [id] of catalog.cards){
  const face=new Image();images[id]=face;face.onload=paint;face.src=faceUrl(id);
 }
 preview=Battle.start(catalog);const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved)game=new Battle(saved);
 if(game?.s.effects.length)effectMenu();
}catch(e){error='Unable to open S01: '+e.message}
resize();
