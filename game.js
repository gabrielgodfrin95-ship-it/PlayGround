const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W=0,H=0,DPR=1;
const $=id=>document.getElementById(id);

const ui={menu:$('menu'),hud:$('hud'),controls:$('controls'),pause:$('pauseMenu'),result:$('result'),pauseBtn:$('pauseBtn'),hint:$('hint')};
let state='menu', last=0, time=0, shake=0, slow=0;
let save=JSON.parse(localStorage.getItem('shadowRoninSave')||'{}');
save.level=(save.level||1);save.xp=(save.xp||0);save.kills=(save.kills||0);

function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);resize();

const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLower==='p')togglePause();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function lerp(a,b,t){return a+(b-a)*t}

class Fighter{
 constructor(enemy=false){this.enemy=enemy;this.x=enemy?W*.68:W*.32;this.y=H*.66;this.vx=0;this.dir=enemy?-1:1;this.life=100;this.posture=100;this.action='idle';this.actionTime=0;this.attackFrame=0;this.combo=0;this.comboWindow=0;this.block=false;this.parry=false;this.parryReady=0;this.vulnerable=0;this.invincible=0;this.dead=false;this.hit=false;this.dodge=0;this.flash=0;this.special=0;}
 update(dt){
  this.actionTime-=dt;this.comboWindow-=dt;this.parryReady-=dt;this.vulnerable-=dt;this.invincible-=dt;this.flash-=dt;this.dodge-=dt;this.special-=dt;
  if(this.posture<100&&!this.block)this.posture=Math.min(100,this.posture+12*dt);
  if(this.posture<=0){this.posture=0;this.vulnerable=2.2;this.action='stagger';this.actionTime=.8;}
  if(this.actionTime<=0){if(this.action==='stagger'){}else if(this.action!=='idle')this.action='idle';}
 }
 setAction(a,d=.25){this.action=a;this.actionTime=d;}
}

let player=new Fighter(false), enemy=new Fighter(true), particles=[], texts=[];

function resetFight(){
 player=new Fighter(false);enemy=new Fighter(true);
 const scale=1+(save.level-1)*.12;
 enemy.life=100*scale;enemy.maxLife=enemy.life;enemy.posture=100;enemy.maxPosture=100;
 player.maxLife=100;player.maxPosture=100;player.life=100;player.posture=100;
 player.x=Math.min(W*.32,260);enemy.x=Math.max(W*.68,W-260);player.y=enemy.y=H*.66;
 particles=[];texts=[];time=0;state='fight';ui.menu.classList.remove('active');ui.hud.classList.remove('hidden');ui.controls.classList.remove('hidden');ui.pauseBtn.classList.remove('hidden');ui.result.classList.add('hidden');
 updateHud();
}

function updateHud(){
 $('playerLife').style.width=clamp(player.life/player.maxLife*100,0,100)+'%'; $('playerPosture').style.width=clamp(player.posture/player.maxPosture*100,0,100)+'%';
 $('enemyLife').style.width=clamp(enemy.life/enemy.maxLife*100,0,100)+'%'; $('enemyPosture').style.width=clamp(enemy.posture/enemy.maxPosture*100,0,100)+'%';
}

function spawnParticles(x,y,color,count=12){for(let i=0;i<count;i++){particles.push({x,y,vx:(Math.random-.5)*420,vy:(Math.random-.5)*300,life:.25+Math.random*.45,color,size:2+Math.random*5})}}
function spawnText(x,y,s,color='#f0d59c'){texts.push({x,y,s,color,life:.7,vy:-30})}

function attack(special=false){
 if(state!=='fight'||player.dead||player.action==='stagger'||player.dodge>0)return;
 if(special){if(player.special>0)return;if(player.posture<15)return;player.special=1.2;player.setAction('special',.38);player.attackFrame=.15;spawnText(player.x,player.y-150,'MOON CUT','#d9c18b');return;}
 if(player.action==='attack'&&player.comboWindow>0&&player.combo<3){player.combo++;}else if(player.action==='idle'||player.action==='block'||player.action==='dodge'){player.combo=1}else{return}
 const delay=[.28,.32,.38][player.combo-1];player.setAction('attack',delay);player.attackFrame=.07+player.combo*.035;player.comboWindow=.24;
}

