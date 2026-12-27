const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameOver = document.getElementById('gameOver');
const distanceEl = document.getElementById('distance');
const coinsEl = document.getElementById('coins');

let W = 0, H = 0, ground = 0, scale = 1;
let running = false, last = 0, distance = 0, coins = 0, speed = 420;
let obstacles = [], crystals = [], particles = [];
let keys = {}, spawnTimer = 0, crystalTimer = 0;

const player = { x:0, y:0, w:44, h:72, vy:0, grounded:true, slide:false, inv:0 };

function resize(){
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  W=r.width; H=r.height;
  canvas.width=W*dpr; canvas.height=H*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  scale=Math.max(.75, Math.min(1.25, H/720));
  ground=H*.78;
  player.x=Math.max(55,W*.13);
  if(!running) player.y=ground-player.h;
}
window.addEventListener('resize',resize);
resize();

function start(){
  running=true; distance=0; coins=0; speed=420; obstacles=[]; crystals=[]; particles=[];
  spawnTimer=.8; crystalTimer=.6; player.y=ground-player.h; player.vy=0; player.grounded=true; player.slide=false;
  startScreen.classList.add('hidden'); gameOver.classList.add('hidden');
  last=performance.now();
}
document.getElementById('startButton').onclick=start;
document.getElementById('restartButton').onclick=start;

function jump(){
  if(!running) return;
  if(player.grounded){ player.vy=-760*scale; player.grounded=false; player.slide=false; burst(player.x+20,ground,12,'#42e8ff'); }
}
function slide(on){
  if(!running || !player.grounded) return;
  player.slide=on;
}
window.addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();jump();}
  if(['ArrowDown','KeyS'].includes(e.code)){e.preventDefault();slide(true);}
  if(e.code==='Enter' && !running) start();
});
window.addEventListener('keyup',e=>{ keys[e.code]=false; if(['ArrowDown','KeyS'].includes(e.code)) slide(false); });
document.getElementById('jumpBtn').addEventListener('pointerdown',e=>{e.prevent();jump();});
const sb=document.getElementById('slideBtn');
sb.addEventListener('pointerdown',e=>{e.prevent();slide(true);});
sb.addEventListener('pointerup',()=>slide(false));
sb.addEventListener('pointerleave',()=>slide(false));

function burst(x,y,n,color){
  for(let i=0;i<n;i++) particles.push({x,y,vx:(Math.random-.5)*220,vy:(Math.random-.5)*180,life:.4+Math.random*.4,color,size:2+Math.random*4});
}
function spawnObstacle(){
  const types=['barrier','drone','low'];
  const type=types[Math.floor(Math.random()*types.length)];
  if(type==='drone') obstacles.push({type,x:W+80,y:ground-145*scale,w:58*scale,h:42*scale,hit:false});
  else if(type==='low') obstacles.push({type,x:W+80,y:ground-58*scale,w:90*scale,h:58*scale,hit:false});
  else obstacles.push({type,x:W+80,y:ground-92*scale,w:44*scale,h:92*scale,hit:false});
}
function spawnCrystals(){
  const y=ground-(105+Math.random()*210)*scale;
  const n=3+Math.floor(Math.random()*3);
  for(let i=0;i<n;i++) crystals.push({x:W+80+i*38*scale,y:y-Math.sin(i/n*Math.PI)*55*scale,w:18*scale,h:26*scale,got:false});
}

function rects(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function endGame(){
  running=false; burst(player.x+25,player.y+35,24,'#ff2f9b');
  document.getElementById('finalDistance').textContent=Math.floor(distance)+' m';
  setTimeout(()=>gameOver.classList.remove('hidden'),320);
}

function update(dt){
  dt=Math.min(dt,.032);
  speed+=dt*4.2;
  distance+=dt*speed*.025;
  spawnTimer-=dt; crystalTimer-=dt;
  if(spawnTimer<=0){spawnObstacle();spawnTimer=1.05+Math.random*.85-Math.min(.35,distance/500);}
  if(crystalTimer<=0){spawnCrystals();crystalTimer=1.8+Math.random*2;}

  player.h=(player.slide&&player.grounded)?42*scale:72*scale;
  if(player.slide&&player.grounded) player.y=ground-player.h;
  player.vy+=2050*scale*dt;
  player.y+=player.vy*dt;
  if(player.y+player.h>=ground){player.y=ground-player.h;player.vy=0;player.grounded=true;} else player.grounded=false;

  obstacles.forEach(o=>o.x-=speed*dt);
  crystals.forEach(c=>{c.x-=speed*dt; c.y+=Math.sin(performance.now()/220+c.x*.01)*.25;});
  particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt;});
  obstacles=obstacles.filter(o=>o.x>-150);
  crystals=crystals.filter(c=>c.x>-100&&!c.got);
  particles=particles.filter(p=>p.life>0);

  const px={x:player.x+8,y:player.y+(player.slide?8:5),w:player.w-16,h:player.h-(player.slide?12:10)};
  for(const o of obstacles){
    if(!o.hit&&rects(px,{x:o.x+5,y:o.y+4,w:o.w-10,h:o.h-8})) endGame();
  }
  for(const c of crystals){
    if(!c.got&&rects(px,c)){c.got=true;coins++;burst(c.x,c.y,10,'#ffd54a');}
  }
  distanceEl.textContent=String(Math.floor(distance)).padStart(4,'0')+' m';
  coinsEl.textContent=coins;
}

