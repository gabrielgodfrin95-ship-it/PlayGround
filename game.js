const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,groundY,last=0,running=false,paused=false,score=0,wave=1,health=100,xp=0,xpNeed=100,level=1;
let spawnTimer=0,shotTimer=0,screenShake=0;let enemies=[],bullets=[],particles=[];
const player={x:0,y:0,r:20,tx:0,ty:0};
const upgrades={damage:1,fireRate:.22,multishot:1,speed:1,pierce:0,heal:0};
const catalog=[
 {id:'damage',icon:'◆',tag:'PUISSANCE',name:'Munition lourde',desc:'Augmente les dégâts des projectiles.',gain:'NIV. {n}'},
 {id:'fireRate',icon:'»',tag:'CADENCE',name:'Tir accéléré',desc:'Réduit le délai entre chaque tir.',gain:'NIV. {n}'},
 {id:'multishot',icon:'≋',tag:'MULTI-TIR',name:'Tir en éventail',desc:'Ajoute un projectile à chaque salve.',gain:'NIV. {n}'},
 {id:'speed',icon:'➜',tag:'AGILITÉ',name:'Propulseurs',desc:'Augmente la vitesse de déplacement.',gain:'NIV. {n}'},
 {id:'pierce',icon:'╱',tag:'PERCEMENT',name:'Charge perforante',desc:'Les tirs traversent une cible supplémentaire.',gain:'NIV. {n}'},
 {id:'heal',icon:'+',tag:'SYSTÈME',name:'Réparation',desc:'Restaure immédiatement 40 points de santé.',gain:'NIV. {n}'}
];
function resize(){const dpr=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect();W=r.width;H=r.height;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);groundY=H*.74;if(player.x===0){player.x=W*.5;player.y=groundY;player.tx=player.x;player.ty=player.y}}addEventListener('resize',resize);resize();
const levels={};catalog.forEach(u=>levels[u.id]=0);
function start(){running=true;paused=false;score=0;wave=1;health=100;xp=0;xpNeed=100;level=1;spawnTimer=.25;shotTimer=.15;enemies=[];bullets=[];particles=[];Object.assign(upgrades,{damage:1,fireRate:.22,multishot:1,speed:1,pierce:0,heal:0});catalog.forEach(u=>levels[u.id]=0);
  for(let i=0;i<5;i++)spawnEnemy();
  player.x=W*.5;player.y=groundY;player.tx=player.x;player.ty=player.y;document.getElementById('start').classList.add('hidden');document.getElementById('over').classList.add('hidden');document.getElementByElementById('levelup').classList.add('hidden');last=performance.now()}