function heavyAttack(){if(player.action==='idle'||player.action==='block'){player.combo=0;player.setAction('heavy',.62);player.attackFrame=.22}}

function block(v){
 if(state!=='fight'||player.dead||player.dodge>0)return;
 if(v){if(player.action==='idle'||player.action==='block'){player.block=true;player.setAction('block',10);player.parryReady=.14}}
 else {if(player.block){player.block=false;if(player.action==='block')player.setAction('idle',.1)}}
}

function dodge(){
 if(state!=='fight'||player.dead||player.dodge>0||player.action==='stagger')return;
 player.dodge=.46;player.invincible=.25;player.setAction('dodge',.32);const dir=(enemy.x>player.x?1:-1);player.vx=-dir*410;
}

let enemyAI={timer:1.1,telegraph:0,attackType:'quick',cooldown:0,feint:0};
function enemyAct(dt){
 enemy.update(dt);enemyAI.cooldown-=dt;
 if(enemy.dead||enemy.action==='stagger')return;
 if(enemy.action==='idle'){
  enemyAI.timer-=dt;if(enemyAI.timer<=0){
   const d=Math.abs(enemy.x-player.x);
   if(d>150)enemy.x-=enemy.dir*80*dt;
   else{
    enemyAI.attackType=Math.random()<.28?'heavy':(Math.random()<.65?'quick':'kick');
    enemyAI.telegraph=.55+(enemyAI.attackType==='heavy'?.25:0);enemyAI.timer=99;enemy.setAction('telegraph',enemyAI.telegraph);enemyAI.feint=Math.random()<.18?.18:0;
   }
  }
 }else if(enemy.action==='telegraph'){
  if(enemyAI.feint>0){enemyAI.feint-=dt;if(enemyAI.feint<=0&&Math.random()<.5){enemyAI.timer=.5;enemyAI.attackType='feint';enemy.setAction('idle',.15);}}
 }
 if(enemy.action==='telegraph'&&enemy.actionTime<=0){
  enemy.setAction('enemyAttack',enemyAI.attackType==='heavy'?.42:.27);enemy.attackFrame=.12;
 }
}

function resolveAttack(attacker,defender){
 if(attacker.attackFrame>0)return;
 if(attacker.action==='attack'||attacker.action==='heavy'||attacker.action==='special'||attacker.action==='enemyAttack'||attacker.action==='kick'){
  attacker.attackFrame=.12;
 }
}

function hitCheck(attacker,defender,isPlayer){
 const dist=Math.abs(attacker.x-defender.x);const range=isPlayer?(attacker.action==='special'?190:attacker.action==='heavy'?130:100):(attacker.action==='heavy'?150:105);
 if(dist>range)return;
 if(attacker.action==='telegraph'||attacker.action==='stagger'||attacker.action==='idle'||attacker.action==='block'||attacker.action==='dodge'||attacker.hit)return;
 if(attacker.attackFrame<=0)return;
 attacker.hit=true;
 if(defender.invincible>0){spawnText(defender.x,defender.y-150,'ESQUIVE','#8dd0cf');return}
 if(!isPlayer&&defender.block){
  const perfect=defender.parryReady>0&&defender.parry;
  if(perfect){defender.posture=Math.min(100,defender.posture+8);enemy.posture=Math.max(0,enemy.posture-32);defender.action='parry';defender.actionTime=.28;enemy.setAction('stagger',.75);enemy.vulnerable=1.1;slow=.12;shake=12;spawnParticles(enemy.x,enemy.y-80,'#d9c18b',22);spawnText(enemy.x,enemy.y-145,'PARRY','#f1d38e');enemyAI.timer=.9;updateHud();return}
  const dmg=attacker.action==='heavy'?3:1.5;
  defender.life-=dmg*0.2;defender.posture=Math.max(0,defender.posture-(attacker.action==='heavy'?26:14));enemy.posture=Math.max(0,enemy.posture-8);
  spawnParticles(defender.x,defender.y-65,'#aeb7b2',10);spawnText(defender.x,defender.y-130,'BLOC','#b7c2c4');
  if(defender.posture<=0){defender.action='stagger';defender.actionTime=1.5}
 }else{
  let dmg=attacker.action==='special'?30:attacker.action==='heavy'?24:(attacker.action==='enemyAttack'?12:attacker.action==='kick'?16:10+(attacker.combo||0)*3);
  if(isPlayer&&enemy.vulnerable>0)dmg*=1.5;
  defender.life=Math.max(0,defender.life-dmg);defender.posture=Math.max(0,defender.posture-(isPlayer?15:18));
  defender.flash=.12;defender.setAction('hurt',.22);defender.vx=(isPlayer?1:-1)*110;shake=isPlayer?8:5;
  spawnParticles(defender.x,defender.y-85,isPlayer?'#b83d32':'#d1b89b',18);spawnText(defender.x,defender.y-135,dmg>25?'COUP CRITIQUE':'TOUCHÉ',dmg>25?'#efcf82':'#e4d8c1');
 }
 updateHud();
}