function drawBackground(){
  const grad=ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,'#11112a');grad.addColorStop(.68,'#19112d');grad.addColorStop(1,'#080817');
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);

  ctx.fillStyle='rgba(255,74,170,.055)';
  for(let i=0;i<7;i++){ctx.beginPath();ctx.arc(W*.78-i*W*.16,H*.28,150*scale+i*18,0,Math.PI*2);ctx.fill();}
  ctx.strokeStyle='rgba(82,91,150,.18)';ctx.lineWidth=1;
  const horizon=ground-120*scale;
  for(let i=-1;i<12;i++){ctx.beginPath();ctx.moveTo(W*.5+i*180,H*.42);ctx.lineTo(W*.5+(i-6)*300,ground);ctx.stroke();}
  ctx.fillStyle='rgba(7,7,24,.86)';
  for(let i=0;i<18;i++){const x=((i*137-distance*2.5)% (W+180))-90;const bh=35+(i*53%120)*scale;ctx.fillRect(x,horizon-bh,55+(i%3)*18,bh);}
  ctx.fillStyle='#090919';ctx.fillRect(0,ground,W,H-ground);
  ctx.fillStyle='#ff2f9b';ctx.fillRect(0,ground,W,3);
  ctx.fillStyle='rgba(66,232,255,.35)';ctx.fillRect(0,ground+3,W,1);
  ctx.strokeStyle='rgba(66,232,255,.13)';
  for(let x=-(distance*speed*.02)%70;x<W;x+=70){ctx.beginPath();ctx.moveTo(x,ground+10);ctx.lineTo(x+35,H);ctx.stroke();}
}

function drawPlayer(){
  const x=player.x,y=player.y;
  ctx.save();ctx.translate(x,y);
  ctx.shadowBlur=18;ctx.shadowColor='#42e8ff';
  ctx.fillStyle='#42e8ff';ctx.fillRect(10,0,24,player.h*.58);
  ctx.shadowBlur=0;
  ctx.fillStyle='#f1f5ff';ctx.fillRect(13,8,18,16);
  ctx.fillStyle='#14152d';ctx.fillRect(18,12,13,5);
  ctx.fillStyle='#242746';ctx.beginPath();ctx.moveTo(8,player.h*.48);ctx.lineTo(34,player.h*.48);ctx.lineTo(29,player.h*.72);ctx.lineTo(12,player.h*.72);ctx.closePath();ctx.fill();
  ctx.fillStyle='#ff2f9b';ctx.fillRect(8,player.h*.43,26,5);
  ctx.fillStyle='#bfc8ef';ctx.fillRect(12,player.h*.69,8,player.h*.31);
  ctx.fillRect(27,player.h*.69,8,player.h*.31);
  ctx.fillStyle='#42e8ff';ctx.fillRect(0,player.h*.52,12,5);
  ctx.restore();
}

function drawObstacle(o){
  ctx.save();ctx.translate(o.x,o.y);
  ctx.shadowBlur=14;ctx.shadowColor=o.type==='drone'?'#ff2f9b':'#42e8ff';
  ctx.fillStyle='#ff2f9b';
  if(o.type==='drone'){
    ctx.fillRect(4,12,o.w-8,22);ctx.fillStyle='#ffd1e9';ctx.fillRect(18,17,o.w-36,8);
    ctx.fillStyle='#42e8ff';ctx.fillRect(-10,7,12,4);ctx.fillRect(o.w-2,7,12,4);
  }else{
    ctx.fillRect(0,0,o.w,o.h);ctx.fillStyle='#12142d';ctx.fillRect(7,7,o.w-14,o.h-14);
    ctx.fillStyle='#42e8ff';ctx.fillRect(0,0,o.w,5);ctx.fillRect(o.w-5,0,5,o.h);
  }
  ctx.restore();
}
function drawCrystal(c){
  ctx.save();ctx.translate(c.x+c.w/2,c.y+c.h/2);ctx.rotate(performance.now()/900+c.x*.02);
  ctx.shadowBlur=18;ctx.shadowColor='#ffd54a';ctx.fillStyle='#ffd54a';
  ctx.beginPath();ctx.moveTo(0,-c.h/2);ctx.lineTo(c.w/2,0);ctx.lineTo(0,c.h/2);ctx.lineTo(-c.w/2,0);ctx.closePath();ctx.fill();
  ctx.restore();
}

function draw(){
  drawBackground();
  obstacles.forEach(drawObstacle); crystals.forEach(drawCrystal);
  particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life*2);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);});ctx.globalAlpha=1;
  drawPlayer();
}
function loop(t){
  if(running) update((t-last)/1000||0);
  last=t;draw();requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
