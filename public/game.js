const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,groundY,last=0,running=false,paused=false,score=0,wave=1,health=100,xp=0,xpNeed=100,level=1;
let spawnTimer=0,shotTimer=0,reloadTimer=0,ammo=4,screenShake=0,waveTimer=30,greenSpawnedForWave=0;let enemies=[],bullets=[],particles=[],damageTexts=[];
const player={x:0,y:0,r:15,tx:0,ty:0};
const upgrades={damage:1,fireRate:.22,multishot:1,backShot:0,speed:1,pierce:0,heal:0,reload:1.8,fire:0,swords:0,swordSpeed:0,ice:0,magic:0};
const catalog=[
 {id:'damage',icon:'◆',tag:'PUISSANCE',name:'Munition lourde',desc:'Augmente les dégâts des projectiles.',gain:'+1 dégât'},
 {id:'fireRate',icon:'»',tag:'CADENCE',name:'Tir accéléré',desc:'Réduit le délai entre chaque tir.',gain:'-18% délai de tir'},
 {id:'multishot',icon:'≋',tag:'MULTI-TIR',name:'Tir en éventail',desc:'Ajoute un projectile à chaque salve.',gain:'+1 projectile'},
 {id:'backShot',icon:'↤',tag:'TIR ARRIÈRE',name:'Tir arrière',desc:'Ajoute une balle vers l’arrière à chaque tir. Chaque rang élargit l’éventail arrière.',gain:'+1 balle arrière'},
 {id:'speed',icon:'➜',tag:'AGILITÉ',name:'Propulseurs',desc:'Augmente la vitesse de déplacement.',gain:'+18% vitesse'},
 {id:'pierce',icon:'╱',tag:'PERCEMENT',name:'Charge perforante',desc:'Les tirs traversent une cible supplémentaire.',gain:'+1 cible traversée'},
 {id:'heal',icon:'+',tag:'SYSTÈME',name:'Réparation',desc:'Restaure immédiatement 40 points de santé.',gain:'+40 santé'},
  {id:'reload',icon:'↻',tag:'RECHARGE',name:'Chargeur rapide',desc:'Réduit le temps de recharge après 4 tirs.',gain:'-18% temps de recharge'},
  {id:'fire',icon:'🔥',tag:'DÉGÂTS DE FEU',name:'Couronne ardente',desc:'Inflige des dégâts de feu continus aux ennemis proches. Chaque rang ajoute 1 dégât par seconde.',gain:'+{n} dégât feu / seconde'},
  {id:'swords',icon:'◆',tag:'ORBITALE',name:'Épées tournantes',desc:'Ajoute une épée qui tourne autour du joueur et inflige des dégâts.',gain:'+1 épée orbitale'},
  {id:'swordSpeed',icon:'↻',tag:'VITESSE ORBITALE',name:'Élan tranchant',desc:'Augmente la vitesse de rotation des épées tournantes.',gain:'+18% vitesse des épées'},
  {id:'ice',icon:'❄',tag:'DÉGÂTS DE GLACE',name:'Gel glacé',desc:'Inflige 1 dégât toutes les 0,5 seconde et ralentit de 50 % pendant 1 seconde.',gain:'1 dégât +50 % ralentissement'},
  {id:'magic',icon:'✧',tag:'AURA MAGIQUE',name:'Cercle magique',desc:'Un cercle de magie entoure le joueur et inflige des dégâts aux ennemis proches. Chaque rang ajoute 1 dégât par seconde.',gain:'+{n} dégât magique / seconde'}
];
function resize(){const dpr=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect();W=r.width;H=r.height;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);groundY=H*.74;if(player.x===0){player.x=W*.5;player.y=groundY;player.tx=player.x;player.ty=player.y}}addEventListener('resize',resize);resize();
const levels={};catalog.forEach(u=>levels[u.id]=0);
function start(){running=true;paused=false;score=0;wave=1;waveTimer=30;health=100;xp=0;xpNeed=100;level=1;spawnTimer=2.2;shotTimer=.15;reloadTimer=0;ammo=4;enemies=[];bullets=[];particles=[];Object.assign(upgrades,{damage:1,fireRate:.22,multishot:1,backShot:0,speed:1,pierce:0,heal:0,reload:1.8,fire:0,swords:0,swordSpeed:0,ice:0,magic:0});catalog.forEach(u=>levels[u.id]=0);greenSpawnedForWave=0;
  for(let i=0;i<1;i++)spawnEnemy();
  spawnEnemy('green');
  player.x=W*.5;player.y=groundY;player.tx=player.x;player.ty=player.y;document.getElementById('start').classList.add('hidden');document.getElementById('over').classList.add('hidden');document.getElementById('levelup').classList.add('hidden');last=performance.now()}