document.getElementById('startBtn').onclick=start;document.getElementById('againBtn').onclick=start;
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
 e.preventEvent?.();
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
function burst(x,y,n,c){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random-.5)*180,vy:(Math.random-.5)*180,a:1,c,s:2+Math.random*4})}
function spawnEnemy(){
  const edge=Math.floor(Math.random()*4);
  const margin=44;
  let x,y;
  if(edge===0){x=margin+Math.random()*Math.max(1,W-margin*2);y=-margin}
  else if(edge===1){x=W+margin;y=margin+Math.random()*Math.max(1,H-margin*2)}
  else if(edge===2){x=margin+Math.random()*Math.max(1,W-margin*2);y=H+margin}
  else{x=-margin;y=margin+Math.random()*Math.max(1,H-margin*2)}
  const roll=Math.random();
  const type=roll>.82?'heavy':roll>.55?'fast':'normal';
  const stats={normal:[22,72,20],fast:[14,115,14],heavy:[34,48,28]}[type];
  enemies.push({type,x,y,size:stats[2]*(.9+Math.random()*.2),r:stats[2]*.75,hp:stats[1]*(1+level*.06),maxHp:stats[1]*(1+level*.06),speed:stats[0]*(1+level*.025),hit:0,spawn:.35});
}
function showLevelUp(){paused=true;level++;document.getElementById('level').textContent=level;const panel=document.getElementById('levelup');const cards=document.getElementById('cards');cards.innerHTML='';let pool=[...catalog].sort(()=>Math.random-.5).slice(0,3);for(const u of pool){const card=document.createElement('div');card.className='upgrade-card';card.innerHTML=`<div class="icon">${u.icon}</div><div class="tag">${u.tag}</div><h3>${u.name}</h3><strong>${u.gain.replace('{n}',levels[u.id]+1)}</strong><button class="info-btn" type="button" aria-label="Afficher la description">i</button><div class="upgrade-desc" role="tooltip">${u.desc}</div>`;const info=card.querySelector('.info-btn');info.onclick=e=>{e.stopPropagation();card.classList.toggle('show-desc')};card.onclick=()=>choose(u);cards.appendChild(card)}panel.classList.remove('hidden')}
function choose(u){levels[u.id]++;if(u.id==='damage')upgrades.damage*=1.28;if(u.id==='fireRate')upgrades.fireRate=Math.max(.08,upgrades.fireRate*.82);if(u.id==='multishot')upgrades.multishot=Math.min(5,upgrades.multishot+1);if(u.id==='speed')upgrades.speed=Math.min(2,upgrades.speed+.18);if(u.id==='pierce')upgrades.pierce++;if(u.id==='heal')health=Math.min(100,health+40);document.getElementById('levelup').classList.add('hidden');paused=false}
function addXp(amount){xp+=amount;if(xp>=xpNeed){xp-=xpNeed;xpNeed=Math.floor(xpNeed*1.28);showLevelUp()}}
function endGame(){running=false;document.getElementById('finalScore').textContent=Math.floor(score).toLocaleString();document.getElementById('finalWave').textContent=wave;setTimeout(()=>document.getElementById('over').classList.remove('hidden'),400)}
function update(dt){if(paused)return;dt=Math.min(dt,.033);moveFromJoystick();wave=1+Math.floor(score/2200);spawnTimer-=dt;if(spawnTimer<=0){
  const count=wave>=5&&Math.random()<.25?3:wave>=3&&Math.random()<.35?2:1;
  for(let i=0;i<count;i++)spawnEnemy();
  spawnTimer=Math.max(.12,.58-wave*.018-Math.random()*.18);
}
 shotTimer-=dt;if(shotTimer<=0){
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
  shotTimer=upgrades.fireRate
 }
 player.tx=Math.max(35,Math.min(W-35,player.tx));player.ty=Math.max(H*.28,Math.min(groundY,player.ty));player.x+=(player.tx-player.x)*Math.min(1,dt*7*upgrades.speed);player.y+=(player.ty-player.y)*Math.min(1,dt*7*upgrades.speed);
 for(const e of enemies){const a=Math.atan2(player.y-e.y,player.x-e.x);e.x+=Math.cos(a)*e.speed*dt;e.y+=Math.sin(a)*e.speed*dt;e.hit=Math.max(0,e.hit-dt);if(Math.hypot(e.x-player.x,e.y-player.y)<e.r+player.r){health-=e.type==='heavy'?28:17;screenShake=10;burst(player.x,player.y,18,'#ff4c67');e.hp=0}} 
 for(const b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;for(const e of enemies){if(e.hp>0&&Math.hypot(b.x-e.x,b.y-e.y)<b.r+e.r){e.hp-=22*upgrades.damage;b.life-=b.pierce>=0?.01:1;e.hit=.12;e.pierceHits=(e.pierceHits||0)+1;if(e.pierceHits>b.pierce)b.life=0;burst(b.x,b.y,5,'#61d7d4');if(e.hp<=0){score+=e.type==='heavy'?180:e.type==='fast'?120:100;addXp(e.type==='heavy'?35:e.type==='fast'?28:24);burst(e.x,e.y,14,'#ff4c67')}}}}
 bullets=bullets.filter(b=>b.life>0&&b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);enemies=enemies.filter(e=>e.hp>0&&e.x>-80&&e.x<W+80&&e.y>-80&&e.y<H+80);particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.a-=dt*1.8});particles=particles.filter(p=>p.a>0);screenShake=Math.max(0,screenShake-dt*30);
 document.getElementById('healthText').textContent=Math.max(0,Math.ceil(health));document.getElementById('healthBar').style.width=Math.max(0,health)+'%';document.getElementById('xpBar').style.width=Math.min(100,xp/xpNeed*100)+'%';document.getElementById('score').textContent=String(Math.floor(score)).padStart(6,'0');document.getElementById('wave').textContent=String(wave).padStart(2,'0');if(health<=0)endGame()}
