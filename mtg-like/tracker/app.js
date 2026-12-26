'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='hearthbound-tracker-v1';
let data,game=JSON.parse(localStorage.getItem(key)||'null'),pick='S01';
function persist(){localStorage.setItem(key,JSON.stringify(game))}
const previousKey=key+'-previous';
function setAside(){
 if(game && game.stage!=='saved')localStorage.setItem(previousKey,JSON.stringify(game));
 game=null;persist();
}
if(location.hash==='#new-game'){
 setAside();
 history.replaceState(null,'',location.pathname+location.search);
}
function msg(s){$('status').textContent=s}
function selected(){return data.scenarios.find(s=>s[0]===pick)||data.scenarios[0]}
function monster(e){
 const pos=['0 0','100% 0','0 100%','100% 100%'][['Briar Wolf','Gate Troll','Cinder Moth','Stone Sentinel'].indexOf(e[0])];
 return '<article class="monster"><h3>'+esc(e[0])+'</h3>'+(pos?'<div class="art" style="background-position:'+pos+'"></div>':'')+'<p><strong>'+esc(e[3])+'</strong></p><p>'+esc(e[4])+'</p><b>'+esc(e[1])+' ATK / '+esc(e[2])+' DEF</b></article>';
}
function currentSetup(){
 const s=selected(),e=data.enemies.find(x=>x[0]===s[3]),c=data.cards.find(x=>x[2]===s[2]);
 if(!e||!c)throw Error('The scenario needs a matching focus card and enemy in the workbook.');
 return {s,e,c,cost:Math.max(0,(c[6]??c[3])+s[9]),atk:c[7]??c[4],def:c[8]??c[5]};
}
function setupText({s,e,c,cost,atk,def}){
 return '<h3>'+esc(c[1]+', '+c[2])+'</h3><p>Cost <b>'+cost+'</b> · '+atk+' ATK / '+def+' DEF · '+esc(c[9])+'. '+esc(c[10])+'</p><h3>'+esc(e[0])+'</h3><p>'+esc(e[1])+' ATK / '+esc(e[2])+' DEF · '+esc(e[3])+'. '+esc(e[4])+'</p><p><b>Watch for</b> '+esc(s[10])+'</p>';
}
const isWolf=z=>z.e[0]==='Briar Wolf';
const isPatrol=g=>g.build==='0.4' && isWolf(g.z);
const hasPack=g=>Array.isArray(g.wolves);
function steps(items){return '<ol class="steps">'+items.map(([title,text])=>'<li><strong>'+title+'</strong> '+text+'</li>').join('')+'</ol>'}
function combatGuide(){
 return '<details class="combat"><summary>How do attacks, blocks and damage work?</summary>'+steps([
  ['Turn attackers sideways.','Only upright (ready) fighters can attack or block. Attacking exhausts a fighter; blocking leaves it upright.'],
  ['Pair blockers.','Each ready defender may block one attacker. An attacker can have at most one blocker. A fighter played this turn may block immediately.'],
  ['Trade hits together.','A blocked pair deals its attack values to each other at the same time. Damage at least equal to defense defeats a fighter. An unblocked hit reduces opposing player HP. Only Overrun spills excess damage through a blocker.'],
  ['Example.','A 2/2 wolf and a 2/2 family blocker both fall. Against a 1/3 blocker, both survive: the wolf takes 1 and the blocker takes 2. Neither player loses HP.'],
  ['Clean up.','Apply prevention or redirection before damage and printed triggers when their condition occurs. Discard defeated family cards, remove defeated enemy tokens, and clear damage from survivors at each turn end.']
 ])+'</details>';
}
function prepareWolfTurn(g){
 // Keep combat roles stable if an attacker or the guard dies during resolution.
 g.turn.wolfOrder=g.wolves.flatMap((w,i)=>w.dead?[]:[i]);
 for(const w of g.wolves){delete w.assignment;w.exhausted=false}
}
function enemyRole(g,i){
 const order=g.turn.wolfOrder;
 if(isPatrol(g)&&i===order[order.length-1])return 'Guarding';
 if(g.mode==='D6'&&!g.turn.die)return 'Awaiting die';
 if(i===order[0]&&g.turn.die){
  if(g.turn.die<=2)return 'Hesitating';
  if(g.turn.die===6)return 'Attacking +1';
 }
 return 'Attacking';
}
function wolfCard(g,w,i){
 const family=g.stage==='family';
 const status=family?(w.exhausted?'Exhausted':w.assignment||'Ready'):enemyRole(g,i);
 const canAssign=family&&!w.exhausted&&(!isPatrol(g)||g.turn.attackDeclared);
 const attack=g.z.e[1]+(status==='Attacking +1'?1:0);
 const toggle=(action,caption,on)=>'<button type="button" data-action="'+action+'" data-index="'+i+'" aria-pressed="'+on+'">'+caption+'</button>';
 return '<article class="wolf-card" aria-label="Briar Wolf '+(i+1)+'"><div class="wolf-title"><h4>Briar Wolf '+(i+1)+'</h4><b aria-label="Attack '+attack+', defense '+g.z.e[2]+'">'+attack+' / '+g.z.e[2]+'</b></div><div class="art wolf-art" aria-hidden="true"></div><strong class="wolf-status">'+esc(status)+'</strong><div class="wolf-controls">'+
 (canAssign?toggle('block',status==='Blocking'?'Undo block':'Assign block',status==='Blocking')+toggle('prevent',status==='Cannot block'?'Clear Giggleweaver':'Giggleweaver',status==='Cannot block'):'')+
 '<button type="button" data-wolf="'+i+'">Remove defeated wolf</button></div></article>';
}
function packView(g){
 if(!hasPack(g))return '';
 if(g.stage==='enemy'&&!g.turn.wolfOrder){prepareWolfTurn(g);persist()}
 const cards=g.wolves.map((w,i)=>w.dead?'':wolfCard(g,w,i)).join('');
 const live=g.wolves.filter(w=>!w.dead).length;
 const restores=g.wolves.flatMap((w,i)=>w.dead&&w.deathPhase===g.stage+g.rounds.length?
  ['<button data-wolf="'+i+'">Undo defeat · Wolf '+(i+1)+'</button>']:[]);
 const declare=isPatrol(g)&&g.stage==='family'&&!g.turn.attackDeclared;
 const hint=declare?'Declare your attackers to bring in an available reinforcement.':g.stage==='family'?'Assign each blocker on the table. If a wolf survives a block, leave its card in play.':'Resolve the attacks shown. Remove wolves that take lethal damage.';
 return '<section class="pack"><h3>Wolf battlefield · '+live+' in play</h3><p>'+hint+'</p>'+
 (declare?'<button class="primary" id="declare">Declare family attack</button>':'')+
 '<div class="wolf-grid">'+cards+'</div>'+restores.join(' ')+'</section>';
}
function enterEnemy(g){
 if(hasPack(g)&&!isPatrol(g)){
  let arrivals=0;
  if(!g.wolves.length)arrivals=1;
  else if(g.wolves.length===1&&g.wolves[0].dead)arrivals=2;
  g.turn.arrivals=arrivals;
  for(let i=0;i<arrivals;i++)g.wolves.push({dead:false});
 }
 if(hasPack(g))prepareWolfTurn(g);
 changeStage('enemy');
}
function phaseGuide(g,n,energy,enemy){
 const foe=esc(g.z.e[0]);
 const play=enemy?[
  ['Ready and place enemies.',isPatrol(g)?'Stand up all surviving wolves. Keep the newest living wolf upright as guard; it can block next family turn. No wolf joins during this phase.':hasPack(g)?(['Stand up surviving wolves. No new wolf arrives this turn.','Place the first Briar Wolf upright. It can attack now.','Place both packmates upright. Both can attack now.'][g.turn.arrivals??0]):'Stand up surviving enemies. Add one '+foe+' if fewer than two are in play. A new arrival can block later but skips this attack.'],
  ['Resolve enemy intent.',(hasPack(g)?'Wolves use normal combat. ':esc(g.z.e[4])+' ')+(g.mode==='D6'?'Roll once for the enemy side below, then apply the result before attacks.':'Fixed encounter. Skip the die.')],
  ['Defend the family.','Turn all eligible enemy attackers sideways. Choose one upright family fighter per attacker you want to block; you may leave attackers unblocked.'],
  ['Resolve and record.','Trade damage in blocked pairs. Subtract unblocked damage from family HP. Remove defeated fighters, mark fallen wolves if shown, then clear damage on survivors.']
 ]:[
  ['Ready, draw and refill.','Stand up your family fighters. '+(n===1?'Skip the draw on round 1.':'Draw one card if your deck has any left.')+' Take '+energy+' energy for this turn. Unspent energy expires.'],
  ['Play from your hand.','Pay each card’s cost in energy and place it upright. A new fighter waits until your next turn to attack unless its text says otherwise.'],
  ['Choose attackers and enemy blocks.','Turn any attacking ready fighters sideways. '+(isPatrol(g)?'Click Declare family attack to resolve the reinforcement before assigning blockers. Giggleweaver stops one enemy from blocking for this turn. ':'')+'Pair ready enemy blockers with the highest-attack attackers they can legally block, using the highest-defense blocker first. Break ties by oldest fighter.'],
  ['Resolve and record.','Blocked pairs trade damage. Subtract unblocked attacks from enemy player HP. Remove defeated fighters, mark fallen wolves if shown, then clear damage on survivors.']
 ];
 return steps(play);
}
function tableSetup(z,build='0.4'){
 const patrol=isWolf(z)&&build==='0.4';
 const {s,c}=z, total=data.cards.length, hand=s[6], draws=hand-1;
 const name=esc(c[1]+', '+c[2]), foe=esc(s[3]);
 const tasks=[
  ['Build the family deck.', 'Take one copy of each of the '+total+' different Lyla, Jack and Brianna cards. Put any extra copies away.'],
  ['Make your opening hand.', 'Find <b>'+name+'</b> and hold it. Shuffle the other '+(total-1)+' cards face down. Draw '+draws+' from the top into your hand. Keep the remaining '+(total-hand)+' in a face-down pile.'],
  ['Prepare the enemy side.', patrol?'Place two Briar Wolves upright on the battlefield now. Keep a third wolf card or token beside them. Each family attack calls one ready wolf before blocks if fewer than three are alive. Reuse defeated cards for later arrivals.':'Put two <b>'+foe+'</b> cards or tokens off to one side. Leave the center clear of fighters. '+(isWolf(z)?'The first wolf enters on enemy turn 1. Reuse its card when the two packmates arrive.':'The first enemy enters on enemy turn 1.')],
  ['Set the counters.', 'Write <b>Family '+s[4]+' HP</b> and <b>Enemy '+s[5]+' HP</b> on paper, or use the tracker’s two counters. Put '+s[7]+' coins beside your hand for turn-one energy. '+(s[11]==='D6'?'Set out one six-sided die or use the tracker’s roll button.':'This scenario uses no die.')]
 ];
 return '<ol class="prep-list">'+tasks.map(([title,body])=>'<li><strong>'+title+'</strong><span>'+body+'</span></li>').join('')+'</ol>'+
 '<section class="table-map" aria-label="Starting table layout"><h3>Your table before the first turn</h3>'+
 '<div class="zone"><strong>Far side · Enemy</strong><span>'+(patrol?'1 wolf in reserve':'2 enemy cards in reserve')+'</span><b>'+s[5]+' HP</b></div>'+
 '<div class="battlefield">'+(patrol?'Battlefield · 2 ready Briar Wolves':'Center · Empty battlefield')+'</div>'+
 '<div class="zone"><strong>Your side · Family</strong><span>'+hand+' in hand · '+(total-hand)+' in deck</span><b>'+s[4]+' HP</b></div></section>';
}
function startRound(g){
 g.familiarity=$('familiar').value;
 g.turn={familiarity:g.familiarity,focus:false,idle:false,note:'',die:null};
 g.started=Date.now();changeStage('family');
}
function startScreen(){
 const options=data.scenarios.map(s=>'<option value="'+esc(s[0])+'" '+(s[0]===pick?'selected':'')+'>'+esc(s[0]+' · '+s[1])+'</option>').join('');
 $('play').innerHTML='<div class="panel"><div class="row"><label>Scenario<select id="scenario">'+options+'</select></label><label>Tester (optional)<input id="tester" maxlength="80"></label></div><div id="setup"></div></div>';
 function showSetup(){
  try{const z=currentSetup(),s=z.s;
   $('setup').innerHTML='<h2>Before round one</h2><p>You play the family and move the enemies. Bring the enemy player’s '+s[5]+' HP to zero to win.</p><div class="prep-layout">'+tableSetup(z)+'</div>'+
    '<div class="launch"><label>Rule familiarity<select id="familiar"><option value="Learning">Learning the rules</option><option value="Known">I know the rules</option></select></label><button class="primary" id="begin">Start round 1 · family turn</button></div>'+
    '<p class="launch-note">Start the clock when the table matches the layout. You already drew your opening hand, so skip the first draw. Spend up to '+s[7]+' energy to play cards. '+(z.cost>s[7]?esc(z.c[2])+' costs '+z.cost+'; keep it in hand for a later turn.':'')+'</p>'+
    '<details><summary>Focus card and enemy rules</summary>'+setupText(z)+'</details>';
   $('begin').onclick=()=>{game={id:'HB-'+crypto.randomUUID(),z,build:'0.4',wolves:isWolf(z)?[{dead:false},{dead:false}]:null,scenario:s[0],mode:s[11],tester:$('tester').value,family:s[4],enemy:s[5],rounds:[]};msg('');startRound(game)};
  }catch(e){$('setup').textContent=e.message}
 }
 if(localStorage.getItem(previousKey)){
  $('setup').insertAdjacentHTML('afterend','<button id="restoreRun">Resume previous run</button>');
  $('restoreRun').onclick=()=>{game=JSON.parse(localStorage.getItem(previousKey));localStorage.removeItem(previousKey);persist();render()};
 }
 $('scenario').onchange=e=>{pick=e.target.value;showSetup()};showSetup();
}
function seconds(){return Math.max(1,Math.round((Date.now()-game.started)/1000))}
function elapsed(){const v=seconds();return Math.floor(v/60)+':'+String(v%60).padStart(2,'0')}
function faceText(){return data.dice.find(x=>x[0]===game.turn.die)?.[2]||''}
function changeStage(stage){game.stage=stage;persist();render()}
function render(){
 if(!game){startScreen();return}
 const g=game,s=g.z.s,n=g.rounds.length+1,active=['family','enemy'].includes(g.stage);
 const heading='<h2>'+esc(g.scenario+' · '+s[1])+'</h2>';
 const summary='<p>Family <b>'+g.family+' HP</b> · Enemy <b>'+g.enemy+' HP</b> · '+esc(g.mode)+' enemy</p>';
 let html='';
 if(g.stage==='ready'){
  html=summary+'<h3>Round '+n+'</h3><p>Choose familiarity before starting the clock.</p><div class="buttons"><label>Rules familiarity<select id="familiar"><option>Learning</option><option>Known</option></select></label><button class="primary" id="start">Start round '+n+'</button></div>';
 }else if(active){
  const enemy=g.stage==='enemy';
  const energy=Math.min(6,s[7]+(n-1)*s[8]);
  html='<h3>Round '+n+' · '+(enemy?'Enemy turn':'Family turn')+' · <span class="clock" id="clock">'+elapsed()+'</span></h3>'+
   packView(g)+phaseGuide(g,n,energy,enemy)+
   (enemy&&g.mode==='D6'?'<div class="stat"><button id="roll" '+(g.turn.die?'disabled':'')+'>Roll d6</button> <label style="display:inline">or enter table roll <select id="face"><option value="">—</option>'+[1,2,3,4,5,6].map(i=>'<option '+(i===g.turn.die?'selected':'')+'>'+i+'</option>').join('')+'</select></label><p>'+esc(faceText())+'</p></div>':'')+
   combatGuide()+'<h3>Update the table totals</h3><div class="row"><label>Family HP now<input id="family" type="number" min="0" max="999" value="'+g.family+'"></label><label>Enemy player HP now<input id="enemyhp" type="number" min="0" max="999" value="'+g.enemy+'"></label></div><p><label><input id="focus" type="checkbox" '+(g.turn.focus?'checked':'')+'> Played the focus card this round</label><label><input id="idle" type="checkbox" '+(g.turn.idle?'checked':'')+'> No affordable card in hand this family turn</label></p><label>Round note<input id="note" maxlength="250" value="'+esc(g.turn.note)+'"></label><p class="buttons"><button class="primary" id="next">'+(enemy?'Complete round':isPatrol(g)&&!g.turn.attackDeclared?'Skip family attack · begin enemy turn':'Begin enemy turn')+'</button><button id="early">End game mid-round</button></p>';
 }else if(g.stage==='finish'){
  html=summary+'<h3>Report game</h3><p>'+g.rounds.length+' rounds recorded. Close the master in Excel before saving.</p><label>Family outcome<select id="result">'+['Win','Loss','Draw'].map(v=>'<option '+(v===g.outcome?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Observation or next change<textarea id="notes" maxlength="1500">'+esc(g.notes)+'</textarea></label><p><button class="primary" id="save">Save to workbook</button> <button id="later">Set aside and start another game</button></p>';
 }else if(g.stage==='saved'){
  html='<h3>Session saved</h3><p>'+esc(g.outcome)+' · '+g.rounds.length+' rounds · '+esc(g.id)+'</p><p>Open the master to see the game in Log and its timings in Rounds.</p><button id="again">Set up another game</button>';
 }
 $('play').innerHTML='<section class="panel">'+heading+html+'</section><details><summary>Scenario references</summary>'+setupText(g.z)+'</details><details><summary>Review the original table setup</summary><div class="prep-layout">'+tableSetup(g.z,g.build||'0.2')+'</div></details>';
 if(g.build!=='0.4'&&isWolf(g.z)&&g.stage!=='saved'){
  $('play').insertAdjacentHTML('afterbegin','<div class="stat">This saved run uses the original spawn rules. <button id="newpack">Restart with the new pack</button></div>');
  $('newpack').onclick=()=>{pick=g.scenario;setAside();msg('Previous run set aside.');render()};
 }
 if(g.stage==='ready'){
  $('familiar').value=g.familiarity;
  $('start').onclick=()=>startRound(g);
 }
 if(active){
  function record(){g.family=Math.max(0,Number($('family').value));g.enemy=Math.max(0,Number($('enemyhp').value));g.turn.focus=$('focus').checked;g.turn.idle=$('idle').checked;g.turn.note=$('note').value;persist()}
  for(const id of ['family','enemyhp','focus','idle','note'])$(id).oninput=record;
  function validHP(){return ['family','enemyhp'].every(id=>$(id).value!==''&&$(id).reportValidity())}
  function end(coverage){
   if(!validHP())return;record();if(g.stage==='enemy'&&hasPack(g)){
    g.wolves.forEach((w,i)=>{if(!w.dead)w.exhausted=enemyRole(g,i).startsWith('Attacking')});
   }
   g.turn.coverage=coverage;g.turn.seconds=seconds();g.rounds.push(g.turn);
   const done=coverage==='Partial'||!g.family||!g.enemy||n===12;
   g.outcome=g.family&&!g.enemy?'Win':g.enemy&&!g.family?'Loss':'Draw';msg('');changeStage(done?'finish':'ready');
  }
  if($('declare'))$('declare').onclick=()=>{
   if(!validHP())return;record();
   g.turn.attackDeclared=true;
   g.turn.reinforced=g.wolves.filter(w=>!w.dead).length<3;
   if(g.turn.reinforced){
    for(const w of g.wolves)if(w.dead)w.deathPhase=null;
    g.wolves.push({dead:false});
   }
   persist();render();
  };
  for(const b of document.querySelectorAll('[data-action]'))b.onclick=()=>{
   if(!validHP())return;record();
   const w=g.wolves[Number(b.dataset.index)];
   const assignment=b.dataset.action==='block'?'Blocking':'Cannot block';
   if(w.assignment===assignment)delete w.assignment;
   else{
    if(assignment==='Cannot block')for(const other of g.wolves)if(other.assignment===assignment)delete other.assignment;
    if(assignment==='Blocking'&&w.assignment==='Cannot block'){msg('Clear Giggleweaver before assigning this wolf to block.');return}
    w.assignment=assignment;
   }
   msg('');persist();render();
  };
  for(const b of document.querySelectorAll('[data-wolf]'))b.onclick=()=>{
   if(!validHP())return;record();const w=g.wolves[Number(b.dataset.wolf)];
   w.dead=!w.dead;w.deathPhase=g.stage+g.rounds.length;persist();render()
  };
  if($('roll')){$('roll').onclick=()=>{g.turn.die=1+Math.floor(Math.random()*6);persist();render()};$('face').onchange=e=>{g.turn.die=Number(e.target.value)||null;persist();render()}}
  $('next').onclick=()=>{if(!validHP())return;record();if(g.stage==='family'){if(!g.family||!g.enemy)return end('Partial');enterEnemy(g)}else{if(g.mode==='D6'&&!g.turn.die){msg('Roll or enter the enemy die before completing the round.');return}end('Full')}};
  $('early').onclick=()=>end('Partial');
 }
 if(g.stage==='finish'){
  $('later').onclick=()=>{setAside();msg('');render()};
  $('result').onchange=e=>{g.outcome=e.target.value;persist()};$('notes').oninput=e=>{g.notes=e.target.value;persist()};
  $('save').onclick=async()=>{const b=$('save');b.disabled=true;
   try{const z=g.z;const setup='Family/enemy HP '+z.s[4]+'/'+z.s[5]+', hand '+z.s[6]+', energy '+z.s[7]+' growth '+z.s[8]+', focus '+z.c[2]+' '+z.cost+' cost '+z.atk+'/'+z.def+', enemy '+z.e[0]+' '+z.e[1]+'/'+z.e[2]+', '+g.mode+(hasPack(g)?(isPatrol(g)?'; two opening wolves; call one per family attack up to three live; defeated ':'; first wolf then two packmates; defeated ')+g.wolves.filter(w=>w.dead).length+' of '+g.wolves.length+' spawned':'');
    const res=await fetch('/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...g,setup})});const v=await res.json();if(!res.ok)throw Error(v.error);msg('');changeStage('saved')
   }catch(e){msg(e.message);b.disabled=false}};
 }
 if(g.stage==='saved')$('again').onclick=()=>{pick=g.scenario;game=null;persist();msg('');render()};
}
setInterval(()=>{if(game&&$('clock'))$('clock').textContent=elapsed()},500);
fetch('/catalog').then(async r=>{data=await r.json();if(!r.ok)throw Error(data.error);
 $('rules').innerHTML=data.rules.map(([a,b])=>'<p><strong>'+esc(a)+'</strong> · '+esc(b)+'</p>').join('');
 $('bestiary').innerHTML=data.enemies.map(monster).join('');
 $('paper').innerHTML=data.enemies.map(e=>monster(e).repeat(e[0]==='Briar Wolf'?3:2)).join('');
 $('print').onclick=()=>window.print();render();
}).catch(e=>msg(e.message));