document.getElementById('startBtn').onclick=start;document.getElementById('againBtn').onclick=start;
let saved={zoom:1,damageNumbers:false};
try{saved=JSON.parse(localStorage.getItem('nightwatchSettings')||'{"zoom":1,"damageNumbers":false}')||saved}catch(e){saved={zoom:1,damageNumbers:false}}
let gameZoom=Math.max(.8,Math.min(1.2,Number(saved.zoom)||1)),showDamageNumbers=!!saved.damageNumbers;
const settings=document.getElementById('settings'),zoomValue=document.getElementById('zoomValue');
function saveSettings(){localStorage.setItem('nightwatchSettings',JSON.stringify({zoom:gameZoom,damageNumbers:showDamageNumbers}))}
function applyZoom(){document.getElementById('app').style.setProperty('--game-zoom',gameZoom);canvas.style.transform=`scale(${gameZoom})`;canvas.style.transformOrigin='center';zoomValue.textContent=Math.round(gameZoom*100)+'%';resize()}
function updateDamageToggle(){document.getElementById('damageYes').classList.toggle('active',showDamageNumbers);document.getElementById('damageNo').classList.toggle('active',!showDamageNumbers)}
document.getElementById('dictionaryBtn').onclick=()=>document.getElementById('dictionary').classList.remove('hidden');
document.getElementById('dictionaryClose').onclick=()=>document.getElementById('dictionary').classList.add('hidden');
const dictionaryLevels={
 damage:['+1 dégât','+2 dégâts','+3 dégâts'],fireRate:['-18 % délai','-33 % délai','-45 % délai'],multishot:['+1 projectile','+2 projectiles','+3 projectiles'],backShot:['+1 balle arrière','+2 balles arrière','+3 balles arrière'],speed:['+18 % vitesse','+36 % vitesse','+54 % vitesse'],pierce:['1 cible supplémentaire','2 cibles supplémentaires','3 cibles supplémentaires'],heal:['+40 santé','+80 santé','Santé restaurée'],reload:['-18 % recharge','-33 % recharge','-45 % recharge'],fire:['+1 feu / seconde','+2 feu / seconde','+3 feu / seconde'],swords:['1 épée orbitale','2 épées orbitales','3 épées orbitales'],swordSpeed:['+18 % vitesse','+36 % vitesse','+54 % vitesse'],ice:['1 dégât / 0,5 s','1 dégât + glace II','1 dégât + glace III'],magic:['+1 magie / seconde','+2 magie / seconde','+3 magie / seconde']
};
function renderDictionary(){const grid=document.getElementById('dictionaryGrid');grid.innerHTML=catalog.map(u=>`<article class="dictionary-card"><div class="dictionary-icon">${u.icon}</div><div class="dictionary-copy"><strong>${u.name}</strong><small>${u.desc}</small><div class="rank-list">${dictionaryLevels[u.id].map((text,i)=>`<div><span>RANG ${['I','II','III'][i]}</span><b>${text}</b></div>`).join('')}</div></div></article>`).join('')}
renderDictionary();
document.getElementById('settingsBtn').onclick=()=>settings.classList.remove('hidden');
document.getElementById('settingsClose').onclick=()=>settings.classList.add('hidden');
document.getElementById('zoomOut').onclick=()=>{gameZoom=Math.max(.8,Math.round((gameZoom-.1)*10)/10);applyZoom();saveSettings()};
document.getElementById('zoomIn').onclick=()=>{gameZoom=Math.min(1.2,Math.round((gameZoom+.1)*10)/10);applyZoom();saveSettings()};
document.getElementById('damageYes').onclick=()=>{showDamageNumbers=true;updateDamageToggle();saveSettings()};
document.getElementById('damageNo').onclick=()=>{showDamageNumbers=false;updateDamageToggle();saveSettings()};
applyZoom();updateDamageToggle();
const cross=document.getElementById('crosshair');
const joystick={active:false,pointerId:null,originX:0,originY:0,x:0,y:0};
function moveFromJoystick(){
 if(!joystick.active)return;
 const deadZone=8,maxDistance=54;
 const dx=joystick.x,dy=joystick.y,distance=Math.hypot(dx,dy);
 if(distance<deadZone)return;
 const speed=Math.min(1,distance/maxDistance);
 const nx=dx/distance,ny=dy/distance;
 player.tx=Math.max(35,Math.min(W-35,player.tx+nx*210*speed*(1/60)*upgrades.speed));
 player.ty=Math.max(H*.28,Math.min(groundY,player.ty+ny*210*speed*(1/60)*upgrades.speed));
}
function updateJoystick(e){
 if(!joystick.active||e.pointerId!==joystick.pointerId)return;
 const r=canvas.getBoundingClientRect();
 joystick.x=e.clientX-r.left-joystick.originX;
 joystick.y=e.clientY-r.top-joystick.originY;
 const distance=Math.hypot(joystick.x,joystick.y),maxDistance=54;
 if(distance>maxDistance){joystick.x*=maxDistance/distance;joystick.y*=maxDistance/distance}
 cross.style.setProperty('--knob-x',joystick.x+'px');
 cross.style.setProperty('--knob-y',joystick.y+'px');
}
canvas.addEventListener('pointerdown',e=>{
 if(!running||paused)return;
 e.preventDefault();
 const r=canvas.getBoundingClientRect();
 joystick.active=true;joystick.pointerId=e.pointerId;
 joystick.originX=e.clientX-r.left;joystick.originY=e.clientY-r.top;joystick.x=0;joystick.y=0;
 cross.style.left=joystick.originX+'px';cross.style.top=joystick.originY+'px';cross.style.setProperty('--knob-x','0px');cross.style.setProperty('--knob-y','0px');cross.style.display='block';
 canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove',updateJoystick);
canvas.addEventListener('pointerup',e=>{if(e.pointerId===joystick.pointerId){joystick.active=false;joystick.pointerId=null;joystick.x=0;joystick.y=0;cross.style.display='none'}});
canvas.addEventListener('pointercancel',e=>{if(e.pointerId===joystick.pointerId){joystick.active=false;joystick.pointerId=null;cross.style.display='none'}});
addEventListener('keydown',e=>{const k=165;if(e.code==='ArrowLeft'||e.code==='KeyA')player.tx-=k;if(e.code==='ArrowRight'||e.code==='KeyD')player.tx+=k;if(e.code==='ArrowUp'||e.code==='KeyW')player.ty-=k;if(e.code==='ArrowDown'||e.code==='KeyS')player.ty+=k});
function burst(x,y,n,c){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*180,vy:(Math.random()-.5)*180,a:1,c,s:2+Math.random()*4})}
function spawnEnemy(typeOverride){
  const edge=Math.floor(Math.random()*4);
  const margin=44;
  let x,y;
  if(edge===0){x=margin+Math.random()*Math.max(1,W-margin*2);y=-margin}
  else if(edge===1){x=W+margin;y=margin+Math.random()*Math.max(1,H-margin*2)}
  else if(edge===2){x=margin+Math.random()*Math.max(1,W-margin*2);y=H+margin}
  else{x=-margin;y=margin+Math.random()*Math.max(1,H-margin*2)}
  const roll=Math.random();
  const type=typeOverride||roll>.94?'orange':roll>.82?'heavy':roll>.55?'fast':'normal';
  const stats={normal:[22,72,15,2],fast:[14,115,11,2],heavy:[34,48,21,10],orange:[8,288,20,10],green:[22,72,15,2]}[type];
  const baseHp=stats[3];
  const hp=baseHp*Math.pow(2,wave-1);
  const size=stats[2]*(1.2+Math.random()*.15);
  enemies.push({type,x,y,size,r:size*.75,hp,maxHp:hp,speed:stats[0]*(1+level*.025),hit:0,spawn:.35});
  if(type==='green')greenSpawnedForWave=1;
}
function showLevelUp(){paused=true;level++;document.getElementById('level').textContent=level;const panel=document.getElementById('levelup');const cards=document.getElementById('cards');cards.innerHTML='';let pool=[...catalog].sort(()=>Math.random()-.5).slice(0,3);for(const u of pool){const card=document.createElement('div');card.className='upgrade-card';card.innerHTML=`<div class="icon">${u.icon}</div><div class="tag">${u.tag}</div><h3>${u.name}</h3><strong>${u.gain.replace('{n}',levels[u.id]+1)}</strong><button class="info-btn" type="button" aria-label="Afficher la description">i</button><div class="upgrade-desc" role="tooltip">${u.desc}</div>`;const info=card.querySelector('.info-btn');info.onclick=e=>{e.stopPropagation();card.classList.toggle('show-desc')};card.onclick=()=>choose(u);cards.appendChild(card)}panel.classList.remove('hidden')}
function choose(u){levels[u.id]++;if(u.id==='damage')upgrades.damage*=1.28;if(u.id==='fireRate')upgrades.fireRate=Math.max(.08,upgrades.fireRate*.82);if(u.id==='multishot')upgrades.multishot=Math.min(5,upgrades.multishot+1);if(u.id==='backShot')upgrades.backShot++;if(u.id==='speed')upgrades.speed=Math.min(2,upgrades.speed+.18);if(u.id==='pierce')upgrades.pierce++;if(u.id==='heal')health=Math.min(100,health+40);if(u.id==='reload')upgrades.reload=Math.max(.5,upgrades.reload*.82);if(u.id==='fire')upgrades.fire++;if(u.id==='swords')upgrades.swords++;if(u.id==='swordSpeed')upgrades.swordSpeed++;if(u.id==='ice')upgrades.ice++;if(u.id==='magic')upgrades.magic++;document.getElementById('levelup').classList.add('hidden');paused=false}
function addXp(amount){xp+=amount;if(xp>=xpNeed){xp-=xpNeed;xpNeed=Math.floor(xpNeed*1.28);showLevelUp()}}
function awardEnemyXp(e){if(e.xpAwarded)return;e.xpAwarded=true;const baseXp=Math.round(e.size*2);addXp(e.type==='green'?baseXp*5:baseXp)}
function updateMagic(dt){if(upgrades.magic<=0)return;for(const e of enemies){if(e.hp<=0)continue;e.magicTimer=(e.magicTimer||0)-dt;if(e.magicTimer<=0&&Math.hypot(e.x-player.x,e.y-player.y)<72+e.r){e.hp-=upgrades.magic;e.magicTimer=1;e.hit=.12;burst(e.x,e.y,5,'#c89aff');if(e.hp<=0){score+=e.type==='heavy'?180:e.type==='fast'?120:100;awardEnemyXp(e);burst(e.x,e.y,14,'#c89aff')}}}}
function endGame(){running=false;document.getElementById('finalScore').textContent=Math.floor(score).toLocaleString();document.getElementById('finalWave').textContent=wave;setTimeout(()=>document.getElementById('over').classList.remove('hidden'),400)}
function update(dt){if(paused)return;dt=Math.min(dt,.033);moveFromJoystick();updateMagic(dt);waveTimer-=dt;if(waveTimer<=0){wave++;waveTimer=30;greenSpawnedForWave=0;spawnEnemy('green');for(const e of enemies){e.hp*=2;e.maxHp*=2}}for(const e of enemies){e.slowTimer=Math.max(0,(e.slowTimer||0)-dt);e.iceTimer=(e.iceTimer||0)-dt;if(upgrades.ice>0&&e.hp>0&&e.iceTimer<=0){e.hp-=upgrades.ice;e.iceTimer=.5;e.slowTimer=1;if(e.hp<=0){score+=100;awardEnemyXp(e);burst(e.x,e.y,14,'#b9eaff')}}}for(const e of enemies){if(upgrades.fire>0&&e.hp>0&&Math.hypot(e.x-player.x,e.y-player.y)<90){e.fireTimer=(e.fireTimer||0)-dt;if(e.fireTimer<=0){e.hp-=upgrades.fire;e.fireTimer=1;burst(e.x,e.y,4,'#ff7a45');if(e.hp<=0)awardEnemyXp(e)}}}const swordRotationRate=900/(1+upgrades.swordSpeed*.18);for(let i=0;i<upgrades.swords;i++){const angle=(performance.now()/swordRotationRate)+i*Math.PI*2/Math.max(1,upgrades.swords),sx=player.x+Math.cos(angle)*62,sy=player.y+Math.sin(angle)*62;for(const e of enemies){if(e.hp>0&&Math.hypot(sx-e.x,sy-e.y)<e.r+10){e.hp-=1;e.hit=.12;if(e.hp<=0){score+=100;awardEnemyXp(e);burst(e.x,e.y,12,'#61d7d4')}}}}spawnTimer-=dt;if(spawnTimer<=0){
  const count=1;
  for(let i=0;i<count;i++)spawnEnemy();
  spawnTimer=Math.max(.65,1.65-wave*.012-Math.random()*.35);
}
 if(reloadTimer>0){reloadTimer-=dt;if(reloadTimer<=0){reloadTimer=0;ammo=4}}else{shotTimer-=dt;if(shotTimer<=0&&ammo>0){
  let target=null,bestDistance=Infinity;
  for(const enemy of enemies){
   if(enemy.hp<=0)continue;
   const dx=enemy.x-player.x,dy=enemy.y-player.y,distance=dx*dx+dy*dy;
   if(distance<bestDistance){bestDistance=distance;target=enemy}
  }
  const angle=target?Math.atan2(target.y-player.y,target.x-player.x):Math.atan2(player.ty-player.y,player.tx-player.x);
  for(let i=0;i<upgrades.multishot;i++){
   const spread=(i-(upgrades.multishot-1)/2)*.12,a=angle+spread;
   bullets.push({x:player.x+Math.cos(a)*24,y:player.y+Math.sin(a)*24,vx:Math.cos(a)*720,vy:Math.sin(a)*720,r:4,life:1.4,pierce:upgrades.pierce});
  }
  for(let i=0;i<upgrades.backShot;i++){
   const spread=(i-(upgrades.backShot-1)/2)*.12,a=angle+Math.PI+spread;
   bullets.push({x:player.x+Math.cos(a)*24,y:player.y+Math.sin(a)*24,vx:Math.cos(a)*720,vy:Math.sin(a)*720,r:4,life:1.4,pierce:upgrades.pierce});
  }
   ammo--;shotTimer=upgrades.fireRate;if(ammo===0)reloadTimer=upgrades.reload
  }}
 player.tx=Math.max(35,Math.min(W-35,player.tx));player.ty=Math.max(H*.28,Math.min(groundY,player.ty));player.x+=(player.tx-player.x)*Math.min(1,dt*7*upgrades.speed);player.y+=(player.ty-player.y)*Math.min(1,dt*7*upgrades.speed);
 for(const e of enemies){const a=Math.atan2(player.y-e.y,player.x-e.x);const slow=e.slowTimer>0?.5:1;e.x+=Math.cos(a)*e.speed*slow*dt;e.y+=Math.sin(a)*e.speed*slow*dt;e.hit=Math.max(0,e.hit-dt);if(Math.hypot(e.x-player.x,e.y-player.y)<e.r+player.r){health-=e.type==='heavy'?28:17;screenShake=10;burst(player.x,player.y,18,'#ff4c67');e.hp=0}} 
 for(const b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;for(const e of enemies){if(e.hp>0&&Math.hypot(b.x-e.x,b.y-e.y)<b.r+e.r){e.hp-=upgrades.damage;b.life-=b.pierce>=0?.01:1;e.hit=.12;e.pierceHits=(e.pierceHits||0)+1;if(e.pierceHits>b.pierce)b.life=0;burst(b.x,b.y,5,'#61d7d4');if(e.hp<=0){score+=e.type==='heavy'?180:e.type==='fast'?120:100;awardEnemyXp(e);burst(e.x,e.y,14,'#ff4c67')}}}}
 bullets=bullets.filter(b=>b.life>0&&b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);enemies=enemies.filter(e=>e.hp>0&&e.x>-80&&e.x<W+80&&e.y>-80&&e.y<H+80);particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.a-=dt*1.8});particles=particles.filter(p=>p.a>0);screenShake=Math.max(0,screenShake-dt*30);
 document.getElementById('healthText').textContent=Math.max(0,Math.ceil(health));document.getElementById('healthBar').style.width=Math.max(0,health)+'%';document.getElementById('xpBar').style.width=Math.min(100,xp/xpNeed*100)+'%';document.getElementById('score').textContent=String(Math.floor(score)).padStart(6,'0');document.getElementById('wave').textContent=String(wave).padStart(2,'0');if(health<=0)endGame()}
