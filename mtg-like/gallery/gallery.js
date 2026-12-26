const cards = [
 ['Lyla','Keykeeper',2,'Clever shortcut','When Lyla enters play, look at the top two cards of your deck. Put one into your hand and the other on the bottom.','I know where it goes.',1,2,'#86649b'],
 ['Lyla','Little Oakheart',3,'Up you go','When Lyla attacks alone, double her power until the end of the turn.','It was in my way.',2,4,'#638569'],
 ['Lyla','Giggleweaver',2,'Catch the giggles','When Lyla attacks, choose one enemy fighter. It cannot block this turn.','You have a butterfly on your nose.',2,1,'#b57473'],
 ['Lyla','Star Reader',3,'One more star','The first time you draw a second card each turn, give a fighter +2 power until the end of the turn.','That one looks like a duck.',2,3,'#667da6'],
 ['Lyla','Doorstep Guardian',2,'Stand by me','When Lyla blocks, prevent the first 2 damage she would take this turn.','Yes mom.',1,3,'#b2965f'],
 ['Jack','Lightningfoot',3,'Fastest boy in the world','Jack can attack the turn he enters play. On that turn, only fighters with greater power can block him.','Did you see me? I went twice.',3,2,'#b18a4f'],
 ['Jack','Boulder Bearer',4,'Mighty heave','When Jack attacks, you may deal 2 damage to a blocking fighter before combat damage.','Mommy, look what I found!',4,4,'#778264'],
 ['Jack','Homeward Hero',2,'Mommy’s call','After Jack attacks, you may return him to your hand. If you do, gain 2 life.','Yes mom.',3,1,'#7585a6'],
 ['Jack','River Runner',3,'Skip a stone','Whenever Jack deals combat damage to a player, ready one other friendly fighter.','Last one across is a frog!',3,3,'#649491'],
 ['Jack','Shield of the Glen',4,'Behind me','Once per turn, when another friendly fighter would take damage, Jack may take that damage instead.','Stay close. I got you.',2,6,'#9c8159'],
 ['Brianna','Threshold Witch',3,'Salt at the sill','When Brianna blocks, prevent all combat damage the fighter she blocks would deal to you this turn.','Wipe your feet, darling. Wolves stay out.',2,5,'#b08a4d','Leader / Hearth Witch'],
 ['Brianna','Cradle Witch',3,'Catch the nightmare','Once per turn, when another friendly fighter would take damage, you may have Brianna take it instead.','Sleep, little bird. I caught it.',2,5,'#8a7baf','Leader / Dream Witch'],
 ['Brianna','Bramble Mother',5,'Mind the thorns','Whenever an enemy fighter deals combat damage to another friendly fighter, Brianna deals 2 damage to that enemy.','That hedge has teeth for a reason.',3,4,'#6b895b','Leader / Hedge Witch'],
 ['Brianna','Red Thread Keeper',3,'Follow it home','When Brianna enters play, return a fighter with cost 3 or less from your discard pile to your hand.','Tug twice, love. I’ll find you.',2,3,'#ab626e','Leader / Thread Witch'],
 ['Brianna','Hexmender',5,'Return to sender','Once per turn, when an enemy spell targets another friendly fighter, you may change its target to an enemy fighter that spell could target.','I’m not your secretary',3,4,'#96785f','Leader / Hex Witch']
];
const filters = document.querySelector('#filters'), gallery = document.querySelector('#gallery'), dialog = document.querySelector('dialog');
function cardFace(c,i){
 const [hero,title,cost,ability,rules,quote,power,health,color,type="Warrior / Fighter"]=c, n=i%5;
 return `<article class="card" style="--tint:${color}"><div class="frame"><div class="name"><h2>${hero}, ${title}</h2><span class="cost" aria-label="Cost ${cost}">${cost}</span></div><div class="art ${hero.toLowerCase()}-art" role="img" aria-label="${hero}, ${title} illustration" style="background-image:url('${hero.toLowerCase()}.jpg');background-position:${n%3*50}% ${Math.floor(n/3)*100}%"></div><div class="type">${type} <span aria-hidden="true">✦</span></div><div class="paper"><p><strong>${ability}.</strong> ${rules}</p><blockquote>“${quote}”</blockquote></div><div class="foot"><small>LC · ${String(i+1).padStart(3,'0')} / ${String(cards.length).padStart(3,'0')}</small><b aria-label="${power} power, ${health} toughness">${power} / ${health}</b></div></div></article>`;
}
function show(hero){
 gallery.replaceChildren();
 cards.forEach((c,i)=>{if(hero!=='All cards' && c[0]!==hero)return;
 const el=document.createElement('div');el.className='slot';el.innerHTML=cardFace(c,i);
 const open=document.createElement('button');open.className='inspect';open.setAttribute('aria-label','Enlarge '+c[0]+', '+c[1]);open.onclick=()=>{document.querySelector('#detail').innerHTML=cardFace(c,i);dialog.showModal()};el.append(open);gallery.append(el);});
 for(const b of filters.children)b.setAttribute('aria-pressed',b.textContent===hero);
 document.querySelector('#count').textContent=gallery.children.length+' cards';
}
for(const hero of ['All cards','Lyla','Jack','Brianna']){const b=document.createElement('button');b.textContent=hero;b.onclick=()=>show(hero);filters.append(b)}
document.querySelector('#close').onclick=()=>dialog.close();dialog.onclick=e=>{if(e.target===dialog)dialog.close()};show(location.hash.toLowerCase()==='#brianna' ? 'Brianna' : 'All cards');