function attackUpdate(f,dt,isPlayer){
 if(f.action==='attack'||f.action==='heavy'||f.action==='special'||f.action==='enemyAttack'||f.action==='kick'){
  f.attackFrame-=dt;if(f.attackFrame<=0){f.hit=true?false:false;}
 }
}

function resetHit(f){if(f.action==='attack'||f.action==='enemyAttack'||f.action==='heavy'||f.action==='special'||f.action==='kick'){if(f.actionTime<.08)f.hit=false}}

function update(dt){
 if(state!=='fight')return;
 dt=Math.min(dt,.035);if(slow>0){slow-=dt;dt*=.25}
 time+=dt;
 player.update(dt);player.parry=player.block&&player.parryReady>0;
 enemyAI.cooldown-=dt;

 if(keys['a']||keys['arrowleft'])player.vx-=850*dt;if(keys['d']||keys['arrowright'])player.vx+=850*dt;
 player.vx*=.82;player.x=clamp(player.x+player.vx*dt,60,W-60);
 enemyAI.timer=Math.max(enemyAI.timer,0);
 enemyAct(dt);

 if(player.action!=='dodge'&&player.action!=='stagger'){
  if(keys['j']&&!player._j){attack();player._j=true}if(!keys['j'])player._j=false;
  if(keys['k']&&!player._k){heavyAttack();player._k=true}if(!keys['k'])player._k=false;
 }
 if(keys[' ' ]){block(true)}else if(!blockHold)block(false);

 if(player.action==='attack'||player.action==='heavy'||player.action==='special')player.attackFrame-=dt;
 if(enemy.action==='enemyAttack'||enemy.action==='kick')enemy.attackFrame-=dt;

 if(player.attackFrame<=.02&&player.action!=='idle'&&player.action!=='stagger'){hitCheck(player,enemy,true)}
 if(enemy.attackFrame<=.02&&enemy.action==='enemyAttack')hitCheck(enemy,player,false);
 if(enemy.action==='kick'&&enemy.attackFrame<=.02)hitCheck(enemy,player,false);

 if(player.action==='telegraph'||player.action==='parry'||enemy.action==='hurt'||player.action==='hurt'){}
 if(player.action==='attack'||player.action==='heavy'||player.action==='special'){if(player.actionTime<=0&&player.comboWindow<=0)player.combo=0}

 const gap=enemy.x-player.x;if(gap<170&&gap>-170){player.dir=enemy.x>player.x?1:-1;enemy.dir=-player.dir}

 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=380*dt;p.life-=dt}
 particles=particles.filter(p=>p.life>0);
 for(const t of texts){t.y+=t.vy*dt;t.life-=dt;t.vy+=18*dt}texts=texts.filter(t=>t.life>0);
 shake*=.82;if(shake<.2)shake=0;

 if(enemy.life<=0&&!enemy.dead){enemy.dead=true;enemy.action='dead';enemy.actionTime=5;setTimeout(()=>finish(true),900)}
 if(player.life<=0&&!player.dead){player.dead=true;player.action='dead';setTimeout(()=>finish(false),900)}
 updateHud();
}