function line(x1,y1,x2,y2,c){ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function draw(){ctx.save();if(screenShake)ctx.translate((Math.random-.5)*screenShake,(Math.random-.5)*screenShake);const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#101926');g.addColorStop(.7,'#111722');g.addColorStop(1,'#080c13');ctx.fillStyle=g;ctx.fillRect(-20,-20,W+40,H+40);for(let x=0;x<W;x+=64)line(x,0,x,H,'rgba(97,215,212,.06)');for(let y=0;y<H;y+=64)line(0,y,W,y,'rgba(97,215,212,.06)');ctx.fillStyle='#090d14';ctx.fillRect(0,groundY+20,W,H-groundY);ctx.strokeStyle='rgba(97,215,212,.22)';ctx.beginPath();ctx.moveTo(0,groundY+20);ctx.lineTo(W,groundY+20);ctx.stroke();ctx.fillStyle='rgba(97,215,212,.12)';ctx.fillRect(W*.5-44,groundY-18,88,52);ctx.strokeStyle='#61d7d4';ctx.strokeRect(W*.5-44,groundY-18,88,52);
 for(const b of bullets){ctx.shadowBlur=12;ctx.shadowColor='#61d7d4';ctx.fillStyle='#bafffa';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}
 for(const e of enemies){
  e.spawn=Math.max(0,(e.spawn||0)-.016);
  const s=e.size||e.r*1.5;
  ctx.save();ctx.translate(e.x,e.y);
  ctx.shadowBlur=e.hit?18:10;ctx.shadowColor=e.hit?'#fff':'#ff4c67';
  ctx.fillStyle=e.hit?'#fff':(e.type==='heavy'?'#c92f47':'#ff4c67');
  ctx.fillRect(-s/2,-s/2,s,s);
  ctx.strokeStyle='#ff8b9b';ctx.lineWidth=2;ctx.strokeRect(-s/2,-s/2,s,s);
  ctx.restore();
  ctx.fillStyle='#35151d';ctx.fillRect(e.x-s/2,e.y-s/2-10,s,3);
  ctx.fillStyle='#ff4c67';ctx.fillRect(e.x-s/2,e.y-s/2-10,s*(e.hp/e.maxHp),3);
 }for(const p of particles){ctx.globalAlpha=p.a;ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,p.s,p.s)}ctx.globalAlpha=1;ctx.save();ctx.translate(player.x,player.y);ctx.rotate(Math.atan2(player.ty-player.y,player.tx-player.x));ctx.shadowBlur=15;ctx.shadowColor='#61d7d4';ctx.fillStyle='#b8f5f1';ctx.beginPath();ctx.moveTo(22,0);ctx.lineTo(-12,-14);ctx.lineTo(-18,-7);ctx.lineTo(-12,0);ctx.lineTo(-18,7);ctx.lineTo(-12,14);ctx.closePath();ctx.fill();ctx.restore();ctx.restore()}
function loop(t){if(running)update((t-last)/1000||0);last=t;draw();requestAnimationFrame(loop)}resize();requestAnimationFrame(loop);
