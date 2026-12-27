(() => {
  'use strict';
  const STORE = 'acu-save-v1', CAP = 10, INTERVAL = 10 * 60 * 1000;
  const rarityNames = {C:'Commune',UC:'Peu commune',R:'Rare',EP:'Épique',LEG:'Légendaire',MYTH:'Mythique'};
  const cards = [
    ['kiara','Kiara, veilleuse d’Astre','Fantasy','LEG','✦','#d6b779','#e3bf94','#777398','La gardienne des constellations','Au bord du premier monde, Kiara entend les étoiles murmurer. Son éclat peut rallumer les astres oubliés.'],
    ['ren','Ren, poing de braise','Shonen','R','炎','#e8885d','#d6a17d','#a75046','Le cœur ardent','Il frappe vite, mais c’est sa détermination qui fait trembler les montagnes.'],
    ['yuna','Yuna, lame silencieuse','Ninja','EP','影','#aa8de0','#d3a987','#545274','L’ombre sans bruit','On raconte que Yuna peut traverser une cour entière sans troubler la poussière.'],
    ['orion','Orion, pilote des confins','Science-fiction','UC','⌁','#77c5d2','#c6a58c','#387180','Le dernier éclaireur','Son vaisseau fend les brumes stellaires à la recherche d’un foyer perdu.'],
    ['mira','Mira, tisseuse de songes','Surnaturel','R','☾','#c292db','#d9b19f','#77618e','La rêveuse lucide','Mira sait distinguer les souvenirs des rêves, même quand les deux se ressemblent.'],
    ['taro','Taro, cartographe vagabond','Aventure','C','➶','#76bd91','#d8b69a','#617c5e','Le chemin est le trésor','Sa carte est incomplète. Il préfère découvrir le reste en chemin.'],
    ['kael','Kael, prince des cendres','Fantasy','MYTH','♛','#f28fae','#c9917f','#8a455e','Héritier du feu ancien','Une seule étincelle suffit à réveiller le dragon sous les cendres.'],
    ['sora','Sora, gardien des vents','Shonen','UC','風','#79c2df','#c99f83','#51849c','Libre comme le ciel','Sora court si vite qu’il semble toujours arriver avant le vent.'],
    ['akane','Akane, éclat du crépuscule','Ninja','C','紅','#df8b78','#d5a88c','#9c5b61','Une promesse tenue','Elle veille sur son village avec une patience aussi vive que sa lame.'],
    ['noa','Noa, astronome lunaire','Science-fiction','EP','☄','#8a9dec','#d2b19d','#565d9b','Là où naissent les étoiles','Ses calculs ont prédit la chute d’une étoile… et l’arrivée d’un héros.'],
    ['elias','Elias, veilleur des brumes','Surnaturel','UC','☽','#a5a0d4','#c3a28c','#5f607f','Le gardien du seuil','Dans le brouillard, il reconnaît les voix que les vivants ont oubliées.'],
    ['lune','Lune, cueilleuse de reliques','Aventure','R','◇','#83cbb1','#d4a98d','#568b83','La curiosité en héritage','Chaque ruine abrite une énigme, chaque énigme une histoire.'],
    ['jin','Jin, dragon du nord','Fantasy','LEG','龍','#e7b857','#d8a37e','#5e719c','Le serment de givre','Son souffle calme les tempêtes. Son courage, lui, les provoque.'],
    ['mei','Mei, voltigeuse solaire','Shonen','C','☀','#ecbf70','#d8ae92','#b47c49','Toujours plus haut','Mei n’a jamais rencontré un obstacle qu’elle n’ait pas voulu escalader.'],
    ['shiro','Shiro, renard de papier','Ninja','UC','狐','#e79b94','#dfbca1','#d7d4d0','Le malin aux mille visages','Il apparaît où on ne l’attend pas et disparaît avant les questions.'],
    ['vega','Vega, mécanicienne orbitale','Science-fiction','R','⚙','#e3a578','#cda88e','#548fa1','Le génie de la station','Pour Vega, aucune machine n’est irréparable. Certaines demandent juste un marteau.'],
    ['rin','Rin, médium des lucioles','Surnaturel','C','✧','#c8a5d9','#dbb9a1','#8a7198','Une lumière dans la nuit','Les lucioles lui confient les secrets qu’elles ont surpris au crépuscule.'],
    ['pax','Pax, apprenti des marées','Aventure','UC','≈','#72bcd3','#c9a78c','#41778c','L’océan comme boussole','La mer change d’avis. Pax a appris à changer avec elle.'],
    ['aya','Aya, cœur de comète','Fantasy','EP','☄','#e9a9ce','#d4a38d','#8a5b84','Une trajectoire à elle','Elle traverse le ciel à sa façon, sans demander la permission aux étoiles.'],
    ['hiro','Hiro, champion du quartier','Shonen','C','拳','#e78368','#d4a283','#a74c43','Le sourire avant le combat','Il se bat pour les siens, puis offre toujours le premier bol de ramen.'],
    ['kira','Kira, ombre incarnat','Ninja','R','刃','#e57d92','#d5a58a','#824558','Rapide comme la rumeur','On l’a vue à l’est. On l’a juré au nord. La vérité est déjà loin.'],
    ['atlas','Atlas, archiviste stellaire','Science-fiction','UC','⌘','#83bdcf','#c5a98c','#496d82','Mémoire des mondes','Chaque planète visitée rejoint son grand atlas vivant.'],
    ['loki','Loki, conteur des ombres','Surnaturel','EP','☠','#a791d6','#c5a48f','#60547e','Le rire derrière le voile','Ses histoires font rire les enfants et réfléchir les rois.'],
    ['nami','Nami, capitaine des brisants','Aventure','C','⚓','#77bfc2','#c9a184','#4c7d7f','La mer n’a pas de frontières','Son équipage connaît le prix de la liberté et le goût du gingembre confit.'],
    ['sol','Sol, gardien du zénith','Fantasy','MYTH','☼','#efc769','#d6a88a','#c18c3f','La lumière première','Quand l’aube s’est éteinte, Sol a porté le jour dans ses mains.'],
    ['tetsu','Tetsu, forgeur de volonté','Shonen','UC','⚒','#d88b61','#cfa68d','#77574a','Plus solide que l’acier','Il façonne les armes, mais c’est la confiance qui les rend invincibles.'],
    ['maki','Maki, danseuse des lames','Ninja','EP','舞','#de9bce','#d5a88f','#9c5d89','La grâce du mouvement','Son art est une danse dont chaque pas déjoue le destin.'],
    ['ion','Ion, messager quantique','Science-fiction','C','⌁','#81c8d7','#c8a68e','#3b8596','Déjà demain','Il arrive parfois avant d’avoir reçu le message.'],
    ['nox','Nox, chien des nuits','Surnaturel','LEG','♆','#a490ce','#c39c88','#534868','Le veilleur des songes','Nox accompagne les âmes perdues jusqu’au seuil de leurs rêves.'],
    ['freya','Freya, botaniste des abysses','Aventure','R','❋','#91c59b','#d8b195','#4e8060','La vie trouve toujours un chemin','Ses jardins sous-marins brillent dans les profondeurs sans lune.'],
    ['rei','Rei, championne des nébuleuses','Shonen','EP','星','#e8a1b8','#d3a992','#805878','L’ultime tournoi','Son dernier duel ne sera pas le plus difficile : ce sera celui contre elle-même.'],
    ['sayo','Sayo, flèche sans ombre','Ninja','C','➶','#82a7d6','#d5ae97','#587392','Dans le mille','Une cible, un souffle. Le reste n’est qu’un battement de cœur.'],
    ['echo','Echo, androïde mélomane','Science-fiction','UC','♫','#83cbd0','#c6a48c','#497d82','Une chanson, peut-être','Elle collectionne les mélodies pour comprendre ce que les humains appellent la joie.'],
    ['uma','Uma, gardienne des lanternes','Surnaturel','R','♧','#e6ad74','#d5ad93','#9b754d','La fête des esprits','À la nuit tombée, elle allume une lanterne pour chaque visiteur.'],
    ['basil','Basil, druide des frontières','Fantasy','UC','❧','#7ebc8b','#cba98d','#52785d','Là où les mondes se touchent','Basil fait pousser des ponts entre des royaumes que l’on croyait séparés.'],
    ['milo','Milo, mousse de l’infini','Aventure','C','⚑','#8fc1dd','#d1ad92','#55789a','Le début d’une odyssée','Son premier voyage tient dans une petite besace et beaucoup de courage.']
  ].map(([id,name,genre,rarity,glyph,hair,skin,robe,title,bio],index)=>({id,name,genre,rarity,glyph,hair,skin,robe,title,bio,index}));
  const missions = [
    {id:'open',icon:'▣',title:'Premier éclat',desc:'Ouvrir 1 booster',goal:1,reward:50,progress:s=>s.openedToday},
    {id:'cards',icon:'✧',title:'Une poignée de possibles',desc:'Révéler 5 cartes',goal:5,reward:35,progress:s=>s.cardsToday},
    {id:'unique',icon:'▧',title:'Galerie naissante',desc:'Découvrir 3 cartes différentes',goal:3,reward:60,progress:s=>s.uniqueToday}
  ];
  const achievements = [
    {id:'firstPack',icon:'✦',title:'Première ouverture',desc:'Ouvrir votre premier booster.',check:s=>s.totalPacks>=1},
    {id:'collector',icon:'▧',title:'Curiosité',desc:'Découvrir 10 cartes différentes.',check:s=>ownedUnique(s)>=10},
    {id:'shiny',icon:'◇',title:'Un éclat précieux',desc:'Trouver une carte épique ou supérieure.',check:s=>s.highest>=3},
    {id:'legend',icon:'♛',title:'À jamais légendaire',desc:'Trouver une carte légendaire.',check:s=>s.highest>=4},
    {id:'level5',icon:'↑',title:'Aventurier confirmé',desc:'Atteindre le niveau 5.',check:s=>s.level>=5}
  ];
  const today = () => new Date().toLocaleDateString('fr-CA');
  const freshState = () => ({boosters:5,chargeAt:Date.now(),counts:{},coins:120,xp:0,level:1,totalPacks:0,openedToday:0,cardsToday:0,uniqueToday:0,missionClaims:[],missionsDay:today(),lastLogin:today(),streak:1,loginClaimed:false,highest:0,backOwned:false,backEquipped:false,pending:null});
  let state;
  try { state = {...freshState(),...JSON.parse(localStorage.getItem(STORE)||'{}')}; } catch { state=freshState(); }
  state.counts ||= {}; state.boosters = Math.max(0,Math.min(CAP,Number(state.boosters)||0)); state.coins=Math.max(0,Number(state.coins)||0);
  if(state.missionsDay!==today()){state.missionsDay=today();state.openedToday=0;state.cardsToday=0;state.uniqueToday=0;state.missionClaims=[];}
  if(state.lastLogin!==today()){
    const yesterday=new Date(Date.now()-86400000).toLocaleDateString('fr-CA');
    state.streak=state.lastLogin===yesterday?(state.streak||1)+1:1;state.lastLogin=today();state.loginClaimed=false;
  }
  function save(){try{localStorage.setItem(STORE,JSON.stringify(state));}catch(e){console.warn('Sauvegarde indisponible',e);}}
  function ownedUnique(s=state){return Object.values(s.counts||{}).filter(n=>n>0).length;}
  function totalOwned(s=state){return Object.values(s.counts||{}).reduce((a,b)=>a+b,0);}
  function xpForNext(level=state.level){return 100+(level-1)*50;}
  function gainXp(amount){state.xp+=amount;while(state.xp>=xpForNext()){state.xp-=xpForNext();state.level++;state.coins+=25;notify(`Niveau ${state.level} atteint · +25 ✧`);}}
  function tick(){
    const now=Date.now();
    if(state.boosters>=CAP){state.boosters=CAP;state.chargeAt=null;}
    else if(!Number.isFinite(state.chargeAt)){state.chargeAt=now;}
    else if(now>=state.chargeAt+INTERVAL){
      const earned=Math.floor((now-state.chargeAt)/INTERVAL);state.boosters=Math.min(CAP,state.boosters+earned);
      state.chargeAt=state.boosters>=CAP?null:state.chargeAt+earned*INTERVAL;
    }
    if(now < (state.chargeAt||now)) state.chargeAt=now;
    save();renderTimer();
  }
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  let toastTimer;
  function notify(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600);}
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function rarityRank(code){return ['C','UC','R','EP','LEG','MYTH'].indexOf(code);}
  function weightedCard(){const roll=Math.random();const target=roll<.002?'MYTH':roll<.025?'LEG':roll<.105?'EP':roll<.27?'R':roll<.54?'UC':'C';const pool=cards.filter(c=>c.rarity===target);return pool[Math.floor(Math.random()*pool.length)];}
  function cardArt(card,extra=''){
    const style=`--rarity-color:${rarityColor(card.rarity)};--artglow:${rarityGlow(card.rarity)};--hair:${card.hair};--skin:${card.skin};--robe:${card.robe}`;
    return `<div class="card-art ${extra} ${card.id==='kiara'?'featured':''}" style="${style}"><span class="rarity-pill">${card.rarity}</span><span class="card-glyph">${card.glyph}</span><span class="card-label">${esc(card.name)}</span>${state.counts[card.id]?`<span class="owned-badge">×${state.counts[card.id]}</span>`:''}</div>`;
  }
  function rarityColor(code){return {C:'#a5b2b4',UC:'#71ca9d',R:'#73a9f5',EP:'#c382ec',LEG:'#e7b857',MYTH:'#f28fae'}[code];}
  function rarityGlow(code){return {C:'rgba(147,171,173,.24)',UC:'rgba(84,207,147,.28)',R:'rgba(91,153,255,.32)',EP:'rgba(183,106,237,.34)',LEG:'rgba(235,186,79,.39)',MYTH:'rgba(238,89,146,.42)'}[code];}
  function cardMarkup(card,locked=false,extra=''){
    return `<article class="game-card rarity-${card.rarity} ${locked?'locked':''} ${extra}" data-card="${card.id}" style="--rarity-color:${rarityColor(card.rarity)};--artglow:${rarityGlow(card.rarity)};--hair:${card.hair};--skin:${card.skin};--robe:${card.robe}"><div class="card-art ${card.id==='kiara'?'featured':''}"><span class="rarity-pill">${card.rarity}</span><span class="card-glyph">${locked?'?':card.glyph}</span><span class="card-label">${locked?'Inconnue':esc(card.name)}</span>${!locked&&state.counts[card.id]?`<span class="owned-badge">×${state.counts[card.id]}</span>`:''}</div><div class="card-meta"><b>${locked?'???':esc(card.name)}</b><span>${locked?'À découvrir':esc(card.genre)} · ${locked?card.rarity:rarityNames[card.rarity]}</span></div></article>`;
  }
  function renderCollection(){
    const query=($('#cardSearch')?.value||'').trim().toLocaleLowerCase('fr');const rarity=$('#rarityFilter')?.value||'all';const genre=$('#genreFilter')?.value||'all';const ownedOnly=$('#ownedToggle')?.classList.contains('selected');
    const filtered=cards.filter(c=>(!query||c.name.toLocaleLowerCase('fr').includes(query))&&(rarity==='all'||c.rarity===rarity)&&(genre==='all'||c.genre===genre)&&(!ownedOnly||state.counts[c.id]));
    $('#cardGrid').innerHTML=filtered.length?filtered.map(c=>cardMarkup(c,!state.counts[c.id])).join(''):`<div class="empty-grid">Aucune carte ne correspond à votre recherche.<br><small>Essayez un autre nom ou un autre filtre.</small></div>`;
    $('#collectionSummary').textContent=`${ownedUnique()} carte${ownedUnique()===1?'':'s'} unique${ownedUnique()===1?'':'s'} découverte${ownedUnique()===1?'':'s'} · ${filtered.length} affichée${filtered.length===1?'':'s'}`;
    $('#collectionHeaderCount').innerHTML=`${ownedUnique()} <small>/ ${cards.length}</small>`;
    $('#navCardCount').textContent=ownedUnique();
  }
  function renderRecent(){
    const recent=Object.entries(state.counts).filter(([,n])=>n>0).map(([id])=>cards.find(c=>c.id===id)).filter(Boolean).slice(-5).reverse();
    $('#recentCards').innerHTML=recent.length?recent.map(c=>cardMarkup(c,false)).join(''):`<div class="recent-empty"><div><span>✧</span>Vos découvertes apparaîtront ici.<br>Ouvrez un booster pour commencer votre collection.</div></div>`;
  }
  function ownedPct(){return Math.round(ownedUnique()/cards.length*100);}
  function renderTimer(){
    const count=state.boosters;$('#boosterCount').innerHTML=`${count}<span>/${CAP}</span>`;$('#boosterBar').style.width=`${count/CAP*100}%`;
    $('.booster-meter').setAttribute('aria-valuenow',count);$('#openBooster').disabled=count<1;
    if(count>=CAP){$('#timerText').innerHTML='Réserve pleine <b>·</b> ouvrez un booster pour relancer le temps';$('#timerStatus').textContent='PLEIN';}
    else{
      const remaining=Math.max(0,(state.chargeAt||Date.now())+INTERVAL-Date.now());const minutes=Math.floor(remaining/60000),seconds=Math.floor(remaining%60000/1000);
      $('#timerText').innerHTML=`Prochain booster dans <b>${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}</b>`;$('#timerStatus').textContent='EN COURS';
    }
  }
  function missionProgress(m){return Math.min(m.goal,Math.max(0,m.progress(state)));}
  function missionDone(m){return missionProgress(m)>=m.goal;}
  function missionClaimed(id){return state.missionClaims.includes(id);}
  function claimMission(id){
    const m=missions.find(x=>x.id===id);if(!m||!missionDone(m)||missionClaimed(id))return;
    state.missionClaims.push(id);state.coins+=m.reward;save();renderAll();notify(`Mission accomplie · +${m.reward} ✧`);
  }
  function renderMissions(){
    $('#missionList').innerHTML=missions.map(m=>{const p=missionProgress(m),done=p>=m.goal,claimed=missionClaimed(m.id);return `<article class="mission-item"><div class="mission-symbol">${m.icon}</div><div class="mission-copy"><b>${m.title}</b><p>${m.desc}</p></div><div class="mission-progress-wrap"><div class="mission-progress"><i style="width:${p/m.goal*100}%"></i></div><span>${p} / ${m.goal}</span></div><div class="mission-reward">✧ ${m.reward}${done&&!claimed?`<button data-claim="${m.id}">Réclamer</button>`:claimed?'<button disabled>Obtenue ✓</button>':''}</div></article>`;}).join('');
    const claimedCount=missions.filter(m=>missionClaimed(m.id)).length;$('#missionBar').style.width=`${missionProgress(missions[0])*100}%`;$('#missionCount').textContent=`${missionProgress(missions[0])}/1`;$('#claimMission').disabled=!missionDone(missions[0])||missionClaimed('open');$('#claimMission').textContent=missionClaimed('open')?'Obtenue ✓':'Réclamer';$('#shopMissionClaim').disabled=!missionDone(missions[0])||missionClaimed('open');$('#shopMissionClaim').textContent=missionClaimed('open')?'Obtenue ✓':'Réclamer';
    $('#achievementGrid').innerHTML=achievements.map(a=>{const unlocked=a.check(state);return `<article class="achievement ${unlocked?'unlocked':'locked'}"><div class="achievement-icon">${a.icon}</div><b>${a.title}</b><p>${a.desc}</p></article>`;}).join('');
    $('#achievementCount').textContent=`${achievements.filter(a=>a.check(state)).length} / ${achievements.length} débloqués`;
  }
  function renderAll(){
    const pct=ownedPct();$('#coinCount').textContent=state.coins;$('#shopCoinCount').textContent=state.coins;$('#topLevel').textContent=`Niv. ${state.level}`;$('#sidebarLevel').textContent=`Niveau ${state.level}`;$('#streakNumber').textContent=`${state.streak} jour${state.streak>1?'s':''}`;$('#topXpBar').style.width=`${Math.min(100,state.xp/xpForNext()*100)}%`;
    $('#ownedCount').textContent=ownedUnique();$('#uniqueCount').textContent=`${ownedUnique()} cartes uniques`;$('#collectionPct').textContent=`${pct}% complété`;$('#collectionDonut').style.background=`conic-gradient(var(--gold) ${pct*3.6}deg,#252a37 ${pct*3.6}deg)`;
    renderTimer();renderCollection();renderRecent();renderMissions();
    $('#ownedToggle').classList.toggle('selected',!!state._ownedOnly);$('#ownedToggle span').textContent=state._ownedOnly?'Possédées':'Toutes';
  }
  function showView(name){
    const valid=['accueil','collection','missions','boutique'];if(!valid.includes(name))return;
    $$('.view').forEach(v=>v.classList.toggle('active',v.id===`view-${name}`));$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
    const labels={accueil:'Accueil',collection:'Ma collection',missions:'Missions',boutique:'Boutique'};$('#pageName').textContent=labels[name];$('#sidebar').classList.remove('mobile-open');window.scrollTo({top:0,behavior:'smooth'});if(name==='collection')renderCollection();
  }
  function detailCard(id){
    const card=cards.find(c=>c.id===id);if(!card)return;const locked=!state.counts[id];
    $('#cardDetailContent').innerHTML=`<div class="detail-layout"><div class="game-card rarity-${card.rarity}" style="--rarity-color:${rarityColor(card.rarity)};--artglow:${rarityGlow(card.rarity)};--hair:${card.hair};--skin:${card.skin};--robe:${card.robe}">${cardArt(card,'detail-art')}</div><div class="detail-copy"><span class="rarity-pill" style="--rarity-color:${rarityColor(card.rarity)}">${card.rarity} · ${rarityNames[card.rarity]}</span><h2>${locked?'???':esc(card.name)}</h2><div class="detail-genre">${esc(card.genre).toUpperCase()} · ASTRE OUBLIÉ</div><p>${locked?'Cette carte n’a pas encore rejoint votre collection. Ouvrez des boosters pour la découvrir.':esc(card.bio)}</p><div class="detail-number">CARTE ${String(card.index+1).padStart(2,'0')} / ${cards.length}</div><div class="detail-owned">${locked?'PAS ENCORE DÉCOUVERTE':`✦ ${state.counts[id]} exemplaire${state.counts[id]>1?'s':''} dans votre collection`}</div></div></div>`;
    $('#cardOverlay').classList.add('open');$('#cardOverlay').setAttribute('aria-hidden','false');
  }
  function closeDetail(){$('#cardOverlay').classList.remove('open');$('#cardOverlay').setAttribute('aria-hidden','true');}

  function startPack(){
    if(state.boosters<1){notify('Aucun booster disponible pour le moment.');return;}
    tick();if(state.boosters<1)return;
    if(state.boosters>=CAP)state.chargeAt=Date.now();
    state.boosters--;if(state.boosters>=CAP)state.chargeAt=null;else if(!Number.isFinite(state.chargeAt))state.chargeAt=Date.now();
    state.pending={cards:Array.from({length:5},weightedCard).map(c=>c.id),revealed:0,started:false};save();renderAll();showPack();
  }
  function showPack(){
    $('#packOverlay').classList.add('open');$('#packOverlay').setAttribute('aria-hidden','false');
    if(state.pending?.started)showReveal();else{$('#packStage').hidden=false;$('#packStage').classList.remove('opening');$('#revealArea').hidden=true;$('#packResults').hidden=true;$('#closePack').hidden=false;}
  }
  function revealNextCard(){
    const pending=state.pending;if(!pending)return;
    if(pending.revealed>=pending.cards.length){finishReveal();return;}
    const id=pending.cards[pending.revealed],card=cards.find(c=>c.id===id);pending.revealed++;save();
    $('#revealCounter').textContent=`CARTE ${String(pending.revealed).padStart(2,'0')} / 05`;
    $('#revealCardSlot').innerHTML=cardMarkup(card,false,'revealed-card');$('#revealCardSlot').firstElementChild.style.width='184px';$('#revealCardSlot').firstElementChild.style.setProperty('--i',pending.revealed-1);
    const button=$('#revealNext');button.textContent=pending.revealed<5?'Révéler la carte →':'Toutes les cartes révélées';button.disabled=pending.revealed===5;
    if(pending.revealed===5){$('#collectAll').hidden=false;button.hidden=true;}
  }
  function showReveal(){
    $('#packStage').hidden=true;$('#revealArea').hidden=false;$('#packResults').hidden=true;$('#closePack').hidden=true;
    $('#collectAll').hidden=true;$('#revealNext').hidden=false;$('#revealNext').disabled=false;$('#revealNext').textContent='Révéler la carte →';
    if(state.pending.revealed>0)revealNextCard();
  }
  function beginReveal(){
    if(!state.pending)return;state.pending.started=true;save();$('#packStage').classList.add('opening');$('#closePack').hidden=true;
    setTimeout(()=>{if(state.pending){showReveal();revealNextCard();}},720);
  }
  function finishReveal(){
    if(!state.pending)return;const ids=state.pending.cards;
    ids.forEach(id=>{state.counts[id]=(state.counts[id]||0)+1;const card=cards.find(c=>c.id===id);state.highest=Math.max(state.highest,rarityRank(card.rarity));});
    state.totalPacks++;state.openedToday++;state.cardsToday+=ids.length;state.uniqueToday=Math.min(3,ownedUnique());state.coins+=10;gainXp(25);state.pending=null;save();renderAll();
    $('#revealArea').hidden=true;$('#packResults').hidden=false;$('#closePack').hidden=false;
    const results=ids.map(id=>cards.find(c=>c.id===id));$('#resultsGrid').innerHTML=results.map((card,i)=>`<div class="result-card" style="--i:${i}">${cardMarkup(card,false)}</div>`).join('');
    $('#resultXp').textContent=`+ 25 XP · + 10 ✧`;$('#nextBooster').innerHTML=state.boosters>0?'Ouvrir le suivant <span>→</span>':'Continuer <span>→</span>';
    notify('Cartes ajoutées à votre collection · +25 XP');
  }
  function closePack(){
    if(state.pending?.started){notify('Révélez vos cartes puis récupérez-les pour continuer.');return;}
    $('#packOverlay').classList.remove('open');$('#packOverlay').setAttribute('aria-hidden','true');
  }
  function claimLogin(){
    if(state.loginClaimed){notify('Votre récompense du jour a déjà été récupérée.');return;}
    state.loginClaimed=true;state.coins+=30;save();renderAll();notify('Récompense quotidienne · +30 ✧');
  }
  function buyItem(item){
    if(item==='special'){
      if(state.coins<120){notify('Il vous faut 120 éclats pour cet échange.');return;}
      state.coins-=120;state.boosters=Math.min(CAP,state.boosters+1);if(state.boosters<CAP&&!Number.isFinite(state.chargeAt))state.chargeAt=Date.now();save();renderAll();notify(state.boosters===CAP?'Échange réussi · réserve pleine !':'Échange réussi · +1 booster spécial');
    } else if(item==='back'){
      if(state.backOwned){state.backEquipped=!state.backEquipped;save();notify(state.backEquipped?'Dos Encre équipé.':'Dos classique équipé.');renderAll();return;}
      if(state.coins<350){notify('Il vous faut 350 éclats pour ce cosmétique.');return;}
      state.coins-=350;state.backOwned=true;state.backEquipped=true;save();renderAll();notify('Dos de carte Encre débloqué et équipé !');
    }
  }
  function renderClockAndSave(){tick();}
  function restorePending(){if(state.pending){showPack();}}

  function bindEvents(){
    $$('[data-nav]').forEach(button=>button.addEventListener('click',()=>showView(button.dataset.nav)));
    $$('.nav-item').forEach(button=>button.addEventListener('click',()=>showView(button.dataset.view)));

    $('#mobileMenu').addEventListener('click',()=>$('#sidebar').classList.toggle('mobile-open'));
    document.addEventListener('click',event=>{
      if(window.innerWidth<=760&&!event.target.closest('#sidebar')&&!event.target.closest('#mobileMenu'))$('#sidebar').classList.remove('mobile-open');
    });

    $('#openBooster').addEventListener('click',startPack);
    $('#packStage').addEventListener('click',beginReveal);
    $('#revealNext').addEventListener('click',revealNextCard);
    $('#collectAll').addEventListener('click',finishReveal);
    $('#closePack').addEventListener('click',closePack);
    $('#cardOverlay').addEventListener('click',event=>{if(event.target===event.currentTarget)closeDetail();});
    $('#closeCard').addEventListener('click',closeDetail);

    $('#nextBooster').addEventListener('click',()=>{
      $('#packOverlay').classList.remove('open');$('#packOverlay').setAttribute('aria-hidden','true');
      if(state.boosters>0)startPack();
    });

    $('#cardSearch').addEventListener('input',renderCollection);
    $('#rarityFilter').addEventListener('change',renderCollection);
    $('#genreFilter').addEventListener('change',renderCollection);
    $('#ownedToggle').addEventListener('click',()=>{
      state._ownedOnly=!state._ownedOnly;save();renderAll();
    });

    $('#cardGrid').addEventListener('click',event=>{
      const card=event.target.closest('[data-card]');if(card)detailCard(card.dataset.card);
    });
    $('#recentCards').addEventListener('click',event=>{
      const card=event.target.closest('[data-card]');if(card)detailCard(card.dataset.card);
    });

    $('#missionList').addEventListener('click',event=>{
      const button=event.target.closest('[data-claim]');if(button)claimMission(button.dataset.claim);
    });
    $('#claimMission').addEventListener('click',()=>claimMission('open'));
    $('#shopMissionClaim').addEventListener('click',()=>claimMission('open'));
    $('#miniReward').addEventListener('click',claimLogin);

    $$('[data-buy]').forEach(button=>button.addEventListener('click',()=>buyItem(button.dataset.buy)));
    $('#settingsBtn').addEventListener('click',()=>{
      if(confirm('Réinitialiser toutes les données de cette partie ? Cette action est définitive.')){
        localStorage.removeItem(STORE);state=freshState();save();showView('accueil');renderAll();notify('Nouvelle partie créée');
      }
    });

    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        if($('#cardOverlay').classList.contains('open'))closeDetail();
        if($('#sidebar').classList.contains('mobile-open'))$('#sidebar').classList.remove('mobile-open');
      }
    });
  }

  tick();
  bindEvents();
  renderAll();
  restorePending();
  setInterval(tick,1000);
})();
