(() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const ui = {
    title: $('title-screen'), pause: $('pause-screen'), over: $('over-screen'),
    score: $('score'), best: $('best'), titleBest: $('title-best'), coins: $('coins'),
    finalScore: $('final-score'), finalCoins: $('final-coins'), status: $('status-label'),
    speed: $('speed-label'), pauseButton: $('pause-button'), sound: $('sound-toggle')
  };
  const store = (key, fallback = 0) => { try { return Number(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
  let best = store('ligne-claire-best');
  let soundOn = true, audio, width = 0, height = 0, dpr = 1;
  let state = 'title', last = 0, elapsed = 0, distance = 0, coins = 0;
  let lane = 1, laneVisual = 1, jump = 0, jumpVelocity = 0, speed = 0.34;
  let spawnIn = 1.1, sceneryOffset = 0, objects = [], particles = [];
  let swipeStart = null;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width; height = rect.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize); resize();

  function sound(freq = 620, duration = .09, shape = 'sine') {
    if (!soundOn) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = shape; osc.frequency.setValueAtTime(freq, audio.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, freq * .65), audio.currentTime + duration);
      gain.gain.setValueAtTime(.055, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
      osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + duration);
    } catch { /* Audio is an optional browser enhancement. */ }
  }

  function updateBestUI() {
    ui.best.textContent = String(best).padStart(6, '0');
    ui.titleBest.textContent = `${best.toLocaleString('fr-FR')} M`;
  }
  updateBestUI();

  function begin() {
    objects = []; particles = []; elapsed = 0; distance = 0; coins = 0;
    lane = 1; laneVisual = 1; jump = 0; jumpVelocity = 0; speed = .34;
    spawnIn = .8; state = 'playing'; last = performance.now();
    showScreen(null); ui.status.textContent = 'COURSE EN COURS';
    ui.pauseButton.disabled = false; ui.coins.textContent = '00';
    ui.score.textContent = '000000'; sound(540, .12);
  }
  function showScreen(name) {
    for (const [key, element] of [['title', ui.title], ['pause', ui.pause], ['over', ui.over]]) {
      const active = name === key;
      element.classList.toggle('visible', active);
      element.setAttribute('aria-hidden', String(!active));
    }
  }
  function pause() {
    if (state !== 'playing') return;
    state = 'paused'; ui.status.textContent = 'PAUSE'; showScreen('pause');
  }
  function resume() {
    if (state !== 'paused') return;
    state = 'playing'; last = performance.now(); ui.status.textContent = 'COURSE EN COURS'; showScreen(null);
  }
  function endGame() {
    state = 'over'; ui.pauseButton.disabled = true;
    ui.status.textContent = 'COURSE TERMINÉE'; showScreen('over');
    ui.finalScore.textContent = Math.floor(distance).toLocaleString('fr-FR');
    ui.finalCoins.textContent = coins;
    if (distance > best) {
      best = Math.floor(distance);
      try { localStorage.setItem('ligne-claire-best', String(best)); } catch {}
      updateBestUI();
    }
    sound(180, .35, 'triangle');
  }

  function move(direction) {
    if (state !== 'playing') return;
    lane = Math.max(0, Math.min(2, lane + direction));
  }
  function doJump() {
    if (state !== 'playing' || jump > .015) return;
    jumpVelocity = 2.45; sound(420, .09);
  }
  function action(name) {
    if (name === 'left') move(-1);
    if (name === 'right') move(1);
    if (name === 'jump') doJump();
  }
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowleft','arrowright','arrowup',' ','a','d','w'].includes(key)) event.preventDefault();
    if (key === 'escape' || key === 'p') { state === 'paused' ? resume() : pause(); return; }
    if ((key === 'enter' || key === ' ') && (state === 'title' || state === 'over')) { begin(); return; }
    if (state !== 'playing') return;
    if (key === 'arrowleft' || key === 'a') move(-1);
    if (key === 'arrowright' || key === 'd') move(1);
    if (key === 'arrowup' || key === 'w' || key === ' ') doJump();
  });
  $('play-button').addEventListener('click', begin);
  $('retry-button').addEventListener('click', begin);
  $('resume-button').addEventListener('click', resume);
  ui.pauseButton.addEventListener('click', pause);
  ui.sound.addEventListener('click', () => {
    soundOn = !soundOn; ui.sound.classList.toggle('muted', !soundOn);
    ui.sound.title = soundOn ? 'Son activé' : 'Son coupé';
    if (soundOn) sound();
  });
  document.querySelectorAll('.control-btn').forEach(button => {
    button.addEventListener('pointerdown', event => { event.preventDefault(); action(button.dataset.action); });
  });
  canvas.addEventListener('pointerdown', event => { swipeStart = { x: event.clientX, y: event.clientY }; });
  canvas.addEventListener('pointerup', event => {
    if (!swipeStart || state !== 'playing') { swipeStart = null; return; }
    const dx = event.clientX - swipeStart.x, dy = event.clientY - swipeStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 28) {
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1);
      else if (dy < 0) doJump();
    }
    swipeStart = null;
  });
  canvas.addEventListener('pointercancel', () => { swipeStart = null; });

  function roadGeometry() {
    const horizon = height * .32;
    const bottom = height * 1.09;
    const roadWidthTop = Math.min(width * .105, 118);
    const roadWidthBottom = Math.min(width * .78, 830);
    const cx = width * .52;
    return { horizon, bottom, roadWidthTop, roadWidthBottom, cx };
  }
  function roadAt(t, g) {
    const curve = Math.pow(Math.max(0, Math.min(1, t)), 1.42);
    return { y: g.horizon + (g.bottom - g.horizon) * curve,
      width: g.roadWidthTop + (g.roadWidthBottom - g.roadWidthTop) * curve,
      cx: g.cx + Math.sin(elapsed * .14) * width * .012 * curve };
  }
  function poly(points, fill) {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath(); ctx.fill();
  }
  function drawBackground(g) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#182326'); sky.addColorStop(.42, '#263438'); sky.addColorStop(1, '#101619');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(g.cx, g.horizon, 2, g.cx, g.horizon, width * .48);
    glow.addColorStop(0, '#d8ff5810'); glow.addColorStop(1, '#d8ff5800');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height * .8);
    // Quiet skyline silhouettes give the vanishing point a sense of scale.
    for (let i = 0; i < 15; i++) {
      const side = i % 2 ? 1 : -1, index = Math.floor(i / 2);
      const x = g.cx + side * (g.roadWidthTop * .8 + index * width * .047);
      const blockW = width * (.022 + (i % 3) * .009);
      const blockH = height * (.08 + ((i * 13) % 8) * .018);
      const y = g.horizon - blockH;
      ctx.fillStyle = i % 3 === 0 ? '#334246' : '#2c3a3e';
      ctx.fillRect(x - blockW / 2, y, blockW, blockH);
      ctx.fillStyle = '#d8ff5810';
      for (let wy = y + 11; wy < g.horizon - 4; wy += 15) {
        ctx.fillRect(x - blockW * .25, wy, 2, 3); ctx.fillRect(x + blockW * .12, wy, 2, 3);
      }
    }
    // Track shoulder and three calm asphalt planes.
    const top = roadAt(0, g), base = roadAt(1, g);
    poly([[top.cx - top.width * .62, top.y], [top.cx + top.width * .62, top.y], [base.cx + base.width * .62, base.y], [base.cx - base.width * .62, base.y]], '#202c30');
    poly([[top.cx - top.width * .5, top.y], [top.cx + top.width * .5, top.y], [base.cx + base.width * .5, base.y], [base.cx - base.width * .5, base.y]], '#303b3e');
    poly([[top.cx - top.width * .49, top.y], [top.cx, top.y], [base.cx, base.y], [base.cx - base.width * .49, base.y]], '#333f42');
    poly([[top.cx, top.y], [top.cx + top.width * .49, top.y], [base.cx + base.width * .49, base.y], [base.cx, base.y]], '#2d393c');
    // Fine edge rails and lane dashes scroll towards the player.
    ctx.strokeStyle = '#d8ff5830'; ctx.lineWidth = 1;
    for (const side of [-.5, .5]) {
      ctx.beginPath(); ctx.moveTo(top.cx + top.width * side, top.y); ctx.lineTo(base.cx + base.width * side, base.y); ctx.stroke();
    }
    const phase = (sceneryOffset % .145) / .145;
    for (let i = 0; i < 12; i++) {
      const t = (i / 12 + phase / 12) % 1;
      const p = roadAt(t, g), dashH = 2 + t * 24, dashW = 1 + t * 2.2;
      ctx.fillStyle = `rgba(222,232,224,${.17 + t * .24})`;
      for (const side of [-1 / 6, 1 / 6]) {
        ctx.fillRect(p.cx + p.width * side - dashW / 2, p.y - dashH / 2, dashW, dashH);
      }
    }
    // Passing shoulder markers.
    const markerPhase = (sceneryOffset * 1.2) % .19 / .19;
    for (let i = 0; i < 8; i++) {
      const t = (i / 8 + markerPhase / 8) % 1, p = roadAt(t, g);
      const size = 1 + t * 8;
      for (const side of [-1, 1]) {
        ctx.fillStyle = `rgba(216,255,88,${.15 + t * .5})`;
        ctx.fillRect(p.cx + side * (p.width * .54 + size * 2), p.y - size / 2, size, size);
      }
    }
  }
  function laneX(which, t, g) {
    const p = roadAt(t, g);
    return p.cx + (which - 1) * p.width * .29;
  }
  function drawObject(item, g) {
    const t = 1 - item.z;
    if (t < 0 || t > 1.08) return;
    const p = roadAt(Math.min(t, 1), g), x = laneX(item.lane, Math.min(t, 1), g);
    const scale = .12 + t * 1.45, y = p.y;
    if (item.type === 'coin') {
      const r = 5 + scale * 8;
      ctx.save(); ctx.translate(x, y - r * 2.3); ctx.rotate(Math.sin(elapsed * 5 + item.phase) * .18);
      ctx.fillStyle = '#d8ff58'; ctx.shadowColor = '#d8ff58'; ctx.shadowBlur = 10 * scale;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = '#34451a'; ctx.lineWidth = Math.max(1, scale * 1.5);
      ctx.beginPath(); ctx.arc(0, 0, r * .52, 0, Math.PI * 2); ctx.stroke();
      ctx.restore(); return;
    }
    const w = (item.type === 'barrier' ? 39 : 44) * scale, h = (item.type === 'barrier' ? 31 : 42) * scale;
    ctx.fillStyle = '#11191b55'; ctx.beginPath(); ctx.ellipse(x, y, w * .8, Math.max(2, scale * 5), 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = item.type === 'barrier' ? '#d8ff58' : '#ff765e';
    roundRect(ctx, x - w / 2, y - h, w, h, 3 * scale); ctx.fill();
    ctx.fillStyle = '#11191b';
    if (item.type === 'barrier') {
      ctx.fillRect(x - w * .5, y - h * .52, w, Math.max(2, 3 * scale));
      ctx.fillRect(x - w * .5, y - h * .29, w, Math.max(2, 3 * scale));
    } else {
      ctx.fillRect(x - w * .35, y - h * .73, w * .7, Math.max(2, 3 * scale));
      ctx.fillRect(x - w * .35, y - h * .49, w * .7, Math.max(2, 3 * scale));
    }
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.roundRect(x, y, w, h, Math.max(1, r));
  }
  function drawRunner(g) {
    const baseY = height * .795 - jump * height * .155;
    const x = laneX(laneVisual, .79, g), run = state === 'playing' ? Math.sin(elapsed * 13) : Math.sin(elapsed * 3);
    const scale = Math.max(.74, Math.min(1.2, height / 850));
    ctx.save(); ctx.translate(x, baseY); ctx.scale(scale, scale);
    // Soft ground shadow floats away as the runner jumps.
    ctx.fillStyle = `rgba(4,8,9,${.4 - jump * .2})`; ctx.beginPath();
    ctx.ellipse(0, 4 + jump * 16, 23 - jump * 4, 7 - jump * 2, 0, 0, Math.PI * 2); ctx.fill();
    // Legs in a clean, graphic two-tone style.
    ctx.strokeStyle = '#b9c9c4'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, -24); ctx.lineTo(-8 + run * 7, -9); ctx.lineTo(-13 + run * 13, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -24); ctx.lineTo(9 - run * 7, -10); ctx.lineTo(14 - run * 13, 0); ctx.stroke();
    ctx.strokeStyle = '#d8ff58'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-13 + run * 13, 0); ctx.lineTo(-7 + run * 13, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14 - run * 13, 0); ctx.lineTo(20 - run * 13, 0); ctx.stroke();
    // Jacket and arms.
    ctx.fillStyle = '#d8ff58'; roundRect(ctx, -13, -54, 26, 34, 8); ctx.fill();
    ctx.strokeStyle = '#d8ff58'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-10, -47); ctx.lineTo(-18, -35 + run * 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -47); ctx.lineTo(18, -35 - run * 5); ctx.stroke();
    // Head, hair, and small face highlight.
    ctx.fillStyle = '#e6b99b'; ctx.beginPath(); ctx.arc(0, -64, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#182326'; ctx.beginPath(); ctx.arc(1, -69, 11, Math.PI, Math.PI * 2); ctx.lineTo(12, -62); ctx.quadraticCurveTo(2, -66, -8, -61); ctx.fill();
    ctx.fillStyle = '#101619'; ctx.beginPath(); ctx.arc(5, -63, 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawParticles() {
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      p.life -= .035; p.x += p.vx; p.y += p.vy; p.vy += .09;
      ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
  function burst(x, y, color = '#d8ff58') {
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2, force = 1 + Math.random() * 3;
      particles.push({ x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 1, life: .65 + Math.random() * .35, size: 2 + Math.random() * 3, color });
    }
  }

  function spawn() {
    const available = [0, 1, 2], blocked = [];
    const count = Math.random() < .32 ? 2 : 1;
    while (blocked.length < count) {
      const choice = available[Math.floor(Math.random() * available.length)];
      if (!blocked.includes(choice)) blocked.push(choice);
    }
    blocked.forEach((which, index) => {
      objects.push({ lane: which, type: Math.random() < .38 ? 'barrier' : 'block', z: 1.02, checked: false });
    });
    const safeLane = available.find(which => !blocked.includes(which));
    if (safeLane !== undefined && Math.random() < .78) {
      for (let i = 0; i < 4; i++) objects.push({ lane: safeLane, type: 'coin', z: 1.12 + i * .105, phase: i, checked: false });
    }
    spawnIn = Math.max(.68, 1.28 - speed * .74) + Math.random() * .34;
  }

  function update(dt) {
    if (state !== 'playing') return;
    elapsed += dt; distance += speed * 15 * dt;
    speed = Math.min(.72, .34 + elapsed * .0032);
    sceneryOffset += speed * dt;
    laneVisual += (lane - laneVisual) * Math.min(1, dt * 13);
    if (jump > 0 || jumpVelocity > 0) {
      jump += jumpVelocity * dt; jumpVelocity -= 5.2 * dt;
      if (jump < 0) { jump = 0; jumpVelocity = 0; }
    }
    spawnIn -= dt * (speed / .34);
    if (spawnIn <= 0) spawn();
    const runnerZ = .13;
    for (const item of objects) {
      item.z -= speed * dt;
      if (item.checked || Math.abs(item.z - runnerZ) > .052 || Math.abs(laneVisual - item.lane) > .36) continue;
      item.checked = true;
      if (item.type === 'coin') {
        coins++; ui.coins.textContent = String(coins).padStart(2, '0');
        burst(laneX(item.lane, .79, roadGeometry()), height * .73); sound(790 + (coins % 4) * 90, .07);
      } else if (jump < (item.type === 'barrier' ? .28 : .42)) {
        endGame(); break;
      }
    }
    objects = objects.filter(item => item.z > -.05 && !item.collected);
    const shownScore = Math.floor(distance);
    ui.score.textContent = String(shownScore).padStart(6, '0');
    ui.speed.textContent = `VITESSE ${String(1 + Math.floor(elapsed / 16)).padStart(2, '0')}`;
  }

  function render() {
    const g = roadGeometry();
    drawBackground(g);
    objects.slice().sort((a, b) => b.z - a.z).forEach(item => drawObject(item, g));
    drawRunner(g);
    drawParticles();
  }
  function frame(now) {
    const dt = Math.min(.04, (now - (last || now)) / 1000);
    last = now;
    update(dt); render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