function line(x1,y1,x2,y2,c){ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function draw(){ctx.save();if(screenShake)ctx.translate((Math.random()-.5)*screenShake,(Math.random()-.5)*screenShake);ctx.fillStyle='#071a38';ctx.fillRect(-20,-20,W+40,H+40);
 if(upgrades.fire>0){const pulse=.5+.5*Math.sin(performance.now()/180);ctx.save();ctx.globalAlpha=.18+.08*pulse;ctx.fillStyle='#ff7a1a';ctx.beginPath();ctx.arc(player.x,player.y,90,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.7;ctx.strokeStyle='#ffb52e';ctx.lineWidth=3;ctx.shadowBlur=18;ctx.shadowColor='#ff6a00';ctx.beginPath();ctx.arc(player.x,player.y,90,0,Math.PI*2);ctx.stroke();ctx.restore()}
 if(upgrades.ice>0){ctx.save();const pulse=.5+.5*Math.sin(performance.now()/260);ctx.globalAlpha=.22+.08*pulse;ctx.fillStyle='#70d9ff';ctx.beginPath();ctx.arc(player.x,player.y,112,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.8;ctx.strokeStyle='#b9efff';ctx.lineWidth=3;ctx.shadowBlur=18;ctx.shadowColor='#75dfff';ctx.beginPath();ctx.arc(player.x,player.y,112,0,Math.PI*2);ctx.stroke();ctx.restore()}
 if(upgrades.magic>0){const pulse=.5+.5*Math.sin(performance.now()/220);ctx.save();ctx.globalAlpha=.1+.06*pulse;ctx.fillStyle='#bd78ff';ctx.beginPath();ctx.arc(player.x,player.y,72,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.65+.25*pulse;ctx.strokeStyle='#d5a5ff';ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor='#9b5cff';ctx.setLineDash([6,8]);ctx.lineDashOffset=-performance.now()/45;ctx.beginPath();ctx.arc(player.x,player.y,72,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=.35;ctx.lineWidth=1;ctx.beginPath();ctx.arc(player.x,player.y,64,0,Math.PI*2);ctx.stroke();ctx.restore()}
 const swordRotationRate=900/(1+upgrades.swordSpeed*.18);for(let i=0;i<upgrades.swords;i++){const angle=(performance.now()/swordRotationRate)+i*Math.PI*2/Math.max(1,upgrades.swords),sx=player.x+Math.cos(angle)*62,sy=player.y+Math.sin(angle)*62;ctx.save();ctx.translate(sx,sy);ctx.rotate(angle);ctx.fillStyle='#dbeafe';ctx.shadowBlur=10;ctx.shadowColor='#61d7d4';ctx.fillRect(-3,-12,6,24);ctx.restore()}for(const b of bullets){ctx.shadowBlur=12;ctx.shadowColor='#61d7d4';ctx.fillStyle='#bafffa';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}
 for(const e of enemies){
  e.spawn=Math.max(0,(e.spawn||0)-.016);
  const s=e.size||e.r*1.5;
  ctx.save();ctx.translate(e.x,e.y);
  ctx.shadowBlur=e.hit?18:10;ctx.shadowColor=e.hit?'#fff':'#ff4c67';
  ctx.fillStyle=e.hit?'#fff':(e.type==='green'?'#42d96b':e.type==='orange'?'#ff9d27':e.type==='heavy'?'#c92f47':'#ff4c67');
  ctx.fillRect(-s/2,-s/2,s,s);
  ctx.strokeStyle=e.type==='green'?'#8cffac':e.type==='orange'?'#ffc56a':'#ff8b9b';ctx.lineWidth=2;ctx.strokeRect(-s/2,-s/2,s,s);
  ctx.restore();
  ctx.fillStyle='#35151d';ctx.fillRect(e.x-s/2,e.y-s/2-10,s,3);
  ctx.fillStyle=e.type==='green'?'#42d96b':e.type==='orange'?'#ff9d27':'#ff4c67';ctx.fillRect(e.x-s/2,e.y-s/2-10,s*(e.hp/e.maxHp),3);
 }for(const p of particles){ctx.globalAlpha=p.a;ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,p.s,p.s)}ctx.globalAlpha=1;ctx.save();ctx.translate(player.x,player.y);ctx.rotate(Math.atan2(player.ty-player.y,player.tx-player.x));ctx.scale(.75,.75);ctx.shadowBlur=15;ctx.shadowColor='#61d7d4';ctx.fillStyle='#b8f5f1';ctx.beginPath();ctx.moveTo(22,0);ctx.lineTo(-12,-14);ctx.lineTo(-18,-7);ctx.lineTo(-12,0);ctx.lineTo(-18,7);ctx.lineTo(-12,14);ctx.closePath();ctx.fill();ctx.restore();ctx.restore()}
function loop(t){if(running)update((t-last)/1000||0);last=t;draw();requestAnimationFrame(loop)}resize();requestAnimationFrame(loop);
