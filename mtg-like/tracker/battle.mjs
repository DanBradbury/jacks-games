// S01 uses the same stable collector IDs as the workbook.
const C={key:'LC001',oak:'LC002',giggle:'LC003',star:'LC004',door:'LC005',speed:'LC006',boulder:'LC007',home:'LC008',river:'LC009',shield:'LC010',cradle:'LC012',bramble:'LC013',thread:'LC014'};
export class Battle {
 constructor(state){this.s=state}
 static start(catalog,familiarity='Learning'){
  const sc=catalog.scenarios.find(s=>s[0]==='S01'), enemy=catalog.enemies.find(e=>e[0]===sc[3]);
  const cards=Object.fromEntries(catalog.cards.map(([id,hero,name,c,a,d,tc,ta,td,ability,rule])=>[id,{hero,name,cost:Math.max(0,(tc??c)+(name===sc[2]?sc[9]:0)),atk:ta??a,def:td??d,ability,rule}]));
  const focus=Object.keys(cards).find(id=>cards[id].name===sc[2]);
  const deck=Object.keys(cards).filter(id=>id!==focus);
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  const game=new Battle({id:'HB-'+crypto.randomUUID(),cards,focus,deck,hand:[focus,...deck.splice(0,sc[6]-1)],discard:[],field:[],wolves:[],wolfSerial:0,
   family:sc[4],enemy:sc[5],startEnergy:sc[7],growth:sc[8],wolfAtk:enemy[1],wolfDef:enemy[2],round:0,rounds:[],events:[],effects:[],familiarity,phase:'setup',
   setup:'Browser S01 · '+sc[4]+'/'+sc[5]+' HP · hand '+sc[6]+' · energy '+sc[7]+' +'+sc[8]+' · wolves '+enemy[1]+'/'+enemy[2]+' · focus '+cards[focus].cost+' cost'});
  game.spawn();game.spawn();return game;
 }
 log(text){this.s.events.push(text)}
 spawn(){const s=this.s,id='W'+(++s.wolfSerial);s.wolves.push({id,ready:true});this.log(this.name(id)+' enters the battlefield ready.');return id}
 name(id){return this.s.cards[id]?.name??('Wolf '+id.slice(1))}
 unit(id){return [...this.s.field,...this.s.wolves].find(u=>u.id===id)}
 attack(id){return this.s.cards[id]?(this.s.cards[id].atk+(this.s.bonus[id]||0))*(id===C.oak&&this.s.attackers.length===1&&this.s.attackers[0]===id?2:1):this.s.wolfAtk+(this.s.bonus[id]||0)}
 resetTurn(){Object.assign(this.s,{bonus:{},used:[],draws:0,attackers:[],blocks:{},silenced:null,arrived:null,guard:null});for(const u of [...this.s.field,...this.s.wolves])u.damage=0}
 familyTurn(){
  const s=this.s;this.resetTurn();s.round++;s.phase='family';s.energy=Math.min(6,s.startEnergy+(s.round-1)*s.growth);
  s.turn={start:Date.now(),focus:false,idle:false};s.field.forEach(u=>u.ready=true);
  this.log('Round '+s.round+' · Family turn begins. '+s.energy+' energy.');
  if(s.round>1)this.draw();s.turn.idle=!s.hand.some(id=>s.cards[id].cost<=s.energy);
 }
 draw(id=this.s.deck[0]){const s=this.s;if(!id)return;s.deck.splice(s.deck.indexOf(id),1);s.hand.push(id);this.log('Drew '+this.name(id)+'.');
  if(++s.draws===2&&this.unit(C.star))this.choose('star','Star Reader · give a fighter +2 attack',[...s.field,...s.wolves].map(u=>u.id))}
 choose(kind,label,ids,extra={}){if(ids.length)this.s.effects.push({kind,label,ids,...extra})}
 play(id){
  const s=this.s,c=s.cards[id];if(s.phase!=='family'||s.effects.length||!s.hand.includes(id)||s.energy<c.cost)return;
  s.energy-=c.cost;s.hand.splice(s.hand.indexOf(id),1);s.field.push({id,ready:true,born:s.round,damage:0});if(id===s.focus)s.turn.focus=true;
  this.log('Played '+c.name+' for '+c.cost+'.');
  if(id===C.key)this.choose('key','Keykeeper · keep one card',s.deck.slice(0,2));
  if(id===C.thread)this.choose('thread','Red Thread Keeper · return a fighter to hand',s.discard.filter(k=>s.cards[k].cost<=3));
 }
 canAttack(id){const u=this.unit(id);return u?.ready&&(u.born<this.s.round||id===C.speed)}
 toggle(id){const s=this.s;if(s.phase!=='family'||s.effects.length||!s.field.some(u=>u.id===id)||!this.canAttack(id))return;
  s.attackers=s.attackers.includes(id)?s.attackers.filter(k=>k!==id):[...s.attackers,id]}
 declare(){
  const s=this.s;if(s.phase!=='family'||s.effects.length)return;
  if(!s.attackers.length){this.enemyTurn();return}
  s.attackers.forEach(id=>this.unit(id).ready=false);s.phase='familyAttack';
  if(s.wolves.length<3)s.arrived=this.spawn();
  if(s.attackers.includes(C.giggle))this.choose('giggle','Giggleweaver · choose one wolf that cannot block',s.wolves.map(w=>w.id));
  if(!s.effects.length)this.autoBlock();
 }
 autoBlock(){
  const s=this.s,available=s.wolves.filter(w=>w.ready&&w.id!==s.silenced);
  const priority=s.field.map(u=>u.id).filter(id=>s.attackers.includes(id)).sort((a,b)=>this.attack(b)-this.attack(a));
  for(const id of priority){
   if(id===C.speed&&this.unit(id).born===s.round&&s.wolfAtk<=this.attack(id))continue;
   if(available.length)s.blocks[id]=available.shift().id;
  }
  if(s.attackers.includes(C.boulder)&&Object.keys(s.blocks).length)this.choose('boulder','Boulder Bearer · deal 2 damage before combat?', [...Object.values(s.blocks),'Pass']);
 }
 enemyTurn(){
  const s=this.s;this.resetTurn();s.phase='enemy';s.guard=s.wolves.at(-1)?.id??null;
  for(const w of s.wolves){w.ready=w.id===s.guard;if(!w.ready)s.attackers.push(w.id)}
  this.log('Enemy turn begins. '+(s.guard?this.name(s.guard)+' stays ready to guard.':'The battlefield is clear.'));
 }
 block(wolf,id){const s=this.s;if(s.phase!=='enemy'||!s.attackers.includes(wolf))return;
  if(!id){delete s.blocks[wolf];return}
  if(!s.field.some(u=>u.id===id&&u.ready))return;
  for(const [key,target] of Object.entries(s.blocks))if(target===id)delete s.blocks[key];
  s.blocks[wolf]=id;
 }
 resolve(){
  const s=this.s;if(s.effects.length||!['familyAttack','enemy'].includes(s.phase))return;
  s.familyCombat=s.phase==='familyAttack';s.phase='damage';s.packets=[];s.riverHit=false;
  for(const id of s.attackers){
   const block=s.blocks[id],a=this.attack(id);
   if(!block){const target=s.familyCombat?'enemy':'family';s[target]=Math.max(0,s[target]-a);this.log(this.name(id)+' deals '+a+' to the '+target+' player.');if(id===C.river&&a>0)s.riverHit=true}
   else if(this.unit(block)){s.packets.push({from:id,to:block,n:a},{from:block,to:id,n:this.attack(block)})}
  }
  this.nextPacket();
 }
 nextPacket(){
  const s=this.s;
  while(s.packets.length){
   const p=s.packets.shift();if(!p.n)continue;
   const opts=s.field.filter(u=>[C.shield,C.cradle].includes(u.id)&&u.id!==p.to&&!s.used.includes(u.id)).map(u=>u.id);
   if(s.cards[p.to]&&opts.length){this.choose('redirect',this.name(p.to)+' would take '+p.n+' damage. Who takes it?',[p.to,...opts],{packet:p});return}
   this.hit(p,p.to);
  }
  this.sweep();
  if(this.terminal()){this.end('Partial');return}
  if(s.familyCombat&&s.riverHit)this.choose('river','River Runner · ready another fighter?', [...s.field.filter(u=>u.id!==C.river&&!u.ready).map(u=>u.id),'Pass']);
  if(s.familyCombat&&s.attackers.includes(C.home)&&this.unit(C.home))this.choose('home','Homeward Hero · return Jack to hand and gain 2 HP?',[C.home,'Pass']);
  this.afterCombat();
 }
 hit(p,to){
  const s=this.s,u=this.unit(to);if(!u)return;
  let n=p.n;
  if(to===C.door&&Object.values(s.blocks).includes(to)){const prevent=Math.min(n,Math.max(0,2-(s.prevented||0)));s.prevented=(s.prevented||0)+prevent;n-=prevent}
  u.damage=(u.damage||0)+n;this.log(this.name(to)+' takes '+n+' damage.');
  if(n&&s.cards[to]&&to!==C.bramble&&this.unit(C.bramble)&&!s.cards[p.from]){this.unit(p.from).damage=(this.unit(p.from).damage||0)+2;this.log('Bramble Mother deals 2 to '+this.name(p.from)+'.')}
 }
 sweep(){
  const s=this.s;
  for(const u of [...s.field,...s.wolves]){
   if((u.damage||0)<(s.cards[u.id]?.def??s.wolfDef))continue;
   this.log(this.name(u.id)+' is defeated.');
   if(s.cards[u.id]){s.discard.push(u.id);s.field=s.field.filter(v=>v.id!==u.id)}else s.wolves=s.wolves.filter(v=>v.id!==u.id)
  }
 }
 pick(id){
  const s=this.s,e=s.effects[0];if(!e?.ids.includes(id))return;s.effects.shift();
  switch(e.kind){
   case 'key':{const other=e.ids.find(k=>k!==id);if(other){s.deck.splice(s.deck.indexOf(other),1);s.deck.push(other)}s.deck.splice(s.deck.indexOf(id),1);s.hand.push(id);break}
   case 'thread':s.discard.splice(s.discard.indexOf(id),1);s.hand.push(id);break;
   case 'star':s.bonus[id]=(s.bonus[id]||0)+2;break;
   case 'giggle':s.silenced=id;this.autoBlock();break;
   case 'boulder':if(id!=='Pass'){const u=this.unit(id);u.damage=(u.damage||0)+2;this.sweep()}break;
   case 'redirect':if(id!==e.packet.to)s.used.push(id);this.hit(e.packet,id);this.nextPacket();return;
   case 'river':if(id!=='Pass')this.unit(id).ready=true;break;
   case 'home':if(id!=='Pass'){s.field=s.field.filter(u=>u.id!==id);s.hand.push(id);s.family+=2}break;
  }
  this.log(e.label.split(' · ')[0]+' → '+(id==='Pass'?id:this.name(id)));
  if(s.phase==='damage')this.afterCombat()
 }
 afterCombat(){const s=this.s;if(s.effects.length)return;s.prevented=0;if(s.familyCombat){s.phase='familyCleanup';return}
  this.end('Full')
 }
 terminal(){return this.s.family<=0||this.s.enemy<=0}
 end(coverage){
  const s=this.s;s.rounds.push({seconds:Math.max(1,Math.round((Date.now()-s.turn.start)/1000)),coverage,familiarity:s.familiarity,focus:s.turn.focus,idle:s.turn.idle,die:null});
  if(this.terminal()||s.round===12){s.phase='finished';s.outcome=s.family<=0&&s.enemy<=0?'Draw':s.family<=0?'Loss':s.enemy<=0?'Win':'Draw';this.log('Game over · '+s.outcome+'.')}
  else s.phase='roundEnd';
 }
}
