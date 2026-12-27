import * as THREE from './vendor/three.module.js';

(() => {
  const canvas = document.querySelector('#game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101619);
  scene.fog = new THREE.Fog(0x182326, 18, 64);
  const camera = new THREE.PerspectiveCamera(66, 1, 0.1, 120);
  camera.position.set(0, 5.8, 20.5);
  camera.lookAt(0, 1.05, -7);
  let sceneReady = false, roadGroup, runnerGroup, shadowPlane;
  const threeObjects = new Map();
  const lanePositions = [-3.25, 0, 3.25];
  const runnerWorldZ = 4.2;
  const worldUnitsPerGameUnit = 30;
  const runnerHalfWidth = .62;
  const runnerHalfDepth = .34;
  const runnerHeight = 2.55;
  const laneWorldX = (value) => lanePositions[0] + (lanePositions[2] - lanePositions[0]) * value / 2;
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
    width = rect.width; height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(dpr);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize); resize();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') pause();
  });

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

  const roadScrollers = [];

  function material(color, roughness = .72, metalness = .06) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  }

  function addMesh(geometry, mat, parent, castsShadow = true) {
    const object = new THREE.Mesh(geometry, mat);
    object.castShadow = castsShadow;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function buildScene3D() {
    if (sceneReady) return;
    sceneReady = true;

    scene.add(new THREE.HemisphereLight(0xc8d8d0, 0x101619, 2.0));
    const sun = new THREE.DirectionalLight(0xd8ff78, 2.7);
    sun.position.set(-7, 13, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 17;
    sun.shadow.camera.bottom = -12;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 42;
    scene.add(sun);

    const ground = addMesh(new THREE.PlaneGeometry(120, 120), material(0x182326, 1), scene, false);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -.34, -27);

    roadGroup = new THREE.Group();
    scene.add(roadGroup);
    const road = addMesh(new THREE.BoxGeometry(11, .25, 78), material(0x303b3e, .92), roadGroup, false);
    road.position.set(0, -.13, -30);
    for (const side of [-1, 1]) {
      const curb = addMesh(new THREE.BoxGeometry(.42, .34, 78), material(side < 0 ? 0x64706a : 0x1a2426), roadGroup);
      curb.position.set(side * 5.55, .015, -30);
      for (let i = 0; i < 12; i++) {
        const marker = addMesh(new THREE.BoxGeometry(.075, .025, 1.25), material(0xd8ff58, .5), roadGroup, false);
        marker.position.set(side * 5.18, .12, 1 - i * 5.7);
        marker.userData.baseZ = marker.position.z;
        marker.userData.period = 68.4;
        roadScrollers.push(marker);
      }
    }
    for (let i = 0; i < 12; i++) {
      for (const laneEdge of [-1.625, 1.625]) {
        const dash = addMesh(new THREE.BoxGeometry(.075, .018, 2.05), material(0xb7c2bd, .9), roadGroup, false);
        dash.position.set(laneEdge, .012, 1 - i * 5.7);
        dash.userData.baseZ = dash.position.z;
        dash.userData.period = 68.4;
        roadScrollers.push(dash);
      }
    }

    // Low-contrast block silhouettes make the vanishing point feel spacious.
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? 1 : -1;
      const depth = Math.floor(i / 2);
      const w = 1.4 + (i % 3) * .55;
      const h = 2.6 + ((i * 7) % 5) * .72;
      const building = addMesh(new THREE.BoxGeometry(w, h, 2.8 + (i % 4) * .45), material(i % 3 ? 0x263438 : 0x334246, 1), scene, false);
      building.position.set(side * (7.8 + (depth % 3) * 1.7), h / 2 - .2, 1 - depth * 7.4);
    }

    runnerGroup = new THREE.Group();
    scene.add(runnerGroup);
    const torso = addMesh(new THREE.CapsuleGeometry(.39, .7, 5, 10), material(0xd8ff58, .55), runnerGroup);
    torso.position.y = 1.35;
    const head = addMesh(new THREE.SphereGeometry(.32, 18, 12), material(0xe6b99b, .82), runnerGroup);
    head.position.y = 2.22;
    const hair = addMesh(new THREE.SphereGeometry(.33, 18, 9, 0, Math.PI * 2, 0, Math.PI * .48), material(0x182326, .95), runnerGroup);
    hair.position.y = 2.3;
    for (const side of [-1, 1]) {
      const leg = addMesh(new THREE.CapsuleGeometry(.115, .62, 4, 8), material(0xb9c9c4, .68), runnerGroup);
      leg.position.set(side * .22, .48, 0);
      leg.name = side < 0 ? 'leg-left' : 'leg-right';
      const arm = addMesh(new THREE.CapsuleGeometry(.09, .52, 4, 8), material(0xd8ff58, .6), runnerGroup);
      arm.position.set(side * .52, 1.42, 0);
      arm.name = side < 0 ? 'arm-left' : 'arm-right';
      const shoe = addMesh(new THREE.BoxGeometry(.35, .14, .58), material(0x101619, .62), runnerGroup);
      shoe.position.set(side * .22, .1, .12);
    }
    runnerGroup.position.z = runnerWorldZ;

    shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(.82, 24),
      new THREE.MeshBasicMaterial({ color: 0x050809, transparent: true, opacity: .34, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, .018, runnerWorldZ);
    scene.add(shadowPlane);
  }

  function createCoin() {
    const group = new THREE.Group();
    const gold = material(0xd8ff58, .25, .48);
    const ring = addMesh(new THREE.TorusGeometry(.34, .085, 10, 22), gold, group);
    ring.material.emissive = new THREE.Color(0x546d0c);
    const core = addMesh(new THREE.CylinderGeometry(.25, .25, .055, 18), material(0x9dbb32, .42, .35), group);
    core.rotation.x = Math.PI / 2;
    return group;
  }

  function createObstacle(item) {
    const group = new THREE.Group();
    const barrier = item.type === 'barrier';
    const bodyHeight = barrier ? .82 : 1.55;
    const body = addMesh(
      new THREE.BoxGeometry(barrier ? 1.65 : 1.72, bodyHeight, 1.12),
      material(barrier ? 0xd8ff58 : 0xff765e, .62), group
    );
    body.position.y = bodyHeight / 2;
    const stripeMaterial = material(0x101719, .7);
    const stripe = addMesh(new THREE.BoxGeometry(barrier ? 1.68 : 1.3, .11, 1.14), stripeMaterial, group);
    stripe.position.y = barrier ? .53 : 1.02;
    if (barrier) {
      const lowerStripe = addMesh(new THREE.BoxGeometry(1.68, .1, 1.14), stripeMaterial, group);
      lowerStripe.position.y = .23;
    }
    return group;
  }

  function disposeObject(object) {
    object.traverse(child => {
      if (!child.isMesh) return;
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach(value => value.dispose());
      else child.material.dispose();
    });
  }

  function syncThreeObjects() {
    const active = new Set(objects.filter(item => !item.collected));
    for (const [item, object] of threeObjects) {
      if (active.has(item)) continue;
      scene.remove(object);
      disposeObject(object);
      threeObjects.delete(item);
    }
    for (const item of active) {
      let object = threeObjects.get(item);
      if (!object) {
        object = item.type === 'coin' ? createCoin() : createObstacle(item);
        scene.add(object);
        threeObjects.set(item, object);
      }
      object.position.set(lanePositions[item.lane], item.type === 'coin' ? 1.48 : 0, runnerWorldZ + (.13 - item.z) * worldUnitsPerGameUnit);
      if (item.type === 'coin') object.rotation.y = Math.sin(elapsed * 3 + (item.phase || 0)) * .24;
    }
  }

  function drawRunner() {
    runnerGroup.position.x = lanePositions[0] + (lanePositions[2] - lanePositions[0]) * laneVisual / 2;
    runnerGroup.position.y = jump * 1.65;
    const run = state === 'playing' ? Math.sin(elapsed * 13) : Math.sin(elapsed * 2.5);
    runnerGroup.getObjectByName('leg-left').rotation.x = run * .48;
    runnerGroup.getObjectByName('leg-right').rotation.x = -run * .48;
    runnerGroup.getObjectByName('arm-left').rotation.x = -run * .5;
    runnerGroup.getObjectByName('arm-right').rotation.x = run * .5;
    shadowPlane.position.x = runnerGroup.position.x;
    shadowPlane.scale.setScalar(Math.max(.55, 1 - jump * .35));
    shadowPlane.material.opacity = .34 - jump * .18;
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.velocity.y -= 3.5 * dt;
      p.mesh.material.opacity = Math.min(1, p.life * 2);
    }
  }

  function burst(which) {
    const x = lanePositions[which];
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(.055 + Math.random() * .045, 6, 5),
        new THREE.MeshBasicMaterial({ color: 0xd8ff58, transparent: true, opacity: 1 })
      );
      mesh.position.set(x, 1.5, runnerWorldZ - .4);
      scene.add(mesh);
      particles.push({
        mesh,
        velocity: new THREE.Vector3((Math.random() - .5) * 4, Math.random() * 3, (Math.random() - .5) * 3),
        life: .45 + Math.random() * .35
      });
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
    const previousLaneVisual = laneVisual;
    const previousJump = jump;
    laneVisual += (lane - laneVisual) * Math.min(1, dt * 13);
    if (jump > 0 || jumpVelocity > 0) {
      jump += jumpVelocity * dt; jumpVelocity -= 5.2 * dt;
      if (jump < 0) { jump = 0; jumpVelocity = 0; }
    }
    spawnIn -= dt * (speed / .34);
    if (spawnIn <= 0) spawn();

    const playerXBefore = laneWorldX(previousLaneVisual);
    const playerXAfter = laneWorldX(laneVisual);
    for (const item of objects) {
      if (item.checked) continue;
      const previousZ = item.z;
      item.z -= speed * dt;

      // Convert gameplay depth to the same world coordinates as the 3D meshes.
      const itemZBefore = runnerWorldZ + (.13 - previousZ) * worldUnitsPerGameUnit;
      const itemZAfter = runnerWorldZ + (.13 - item.z) * worldUnitsPerGameUnit;
      const isCoin = item.type === 'coin';
      const itemHalfDepth = isCoin ? .34 : .56;
      const collisionDepth = itemHalfDepth + runnerHalfDepth;
      const zMin = Math.min(itemZBefore, itemZAfter);
      const zMax = Math.max(itemZBefore, itemZAfter);
      if (zMin > runnerWorldZ + collisionDepth || zMax < runnerWorldZ - collisionDepth) continue;

      // Use the player's interpolated position at the moment depths overlap.
      const zTravel = itemZAfter - itemZBefore;
      const crossingT = zTravel > 0
        ? Math.max(0, Math.min(1, (runnerWorldZ - itemZBefore) / zTravel))
        : 0;
      const playerX = playerXBefore + (playerXAfter - playerXBefore) * crossingT;
      const itemX = lanePositions[item.lane];
      const itemHalfWidth = isCoin ? .34 : (item.type === 'barrier' ? .825 : .86);
      const horizontalOverlap = Math.abs(playerX - itemX) <= runnerHalfWidth + itemHalfWidth;
      const jumpAtCrossing = Math.max(0, previousJump + (jump - previousJump) * crossingT) * 1.65;

      if (isCoin) {
        const coinY = 1.48, coinRadius = .34;
        const playerBottom = jumpAtCrossing;
        const playerTop = playerBottom + runnerHeight;
        const verticalOverlap = playerBottom <= coinY + coinRadius && playerTop >= coinY - coinRadius;
        if (horizontalOverlap && verticalOverlap) {
          item.checked = true;
          item.collected = true;
          coins++; ui.coins.textContent = String(coins).padStart(2, '0');
          burst(item.lane); sound(790 + (coins % 4) * 90, .07);
        } else if (itemZAfter > runnerWorldZ + collisionDepth) {
          item.checked = true;
        }
      } else {
        const obstacleHeight = item.type === 'barrier' ? .82 : 1.55;
        const playerBottom = jumpAtCrossing;
        const playerTop = playerBottom + runnerHeight;
        const verticalOverlap = playerBottom < obstacleHeight && playerTop > 0;
        if (horizontalOverlap && verticalOverlap) {
          item.checked = true;
          endGame(); break;
        } else if (itemZAfter > runnerWorldZ + collisionDepth) {
          item.checked = true;
        }
      }
    }
    objects = objects.filter(item => item.z > -.05 && !item.collected);
    const shownScore = Math.floor(distance);
    ui.score.textContent = String(shownScore).padStart(6, '0');
    ui.speed.textContent = `VITESSE ${String(1 + Math.floor(elapsed / 16)).padStart(2, '0')}`;
  }

  function render(dt) {
    buildScene3D();
    syncThreeObjects();
    drawRunner();
    updateParticles(dt);

    for (const marker of roadScrollers) {
      marker.position.z = ((marker.userData.baseZ - sceneryOffset * 4.1 + 68) % marker.userData.period) - 34;
    }

    camera.position.x += (laneVisual - 1) * -.12 - camera.position.x;
    camera.lookAt(laneVisual > 1 ? .15 : laneVisual < 1 ? -.15 : 0, 1.05, -7);
    renderer.render(scene, camera);
  }
  function frame(now) {
    const dt = Math.min(.04, (now - (last || now)) / 1000);
    last = now;
    update(dt); render(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
