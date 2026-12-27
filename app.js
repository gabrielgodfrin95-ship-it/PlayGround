(() => {
  'use strict';
  const STORAGE_KEY = 'acu-save-v1';
  const PACK_INTERVAL = 10 * 60 * 1000;
  const MAX_PACKS = 10;
  const RARITIES = [
    { id: 'C', name: 'Commune', weight: 52, color: '#a4a5b0', xp: 2, coins: 2 },
    { id: 'UC', name: 'Peu commune', weight: 26, color: '#6cc1a4', xp: 4, coins: 4 },
    { id: 'R', name: 'Rare', weight: 14, color: '#76aef4', xp: 7, coins: 7 },
    { id: 'EP', name: 'Épique', weight: 6, color: '#c18af4', xp: 12, coins: 12 },
    { id: 'LEG', name: 'Légendaire', weight: 1.8, color: '#efc267', xp: 20, coins: 20 },
    { id: 'MYTH', name: 'Mythique', weight: .2, color: '#fa83a9', xp: 35, coins: 35 }
  ];
  const UNIVERSES = ['Shonen', 'Fantasy', 'Ninja', 'Science-fiction', 'Surnaturel', 'Aventure'];
  const cards = [
    ['Aiko, flamme vive','Shonen','✦','EP','Une étincelle au cœur immense. Aiko croit qu’aucun lien ne se brise tant qu’on se bat côte à côte.'],
    ['Renji, poing d’orage','Shonen','⚡','R','Un combattant impulsif qui transforme chaque revers en nouvel élan.'],
    ['Mika, l’écho solaire','Shonen','☀','UC','Mika sait trouver une raison de sourire, même dans les jours sans lumière.'],
    ['Toma, gardien du vœu','Shonen','◈','C','Il n’a pas le talent des prodiges, mais ne laisse jamais un ami derrière.'],
    ['Yuna, danse des comètes','Shonen','☄','LEG','Quand Yuna entre dans l’arène, les étoiles semblent retenir leur souffle.'],
    ['Lyra, tisseuse d’aurore','Fantasy','✧','EP','Ses fils de lumière cousent ensemble les fragments d’un monde oublié.'],
    ['Eldric, veilleur sylvestre','Fantasy','❋','R','La forêt lui confie ses secrets et il les garde sans jamais les posséder.'],
    ['Nim, esprit des mousses','Fantasy','❀','UC','Petit esprit curieux, Nim fait pousser la vie là où personne ne l’attend.'],
    ['Orwen, mage des marées','Fantasy','≈','C','Son grimoire est mouillé, ses bottes aussi, mais ses sorts fonctionnent.'],
    ['Seraphine, reine des cendres','Fantasy','♕','MYTH','Dernière héritière du Phénix, elle renaît avec la mémoire de mille vies.'],
    ['Kage, pas silencieux','Ninja','影','EP','On dit que Kage apparaît là où l’ombre touche le clair de lune.'],
    ['Hana, lame de givre','Ninja','❄','R','Une précision absolue, une douceur rare, et un clan à protéger.'],
    ['Sora, messager du vent','Ninja','〰','UC','Aucun mur ne retient Sora et aucune rumeur ne lui échappe.'],
    ['Daichi, roc tranquille','Ninja','◣','C','Le plus patient des apprentis. Il préfère écouter avant de frapper.'],
    ['Akari, masque écarlate','Ninja','⛩','LEG','Son masque n’a jamais été vu deux fois au même endroit.'],
    ['Nova, pilote stellaire','Science-fiction','✦','EP','Nova navigue entre les nébuleuses à la recherche de nouveaux foyers.'],
    ['Unit-07, cœur de cuivre','Science-fiction','⌬','R','Un androïde qui collectionne les petits bonheurs comme des données précieuses.'],
    ['Vega, cartographe du vide','Science-fiction','⊹','UC','Elle dessine les routes que les étoiles n’ont pas encore osé prendre.'],
    ['Piko, drone farceur','Science-fiction','◉','C','Ses bips sont incompréhensibles. Ses blagues, encore plus.'],
    ['Astra, chant des origines','Science-fiction','☼','MYTH','La première voix de l’univers, cachée dans le chant d’une étoile mourante.'],
    ['Noa, passeuse de songes','Surnaturel','☾','EP','Noa veille sur la frontière fragile entre les rêves et l’aube.'],
    ['Kiri, renard des brumes','Surnaturel','狐','R','Un esprit joueur qui échange de précieux souvenirs contre des friandises.'],
    ['Mei, médium aux lucioles','Surnaturel','♧','UC','Les esprits lui parlent doucement, comme une pluie d’été.'],
    ['Roku, chat du sanctuaire','Surnaturel','猫','C','Il a neuf vies et un avis sur tout. Surtout sur les offrandes.'],
    ['Tsukiko, lune sans ombre','Surnaturel','☽','LEG','Même les esprits anciens s’inclinent devant la gardienne du seuil.'],
    ['Kai, capitaine des nuages','Aventure','⚓','EP','Son dirigeable est rafistolé. Sa carte aussi. Son courage, jamais.'],
    ['Pia, chasseuse de reliques','Aventure','◇','R','Chaque ruine cache un récit. Pia part à leur rencontre sans hésiter.'],
    ['Boro, compagnon des dunes','Aventure','♧','UC','Il connaît toutes les oasis et partage la dernière gorgée avec ses amis.'],
    ['Lio, petit grand explorateur','Aventure','➶','C','Son sac est immense, ses bottes sont trop grandes, son cœur aussi.'],
    ['Éolia, horizon infini','Aventure','♧','MYTH','L’esprit du voyage. On raconte qu’elle apparaît à ceux qui osent partir.']
  ].map((row, i) => ({ id: i + 1, name: row[0], universe: row[1], symbol: row[2], rarity: row[3], lore: row[4] }));

  const missions = [
    { id: 'open', title: 'Un nouveau chapitre', description: 'Ouvre 1 booster.', icon: '✦', target: 1, reward: 30, progress: s => s.stats.packsOpened },
    { id: 'discover', title: 'Visages familiers', description: 'Découvre 3 héros différents.', icon: '▧', target: 3, reward: 45, progress: s => Object.keys(s.collection).length },
    { id: 'collect', title: 'Pages du codex', description: 'Récupère 10 cartes.', icon: '◈', target: 10, reward: 55, progress: s => s.stats.cardsCollected }
  ];
  const achievements = [
    { id: 'first', title: 'Premier éclat', desc: 'Récupère ta première carte.', icon: '✧', test: s => s.stats.cardsCollected >= 1, reward: 25 },
    { id: 'five', title: 'Le voyage commence', desc: 'Ouvre 5 boosters.', icon: '✦', test: s => s.stats.packsOpened >= 5, reward: 50 },
    { id: 'ten', title: 'Un codex qui s’étoffe', desc: 'Découvre 10 héros différents.', icon: '▧', test: s => Object.keys(s.collection).length >= 10, reward: 70 },
    { id: 'epic', title: 'Puissance éveillée', desc: 'Trouve une carte épique ou mieux.', icon: '◈', test: s => s.stats.highRarity >= 1, reward: 60 },
    { id: 'fifty', title: 'Chasseur de légendes', desc: 'Récupère 50 cartes.', icon: '♢', test: s => s.stats.cardsCollected >= 50, reward: 100 },
    { id: 'all', title: 'L’univers à portée', desc: 'Découvre les 30 héros.', icon: '◎', test: s => Object.keys(s.collection).length >= cards.length, reward: 250 }
  ];
  const cosmetics = [
    { id: 'aura', title: 'Aura astrale', desc: 'Une lueur violette pour ton profil.', icon: '✧', price: 90, type: 'aura' },
    { id: 'frame', title: 'Cadre céleste', desc: 'Un cadre d’avatar aux reflets dorés.', icon: '◈', price: 140, type: 'frame' },
    { id: 'title', title: 'Titre : Voyageur', desc: 'Un titre élégant pour ta carte de profil.', icon: '✦', price: 180, type: 'title' }
  ];
  const rarityRank = Object.fromEntries(RARITIES.map((r, i) => [r.id, i]));
  const todayKey = () => new Date().toLocaleDateString('sv-SE');
  const defaultState = () => ({ version: 1, name: 'Kaori', coins: 120, packs: 5, packAnchor: Date.now(), xp: 0, level: 1, collection: {}, pending: null, lastDaily: '', streak: 0, missionDay: todayKey(), claimedMissions: [], claimedAchievements: [], cosmetics: [], stats: { cardsCollected: 0, packsOpened: 0, highRarity: 0, lastLogin: todayKey() }, weekClaims: [] });
  let state;
  try { state = { ...defaultState(), ...(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')) }; }
  catch { state = defaultState(); }
  state.stats = { ...defaultState().stats, ...(state.stats || {}) };
  state.collection ||= {}; state.claimedMissions ||= []; state.claimedAchievements ||= []; state.cosmetics ||= []; state.weekClaims ||= [];
  if (state.missionDay !== todayKey()) { state.missionDay = todayKey(); state.claimedMissions = []; }
  if (!state.stats.lastLogin) state.stats.lastLogin = todayKey();
  let tickHandle, toastHandle, openedCards = [], revealed = 0, specialPending = false;

  const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { console.warn('Sauvegarde indisponible', e); } };
  function reconcile(now = Date.now()) {
    if (state.packs >= MAX_PACKS) { state.packs = MAX_PACKS; state.packAnchor = now; return; }
    let anchor = Number(state.packAnchor) || now;
    if (anchor > now) anchor = now;
    const elapsedIntervals = Math.floor((now - anchor) / PACK_INTERVAL);
    if (elapsedIntervals > 0) {
      const gained = Math.min(elapsedIntervals, MAX_PACKS - state.packs);
      state.packs += gained;
      anchor += gained * PACK_INTERVAL;
      state.packAnchor = state.packs >= MAX_PACKS ? now : anchor;
    } else state.packAnchor = anchor;
  }
  const fmtTime = ms => { const secs = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`; };
  const byId = id => document.getElementById(id);
  function toast(message) { const el = byId('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastHandle); toastHandle = setTimeout(() => el.classList.remove('show'), 2600); }
  const rarityInfo = id => RARITIES.find(r => r.id === id);
  function rollCard(special = false) {
    const options = special ? [35, 28, 22, 10, 4.5, .5] : RARITIES.map(r => r.weight);
    const roll = Math.random() * options.reduce((a, b) => a + b, 0);
    let total = 0, rarity = 'C';
    for (let i = 0; i < options.length; i++) { total += options[i]; if (roll < total) { rarity = RARITIES[i].id; break; } }
    const pool = cards.filter(c => c.rarity === rarity);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function cardMarkup(card, count = null, locked = false, extraClass = '') {
    const rarity = rarityInfo(card.rarity);
    const qty = count != null ? `<span class="card-quantity">×${count}</span>` : '';
    return `<article class="game-card rarity-${card.rarity} ${locked ? 'card-locked' : ''} ${extraClass}" style="--card-glow:${rarity.color}55" data-card-id="${card.id}" aria-label="${card.name}, ${rarity.name}">${qty}<div class="card-inner"><div class="card-top"><span>${card.universe.toUpperCase()}</span><span class="card-rarity">${card.rarity}</span></div><div class="card-art"><div class="art-halo"></div><div class="art-silhouette"></div><span class="art-symbol">${locked ? '？' : card.symbol}</span></div><div class="card-bottom"><b>${locked ? 'Héros inconnu' : card.name}</b><span>${locked ? 'À découvrir' : rarity.name}</span></div></div></article>`;
  }
  function setView(view) {
    document.querySelectorAll('.view').forEach(el => el.classList.toggle('active', el.id === `view-${view}`));
    document.querySelectorAll('[data-view]').forEach(el => el.classList.toggle('active', el.dataset.view === view));
    const labels = { home: 'ACCUEIL', collection: 'CODEX', missions: 'MISSIONS', shop: 'BOUTIQUE', profile: 'PROFIL' };
    byId('breadcrumb').innerHTML = `${labels[view] || 'ACCUEIL'} <span>/</span> ${view === 'home' ? 'LE HUB' : labels[view]}`;
    if (view === 'collection') renderCollection();
    if (view === 'missions') renderMissions();
    if (view === 'shop') renderShop();
    if (view === 'profile') renderProfile();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function refreshHeader() {
    byId('side-player-name').textContent = state.name; byId('top-player-name').textContent = state.name;
    byId('side-level').textContent = state.level; byId('top-level').textContent = state.level;
    byId('coin-count').textContent = state.coins; byId('nav-collection').textContent = Object.keys(state.collection).length;
    byId('profile-avatar').textContent = state.name.trim().charAt(0).toUpperCase() || 'K';
    byId('top-player-name').title = state.name;
  }
  function updateTimer() {
    reconcile(); save();
    byId('booster-stock').textContent = state.packs;
    byId('stock-fill').style.width = `${state.packs * 10}%`;
    const atMax = state.packs >= MAX_PACKS;
    byId('booster-timer').textContent = atMax ? 'Réserve pleine' : `Prochain dans ${fmtTime(PACK_INTERVAL - (Date.now() - state.packAnchor))}`;
    byId('timer-status').textContent = atMax ? 'PLEIN' : 'EN COURS';
    byId('open-booster').disabled = !!state.pending || state.packs < 1;
    byId('open-booster').querySelector('span:first-child').textContent = state.pending ? 'Booster en cours' : state.packs ? 'Ouvrir un booster' : 'Patiente un peu';
    byId('mobile-open').disabled = !!state.pending || state.packs < 1;
    byId('mobile-open').style.opacity = state.pending || !state.packs ? '.45' : '1';
    refreshHeader();
  }
  function renderHome() {
    const unique = Object.keys(state.collection).length, total = state.stats.cardsCollected;
    const pct = Math.round(unique / cards.length * 100);
    byId('unique-count').textContent = unique; byId('owned-total').textContent = total;
    byId('collection-percent').textContent = `${pct}%`; byId('collection-bar').style.width = `${pct}%`;
    byId('progress-ring').style.setProperty('--progress', `${pct}%`);
    const recent = Object.entries(state.collection).sort((a, b) => b[1].lastObtained - a[1].lastObtained).slice(0, 7);
    byId('recent-cards').innerHTML = recent.length ? recent.map(([id]) => { const c = cards[Number(id) - 1]; return `<div class="mini-card" style="--card-a:${rarityInfo(c.rarity).color}66;--card-b:#171820;--card-border:${rarityInfo(c.rarity).color}" title="${c.name}"><span>${c.symbol}</span></div>`; }).join('') : '<span class="welcome-copy">Tes premières cartes apparaîtront ici.</span>';
    renderMissionRows('home-missions', true);
    renderDaily(); renderWeek(); updateTimer();
  }
  function renderDaily() {
    const claimed = state.lastDaily === todayKey();
    byId('daily-title').textContent = claimed ? 'Récompense récupérée !' : 'Connexion quotidienne';
    byId('daily-description').textContent = claimed ? 'Reviens demain pour un nouveau cadeau.' : `Récupère 40 éclats · série de ${state.streak || 0} jour${state.streak === 1 ? '' : 's'}.`;
    byId('daily-claim').textContent = claimed ? 'Récupéré ✓' : 'Récupérer'; byId('daily-claim').disabled = claimed;
    byId('login-streak').textContent = Math.max(1, state.streak || 1);
  }
  function renderWeek() {
    const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    const day = (new Date().getDay() + 6) % 7;
    byId('week-strip').innerHTML = labels.map((label, i) => `<div class="week-day ${i < day ? 'done' : ''} ${i === day ? 'today' : ''}"><span>${label}</span><i>${i < day ? '✓' : i === day ? '✦' : ['✧', '✦', '✧', '♢', '✧', '✦', '◈'][i]}</i></div>`).join('');
  }
  function missionProgress(m) { return Math.min(m.target, m.progress(state)); }
  function renderMissionRows(targetId, compact) {
    const host = byId(targetId);
    host.innerHTML = missions.map(m => {
      const amount = missionProgress(m), done = amount >= m.target, claimed = state.claimedMissions.includes(m.id);
      return compact ? `<div class="mission-row"><div class="mission-icon">${m.icon}</div><div class="mission-text"><b>${m.title}</b><small>${amount} / ${m.target} · ✧ ${m.reward}</small></div><div class="mission-bar"><span style="width:${amount / m.target * 100}%"></span></div><button class="mission-claim" data-claim-mission="${m.id}" ${!done || claimed ? 'disabled' : ''}>${claimed ? '✓' : 'Réclamer'}</button></div>` : `<article class="mission-card"><div class="mission-card-head"><div class="mission-icon">${m.icon}</div><div class="mission-card-title">${m.title}</div></div><p>${m.description}</p><div class="mission-card-progress"><span>Progression</span><b>${amount} / ${m.target}</b></div><div class="mission-bar"><span style="width:${amount / m.target * 100}%"></span></div><div class="mission-card-foot"><span class="mission-reward">Récompense · <b>✧ ${m.reward}</b></span><button class="mission-claim" data-claim-mission="${m.id}" ${!done || claimed ? 'disabled' : ''}>${claimed ? 'Récupérée ✓' : done ? 'Récupérer' : 'En cours'}</button></div></article>`;
    }).join('');
  }

  function renderCollection() {
    const search = byId('card-search').value.trim().toLowerCase();
    const rarity = byId('rarity-filter').value;
    const universe = byId('universe-filter').value;
    const sort = byId('sort-filter').value;
    let list = cards.filter(c => (!search || c.name.toLowerCase().includes(search) || c.lore.toLowerCase().includes(search)) && (rarity === 'all' || c.rarity === rarity) && (universe === 'all' || c.universe === universe));
    list.sort((a, b) => {
      const ca = state.collection[a.id], cb = state.collection[b.id];
      if (sort === 'name') return a.name.localeCompare(b.name, 'fr');
      if (sort === 'owned') return (cb ? cb.count : 0) - (ca ? ca.count : 0) || rarityRank[b.rarity] - rarityRank[a.rarity];
      return rarityRank[b.rarity] - rarityRank[a.rarity] || a.id - b.id;
    });
    byId('collection-heading-count').textContent = `${Object.keys(state.collection).length} / ${cards.length}`;
    byId('collection-results').textContent = `${list.length} carte${list.length > 1 ? 's' : ''} visible${list.length > 1 ? 's' : ''}`;
    byId('collection-grid').innerHTML = list.map(card => {
      const entry = state.collection[card.id];
      return `<div class="collection-card-cell" data-card-id="${card.id}">${cardMarkup(card, entry ? entry.count : null, !entry)}</div>`;
    }).join('');
  }

  function renderMissions() {
    renderMissionRows('all-missions', false);
    const complete = missions.filter(m => missionProgress(m) >= m.target).length;
    byId('mission-complete-count').textContent = `${complete} / ${missions.length}`;
    byId('achievements').innerHTML = achievements.map(a => {
      const done = a.test(state), claimed = state.claimedAchievements.includes(a.id);
      return `<article class="achievement-card ${done ? 'unlocked' : ''}"><div class="achievement-icon">${claimed ? '✓' : a.icon}</div><div><b>${a.title}</b><p>${a.desc}</p><small>${done ? (claimed ? 'Succès récupéré' : `Récompense · ✧ ${a.reward}`) : 'À débloquer'}</small></div><button data-claim-achievement="${a.id}" ${!done || claimed ? 'disabled' : ''}>${claimed ? '✓' : done ? 'Récupérer' : 'Verrouillé'}</button></article>`;
    }).join('');
    byId('achievement-count').textContent = `${state.claimedAchievements.length} / ${achievements.length} débloqués`;
  }

  function renderShop() {
    byId('shop-coins').textContent = state.coins;
    byId('cosmetic-grid').innerHTML = cosmetics.map(item => {
      const owned = state.cosmetics.includes(item.id);
      return `<article class="cosmetic-card"><div class="cosmetic-icon">${item.icon}</div><div><b>${item.title}</b><p>${item.desc}</p></div><button data-buy-cosmetic="${item.id}" ${owned ? 'disabled' : ''}>${owned ? 'Possédé ✓' : `✧ ${item.price}`}</button></article>`;
    }).join('');
  }

  function xpNeeded(level) { return 100 + (level - 1) * 75; }
  function gainXp(amount) {
    state.xp += amount;
    let needed = xpNeeded(state.level);
    while (state.xp >= needed) { state.xp -= needed; state.level += 1; needed = xpNeeded(state.level); toast(`Niveau ${state.level} atteint !`); }
  }

  function renderProfile() {
    const xpNeed = xpNeeded(state.level), pct = Math.min(100, state.xp / xpNeed * 100);
    byId('profile-avatar').textContent = state.name.trim().charAt(0).toUpperCase() || 'K';
    byId('profile-name').textContent = state.name;
    byId('profile-level').textContent = state.level; byId('level-current').textContent = state.level;
    byId('xp-current').textContent = state.xp; byId('xp-needed').textContent = xpNeed;
    byId('xp-bar').style.width = `${pct}%`;
    byId('stat-cards').textContent = state.stats.cardsCollected;
    byId('stat-unique').textContent = Object.keys(state.collection).length;
    byId('stat-packs').textContent = state.stats.packsOpened;
    byId('stat-legendary').textContent = state.stats.highRarity;
  }

  function obtainCards(cardsToAdd) {
    let high = 0;
    cardsToAdd.forEach(card => {
      const entry = state.collection[card.id] || { count: 0, firstObtained: Date.now(), lastObtained: Date.now() };
      entry.count++; entry.lastObtained = Date.now(); state.collection[card.id] = entry;
      state.stats.cardsCollected++; const info = rarityInfo(card.rarity);
      state.coins += info.coins; gainXp(info.xp);
      if (rarityRank[card.rarity] >= rarityRank.EP) high++;
    });
    state.stats.highRarity += high;
  }

  function openBooster(special = false) {
    if (special) {
      if (state.coins < 120) return toast('Il te manque des éclats.');
      state.coins -= 120;
    } else {
      reconcile(); if (state.packs < 1) return toast('Aucun booster disponible pour le moment.');
      state.packs--; state.pending = true;
    }
    openedCards = Array.from({ length: 5 }, () => rollCard(special)); revealed = 0;
    state.stats.packsOpened++; save();
    const overlay = byId('opening-overlay'); overlay.classList.add('active'); overlay.setAttribute('aria-hidden', 'false');
    byId('opening-title').textContent = 'L’éther s’éveille...'; byId('opening-hint').textContent = 'Touchez le booster pour l’ouvrir';
    byId('opening-pack-wrap').style.display = 'flex'; byId('reveal-card-wrap').innerHTML = ''; byId('opening-controls').innerHTML = '';
    byId('reveal-progress').innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
  }

  function revealNext() {
    if (!openedCards.length) return;
    if (revealed === 0) { byId('opening-pack-wrap').style.display = 'none'; byId('opening-title').textContent = '5 fragments retrouvés'; }
    if (revealed < 5) {
      const card = openedCards[revealed];
      byId('reveal-card-wrap').innerHTML = cardMarkup(card, null, false, 'revealing-card');
      byId('reveal-progress').children[revealed].className = 'revealed';
      revealed++;
      if (revealed === 5) {
        obtainCards(openedCards); state.pending = null; save();
        byId('opening-hint').textContent = 'Toutes les cartes ont rejoint ton codex';
        byId('opening-controls').innerHTML = '<button class="button-primary" id="collect-all">Ajouter au codex</button><button class="button-secondary" id="reveal-skip">Afficher les 5</button>';
      } else byId('opening-hint').textContent = `Carte ${revealed} sur 5 — touchez pour continuer`;
      updateTimer();
    }
  }

  function showAllCards() {
    byId('reveal-card-wrap').innerHTML = `<div class="reveal-all">${openedCards.map(c => cardMarkup(c)).join('')}</div>`;
    byId('opening-hint').textContent = 'Toutes les cartes ont rejoint ton codex';
  }

  function closeOpening() {
    if (state.pending) return toast('Révèle les 5 cartes avant de fermer.');
    byId('opening-overlay').classList.remove('active'); byId('opening-overlay').setAttribute('aria-hidden', 'true');
    renderHome(); renderCollection(); renderMissions(); renderProfile();
  }

  function openCardModal(cardId) {
    const card = cards[cardId - 1], entry = state.collection[card.id], rarity = rarityInfo(card.rarity);
    if (!entry) return toast('Cette carte reste à découvrir.');
    byId('modal-content').innerHTML = `<div class="card-modal-content">${cardMarkup(card, entry.count)}<div class="card-modal-copy"><div class="eyebrow">${card.universe} · ${rarity.name}</div><h2 id="modal-title">${card.name}</h2><p>${card.lore}</p><div class="card-modal-stats"><span><b>×${entry.count}</b><small>EN POSSESSION</small></span><span><b>${rarity.coins}</b><small>ÉCLATS / COPIE</small></span></div></div></div>`;
    byId('modal-backdrop').classList.add('active'); byId('modal-backdrop').setAttribute('aria-hidden', 'false');
  }
  function closeModal() { byId('modal-backdrop').classList.remove('active'); byId('modal-backdrop').setAttribute('aria-hidden', 'true'); }

  function claimMission(id) {
    const mission = missions.find(m => m.id === id); if (!mission || missionProgress(mission) < mission.target || state.claimedMissions.includes(id)) return;
    state.claimedMissions.push(id); state.coins += mission.reward; gainXp(10); save(); toast(`Mission terminée · +${mission.reward} éclats`); renderMissions(); renderHome();
  }
  function claimAchievement(id) {
    const achievement = achievements.find(a => a.id === id); if (!achievement || !achievement.test(state) || state.claimedAchievements.includes(id)) return;
    state.claimedAchievements.push(id); state.coins += achievement.reward; gainXp(20); save(); toast(`Succès débloqué · +${achievement.reward} éclats`); renderMissions(); renderProfile();
  }
  function claimDaily() {
    if (state.lastDaily === todayKey()) return;
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = yesterday.toLocaleDateString('sv-SE');
    state.streak = state.lastDaily === yesterdayKey ? (state.streak || 0) + 1 : 1;
    state.lastDaily = todayKey(); state.coins += 40; gainXp(15); save(); toast('Connexion quotidienne · +40 éclats'); renderDaily(); renderHome();
  }

  document.querySelectorAll('[data-view]').forEach(el => el.addEventListener('click', () => setView(el.dataset.view)));
  byId('open-booster').addEventListener('click', () => openBooster(false)); byId('mobile-open').addEventListener('click', () => openBooster(false));
  byId('opening-pack-wrap').addEventListener('click', revealNext);
  byId('opening-overlay').addEventListener('click', e => { if (e.target.id === 'reveal-card-wrap' || e.target.closest('#reveal-card-wrap')) revealNext(); });
  byId('opening-close').addEventListener('click', closeOpening);
  byId('opening-controls').addEventListener('click', e => { if (e.target.id === 'collect-all') closeOpening(); if (e.target.id === 'reveal-skip') showAllCards(); });
  byId('modal-close').addEventListener('click', closeModal); byId('modal-backdrop').addEventListener('click', e => { if (e.target === byId('modal-backdrop')) closeModal(); });
  byId('collection-grid').addEventListener('click', e => { const cell = e.target.closest('[data-card-id]'); if (cell) openCardModal(Number(cell.dataset.cardId)); });
  ['card-search','rarity-filter','universe-filter','sort-filter'].forEach(id => byId(id).addEventListener(id === 'card-search' ? 'input' : 'change', renderCollection));
  UNIVERSES.forEach(universe => byId('universe-filter').add(new Option(universe, universe)));
  document.addEventListener('click', e => {
    const mission = e.target.closest('[data-claim-mission]'); if (mission) claimMission(mission.dataset.claimMission);
    const achievement = e.target.closest('[data-claim-achievement]'); if (achievement) claimAchievement(achievement.dataset.claimAchievement);
    const cosmetic = e.target.closest('[data-buy-cosmetic]'); if (cosmetic) {
      const item = cosmetics.find(c => c.id === cosmetic.dataset.buyCosmetic);
      if (!item || state.cosmetics.includes(item.id)) return;
      if (state.coins < item.price) return toast('Il te manque des éclats.');
      state.coins -= item.price; state.cosmetics.push(item.id); save(); toast(`${item.title} débloqué`); renderShop(); refreshHeader();
    }
  });
  byId('daily-claim').addEventListener('click', claimDaily);
  byId('buy-special').addEventListener('click', () => openBooster(true));
  byId('rename-player').addEventListener('click', () => {
    const name = prompt('Comment veux-tu être appelé ?', state.name); if (!name) return;
    const clean = name.trim().slice(0, 20); if (!clean) return; state.name = clean; save(); refreshHeader(); renderProfile(); toast('Nom de voyageur mis à jour');
  });
  byId('settings-btn').addEventListener('click', () => toast('Tes données sont sauvegardées automatiquement.'));
  byId('reset-game').addEventListener('click', () => {
    if (!confirm('Réinitialiser toute ta collection et ta progression ?')) return;
    localStorage.removeItem(STORAGE_KEY); state = defaultState(); save(); setView('home'); renderHome(); toast('Nouvelle aventure commencée');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); } });

  reconcile(); save(); renderHome(); renderCollection(); renderMissions(); renderShop(); renderProfile(); updateTimer();
  tickHandle = setInterval(() => { reconcile(); updateTimer(); if (state.pending) save(); }, 1000);
  window.addEventListener('beforeunload', save);
})();