function finish(win){
 state='result';ui.controls.classList.add('hidden');ui.pauseBtn.classList.add('hidden');
 ui.result.classList.remove('hidden');$('resultKicker').textContent=win?'VICTOIRE':'DÉFAITE';$('resultTitle').textContent=win?'ENNEMI TERRASSÉ':"L'HONNEUR ATTEND";
 if(win){save.kills++;save.xp+=120;save.level=Math.min(5,save.level+1);$('reward').textContent='+ 120 XP · + 1 MONNAIE';localStorage.setItem('shadowRoninSave',JSON.stringify(save));}
 else $('reward').textContent='EXPÉRIENCE GAGNÉE : '+save.xp+' XP';
}

function togglePause(){if(state==='fight'){state='pause';ui.pause.classList.remove('hidden')}else if(state==='pause'){state='fight';ui.pause.classList.add('hidden')}}

function drawBackground(){
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#64706d');sky.addColorStop(.48,'#33403e');sky.addColorStop(.49,'#202827');sky.addColorStop(1,'#080a0a');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 ctx.globalAlpha=.22;ctx.fillStyle='#d9d6c2';ctx.beginPath();ctx.arc(W*.72,H*.16,Math.min(W,H)*.09,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 ctx.fillStyle='#202526';ctx.beginPath();ctx.moveTo(0,H*.48);ctx.lineTo(W*.18,H*.34);ctx.lineTo(W*.32,H*.48);ctx.lineTo(W*.5,H*.31);ctx.lineTo(W*.68,H*.48);ctx.lineTo(W*.84,H*.35);ctx.lineTo(W,H*.48);ctx.lineTo(W,H*.62);ctx.lineTo(0,H*.62);ctx.fill();
 ctx.fillStyle='#111515';ctx.fillRect(0,H*.69,W,H*.31);
 ctx.fillStyle='#353936';ctx.fillRect(0,H*.68,W,8);
 ctx.globalAlpha=.1;ctx.fillStyle='#d8d1bc';for(let i=0;i<35;i++){let x=(i*137+time*5)%W;ctx.fillRect(x,H*.72+(i%5)*18,2,10)}ctx.globalAlpha=1;
 drawTorii(W*.82,H*.62,.7);drawTorii(W*.12,H*.64,.45);
}
function drawTorii(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#171718';ctx.fillRect(-78,-80,12,110);ctx.fillRect(66,-80,12,110);ctx.fillRect(-105,-90,210,16);ctx.fillRect(-92,-104,184,10);ctx.restore()}

function drawFighter(f,playerSide){
 ctx.save();ctx.translate(f.x,f.y);if(shake)ctx.translate((Math.random-.5)*shake,(Math.random-.5)*shake);ctx.scale(f.dir,1);
 const bob=f.action==='idle'?Math.sin(time*2)*2:0;ctx.translate(0,bob);
 if(f.dead){ctx.rotate(playerSide?-1.25:1.25);ctx.translate(20,20)}
 ctx.globalAlpha=f.flash>0?lerp(.35,1,Math.random):1;
 ctx.fillStyle=playerSide?'#111719':'#241715';ctx.beginPath();ctx.moveTo(-28,-92);ctx.quadraticCurveTo(-35,-58,-48,-8);ctx.lineTo(42,-8);ctx.quadraticCurveTo(28,-58,24,-92);ctx.fill();
 ctx.fillStyle=playerSide?'#d1c8b2':'#b7ad9a';ctx.beginPath();ctx.moveTo(-25,-104);ctx.quadraticCurveTo(0,-118,24,-104);ctx.lineTo(20,-86);ctx.quadraticCurveTo(0,-78,-20,-86);ctx.fill();
 ctx.fillStyle='#090b0b';ctx.beginPath();ctx.arc(0,-128,30,0,Math.PI*2);ctx.fill();ctx.fillRect(-34,-115,68,12);
 ctx.fillStyle='#b0a78f';ctx.beginPath();ctx.arc(5,-125,18,Math.PI*.1,Math.PI*.9);ctx.fill();
 ctx.fillStyle='#080909';ctx.fillRect(-8,-128,4,3);ctx.fillRect(12,-128,4,3);
 ctx.strokeStyle=playerSide?'#9b9380':'#7d5c4b';ctx.lineWidth=18;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-18,-70);ctx.lineTo(-50,-42);ctx.stroke();ctx.beginPath();ctx.moveTo(18,-70);ctx.lineTo(48,-42);ctx.stroke();

 let swordAngle=-.9;if(f.action==='attack')swordAngle=-1.5+Math.sin(clamp(f.actionTime/.28,0,1)*Math.PI)*1.7;if(f.action==='heavy')swordAngle=-1.8+f.actionTime*-1;if(f.action==='special')swordAngle=-.2+Math.sin(time*20)*.8;if(f.action==='block'||f.block)swordAngle=-.15;if(f.action==='dodge')swordAngle=-1.2;if(f.action==='enemyAttack'||f.action==='kick')swordAngle=-1.5+Math.sin(clamp(f.actionTime/.3,0,1)*Math.PI)*1.4;if(f.action==='hurt')swordAngle=-2;
 ctx.save();ctx.translate(42,-54);ctx.rotate(swordAngle);ctx.strokeStyle='#c8c7bb';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(150,0);ctx.stroke();ctx.strokeStyle='#5b4036';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(4,0);ctx.stroke();ctx.restore();
 ctx.restore();
}

function draw(){
 ctx.save();if(shake)ctx.translate((Math.random-.5)*shake,(Math.random-.5)*shake);
 drawBackground();
 for(const p of particles){ctx.globalAlpha=clamp(p.life*3,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size)}ctx.globalAlpha=1;
 if(!player.dead)drawFighter(player,true);else drawFighter(player,true);drawFighter(enemy,false);
 for(const t of texts){ctx.globalAlpha=clamp(t.life*2,0,1);ctx.fillStyle=t.color;ctx.font='900 12px Cinzel';ctx.textAlign='center';ctx.fillText(t.s,t.x,t.y)}ctx.globalAlpha=1;
 ctx.restore();
}

let blockHold=false;
$('attackBtn').addEventListener('pointerdown',e=>{e.prevent();attack(false)});
$('specialBtn').addEventListener('pointerdown',e=>{e.prevent();attack(true)});
$('dodgeBtn').addEventListener('pointerdown',e=>{e.prevent();dodge()});
$('blockBtn').addEventListener('pointerdown',e=>{e.prevent();blockHold=true;$('blockBtn').classList.add('pressed');block(true)}); ['pointerup','pointercancel','pointerleave'].forEach(ev=>$('blockBtn').addEventListener(ev,e=>{blockHold=false;$('blockBtn').classList.remove('pressed');block(false)}));

const joystick=$('joystick'),stick=$('stick');let joyId=null;
joystick.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy(e)});joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joy(e)});['pointerup','pointercancel'].forEach(ev=>joystick.addEventListener(ev,()=>{joyId=null;stick.style.transform='';player.vx=0}));
function joy(e){const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const m=Math.hypot(dx,dy),lim=44;if(m>lim){dx=dx/m*lim;dy=dy/m*lim}stick.style.transform=`translate(${dx}px,${dy}px)`;player.vx=dx*8}

$('playBtn').onclick=()=>resetFight();$('continueBtn').onclick=()=>resetFight();$('againBtn').onclick=()=>resetFight();$('menuBtn').onclick=()=>showMenu();$('quitBtn').onclick=()=>showMenu();
$('pauseBtn').onclick=togglePause;$('resumeBtn').onclick=togglePause;$('restartBtn').onclick=()=>resetFight();
function showMenu(){state='menu';ui.menu.classList.add('active');ui.hud.classList.add('hidden');ui.controls.classList.add('hidden');ui.pauseBtn.classList.add('hidden');ui.pause.classList.add('hidden');ui.result.classList.add('hidden')}

function loop(t){const dt=(t-last)/1000||0;last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
