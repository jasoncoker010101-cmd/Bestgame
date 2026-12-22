"use strict";

(function () {
  const SAVE_KEY = "zero-to-infinite-save-v1";
  const MAX_OFFLINE_SECONDS = 8 * 60 * 60;
  const ASCEND_REQUIREMENT = 25000;
  const UPGRADE_DEFS = [
    { id: "pulse", name: "Pulse Strength", icon: "star", description: "Adds 1 energy to every tap.", baseCost: 15, growth: 1.16, effect: "tap", amount: 1 },
    { id: "drone", name: "Mining Drone", icon: "robot", description: "Automatically creates 0.8 energy per second.", baseCost: 60, growth: 1.17, effect: "idle", amount: 0.8 },
    { id: "reactor", name: "Flux Reactor", icon: "cog", description: "Adds 5 energy per second.", baseCost: 450, growth: 1.18, effect: "idle", amount: 5 },
    { id: "void", name: "Void Engine", icon: "network", description: "Adds 30 energy per second.", baseCost: 3500, growth: 1.2, effect: "idle", amount: 30 }
  ];
  const MILESTONES = [
    { at: 100, name: "First Spark", icon: "star", reward: "+3% output", note: "Your core has awakened." },
    { at: 500, name: "Steady Current", icon: "signal-high", reward: "+3% output", note: "Energy is beginning to flow." },
    { at: 2500, name: "Power Circuit", icon: "network", reward: "+3% output", note: "Your first real system is online." },
    { at: 10000, name: "Reactor Online", icon: "cog", reward: "+3% output", note: "The core is becoming self-sustaining." },
    { at: 50000, name: "Overclocked", icon: "forward", reward: "+3% output", note: "You've pushed beyond normal limits." },
    { at: 250000, name: "Nova", icon: "badge", reward: "+3% output", note: "Your energy is visible across the void." },
    { at: 1000000, name: "Singularity", icon: "adjust", reward: "+3% output", note: "Space bends around your core." },
    { at: 5000000, name: "Event Horizon", icon: "off", reward: "+3% output", note: "There is no going back." },
    { at: 25000000, name: "Infinite", icon: "diamond", reward: "+3% output", note: "The beginning was only a warm-up." }
  ];
  const RANKS = [
    { at: 0, name: "Dormant", icon: "off" },
    { at: 100, name: "Spark", icon: "star" },
    { at: 1000, name: "Conduit", icon: "network" },
    { at: 10000, name: "Reactor", icon: "cog" },
    { at: 100000, name: "Nova", icon: "badge" },
    { at: 1000000, name: "Singularity", icon: "adjust" },
    { at: 10000000, name: "Infinite", icon: "diamond" }
  ];
  const $ = function (id) { return document.getElementById(id); };
  const defaultState = function () {
    return {
      energy: 0,
      lifetime: 0,
      runEarned: 0,
      cores: 0,
      totalTaps: 0,
      upgrades: { pulse: 0, drone: 0, reactor: 0, void: 0 },
      boostUntil: 0,
      boostReadyAt: 0,
      lastSavedAt: Date.now()
    };
  };
  const validNumber = function (value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? Math.min(n, 1e300) : fallback;
  };
  function loadState() {
    const fresh = defaultState();
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!saved || typeof saved !== "object") return fresh;
      fresh.energy = validNumber(saved.energy, 0);
      fresh.lifetime = validNumber(saved.lifetime, 0);
      fresh.runEarned = validNumber(saved.runEarned, 0);
      fresh.cores = Math.floor(validNumber(saved.cores, 0));
      fresh.totalTaps = Math.floor(validNumber(saved.totalTaps, 0));
      fresh.boostUntil = validNumber(saved.boostUntil, 0);
      fresh.boostReadyAt = validNumber(saved.boostReadyAt, 0);
      fresh.lastSavedAt = validNumber(saved.lastSavedAt, Date.now());
      for (const def of UPGRADE_DEFS) {
        fresh.upgrades[def.id] = Math.floor(validNumber(saved.upgrades && saved.upgrades[def.id], 0));
      }
      return fresh;
    } catch (error) {
      console.warn("Save could not be read. Starting a new game.", error);
      return fresh;
    }
  }

  let state = loadState();
  let activeTab = "upgrades";
  let buyMode = "1";
  let lastTick = Date.now();
  let lastSave = 0;
  const SOUND_KEY = "zero-to-infinite-sound-v1";
  let soundEnabled = readSoundPreference();
  let audioContext = null;
  let toastTimer = null;
  let lastTapSoundAt = 0;

  function readSoundPreference() {
    try { return localStorage.getItem(SOUND_KEY) !== "off"; }
    catch (error) { return true; }
  }
  function updateSoundControl() {
    const button = $("sound-toggle");
    if (!button) return;
    button.classList.toggle("is-muted", !soundEnabled);
    button.setAttribute("aria-pressed", soundEnabled ? "true" : "false");
    button.setAttribute("aria-label", soundEnabled ? "Mute game sounds" : "Turn game sounds on");
    const soundIcon = $("sound-icon");
    if (soundIcon) soundIcon.innerHTML = '<use href="./assets/kenney-icons.svg#icon-' + (soundEnabled ? "sound-on" : "sound-off") + '"></use>';
    $("sound-label").textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
  }
  function prepareAudio() {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioContext) audioContext = new AudioContextClass();
      if (audioContext.state === "suspended") audioContext.resume().catch(function () {});
    } catch (error) {
      // Audio is an optional enhancement; the game remains playable without it.
    }
  }
  function playTone(frequency, duration, delay, volume, waveform, slideTo) {
    if (!soundEnabled) return;
    prepareAudio();
    if (!audioContext) return;
    try {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const startAt = audioContext.currentTime + delay;
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(frequency, startAt);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, startAt + duration);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(volume, startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + duration + 0.025);
      oscillator.onended = function () {
        oscillator.disconnect();
        gain.disconnect();
      };
    } catch (error) {
      // Ignore device-specific audio failures.
    }
  }
  function playNoise(duration, delay, volume, cutoff) {
    if (!soundEnabled) return;
    prepareAudio();
    if (!audioContext) return;
    try {
      const length = Math.max(1, Math.floor(audioContext.sampleRate * duration));
      const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) samples[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = audioContext.createBufferSource();
      const filter = audioContext.createBiquadFilter();
      const gain = audioContext.createGain();
      const startAt = audioContext.currentTime + delay;
      source.buffer = buffer;
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cutoff, startAt);
      gain.gain.setValueAtTime(volume, startAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(audioContext.destination);
      source.start(startAt);
      source.stop(startAt + duration + 0.01);
      source.onended = function () {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    } catch (error) {
      // Audio is optional; the game remains playable if a device rejects the effect.
    }
  }
  function playSound(kind) {
    if (!soundEnabled) return;
    if (kind === "tap") {
      const now = Date.now();
      if (now - lastTapSoundAt < 42) return;
      lastTapSoundAt = now;
      playTone(420 + (state.totalTaps % 6) * 28, 0.075, 0, 0.035, "sine", 620);
      playNoise(0.025, 0, 0.009, 2800);
    } else if (kind === "buy") {
      playTone(610, 0.095, 0, 0.045, "triangle", 760);
      playTone(820, 0.12, 0.075, 0.035, "sine", 980);
      playNoise(0.045, 0, 0.012, 1900);
    } else if (kind === "milestone") {
      playTone(523.25, 0.19, 0, 0.05, "sine", 560);
      playTone(659.25, 0.2, 0.11, 0.045, "sine", 700);
      playTone(783.99, 0.28, 0.22, 0.05, "triangle", 920);
      playNoise(0.09, 0.18, 0.01, 3400);
    } else if (kind === "boost") {
      playTone(240, 0.28, 0, 0.055, "sawtooth", 480);
      playTone(480, 0.32, 0.16, 0.045, "triangle", 960);
      playNoise(0.16, 0.1, 0.012, 2400);
    } else if (kind === "ascend") {
      playTone(392, 0.42, 0, 0.045, "sine", 440);
      playTone(523.25, 0.44, 0.12, 0.045, "sine", 587);
      playTone(783.99, 0.62, 0.24, 0.05, "triangle", 1046);
    } else if (kind === "toggle") {
      playTone(660, 0.09, 0, 0.025, "sine", 880);
    }
  }
  function showToast(kicker, message) {
    const toast = $("game-toast");
    if (!toast) return;
    $("toast-kicker").textContent = kicker;
    $("toast-message").textContent = message;
    toast.hidden = false;
    toast.classList.remove("is-visible");
    void toast.offsetWidth;
    toast.classList.add("is-visible");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
      toastTimer = window.setTimeout(function () { toast.hidden = true; }, 220);
    }, 2600);
  }
  function pulseCore() {
    const button = $("pulse-button");
    button.classList.remove("is-pulsing");
    void button.offsetWidth;
    button.classList.add("is-pulsing");
    if (typeof navigator.vibrate === "function") navigator.vibrate(8);
    window.setTimeout(function () { button.classList.remove("is-pulsing"); }, 520);
  }

  function format(value) {
    if (!Number.isFinite(value)) return "∞";
    if (value < 0) value = 0;
    if (value < 1000) {
      if (value >= 100) return value.toFixed(0);
      if (value >= 10) return value.toFixed(1).replace(/\.0$/, "");
      return value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
    }
    const suffixes = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
    const group = Math.floor(Math.log10(value) / 3);
    if (group < suffixes.length) {
      const scaled = value / Math.pow(1000, group);
      return scaled.toFixed(scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2).replace(/\.0+$/, "") + suffixes[group];
    }
    return value.toExponential(2);
  }
  function exact(value) {
    if (!Number.isFinite(value)) return "∞";
    return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  function unlockedMilestones() {
    return MILESTONES.reduce(function (count, item) { return count + (state.lifetime >= item.at ? 1 : 0); }, 0);
  }
  function powerMultiplier() {
    return 1 + state.cores * 0.25 + unlockedMilestones() * 0.03;
  }
  function boostMultiplier() {
    return Date.now() < state.boostUntil ? 2 : 1;
  }
  function tapPower() {
    return (1 + state.upgrades.pulse) * powerMultiplier() * boostMultiplier();
  }
  function baseIncome() {
    let income = 0;
    for (const def of UPGRADE_DEFS) {
      if (def.effect === "idle") income += state.upgrades[def.id] * def.amount;
    }
    return income;
  }
  function incomePerSecond() {
    return baseIncome() * powerMultiplier() * boostMultiplier();
  }
  function earn(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const previousLifetime = state.lifetime;
    state.energy = Math.min(1e300, state.energy + amount);
    state.lifetime = Math.min(1e300, state.lifetime + amount);
    state.runEarned = Math.min(1e300, state.runEarned + amount);
    const unlockedNow = MILESTONES.filter(function (item) {
      return previousLifetime < item.at && state.lifetime >= item.at;
    });
    if (unlockedNow.length) {
      playSound("milestone");
      showToast("MILESTONE UNLOCKED", unlockedNow.length === 1
        ? unlockedNow[0].name + " · " + unlockedNow[0].reward
        : unlockedNow.length + " milestones unlocked · +" + (unlockedNow.length * 3) + "% output");
    }
  }
  function getCost(def, owned) {
    return Math.max(1, Math.floor(def.baseCost * Math.pow(def.growth, owned)));
  }
  function getBundle(def, mode) {
    const target = mode === "max" ? 5000 : Number(mode);
    let quantity = 0;
    let totalCost = 0;
    let nextCost = getCost(def, state.upgrades[def.id]);
    while (quantity < target && state.energy - totalCost >= nextCost) {
      totalCost += nextCost;
      quantity += 1;
      nextCost = getCost(def, state.upgrades[def.id] + quantity);
    }
    return { quantity: quantity, cost: totalCost, nextCost: getCost(def, state.upgrades[def.id] + quantity) };
  }
  function rankInfo() {
    let index = 0;
    for (let i = 0; i < RANKS.length; i += 1) {
      if (state.lifetime >= RANKS[i].at) index = i;
    }
    const current = RANKS[index];
    const next = RANKS[index + 1] || null;
    const previousAt = current.at;
    const percent = next ? Math.max(0, Math.min(100, ((state.lifetime - previousAt) / (next.at - previousAt)) * 100)) : 100;
    return { current: current, next: next, percent: percent, remaining: next ? Math.max(0, next.at - state.lifetime) : 0 };
  }
  function addFloat(amount, event) {
    const layer = $("float-layer");
    const stage = $("core-stage");
    if (!layer || !stage) return;
    const rect = stage.getBoundingClientRect();
    const x = event && event.clientX ? event.clientX - rect.left : rect.width / 2;
    const y = event && event.clientY ? event.clientY - rect.top : rect.height / 2;
    const node = document.createElement("span");
    node.className = "float-number";
    node.textContent = "+" + format(amount);
    node.style.left = Math.max(12, Math.min(rect.width - 12, x)) + "px";
    node.style.top = Math.max(22, Math.min(rect.height - 20, y)) + "px";
    layer.appendChild(node);
    window.setTimeout(function () { node.remove(); }, 900);
  }
  function tap(event) {
    prepareAudio();
    const amount = tapPower();
    earn(amount);
    state.totalTaps += 1;
    playSound("tap");
    pulseCore();
    addFloat(amount, event);
    updateHud();
    refreshCurrentTab();
  }

  function renderUpgrades() {
    let html = '<p class="tab-intro">Improve your taps or build machines that generate energy automatically. Better machines cost more each time you buy them.</p>';
    html += '<div class="buy-modes" aria-label="Purchase amount">';
    html += '<button class="mode-button ' + (buyMode === "1" ? "is-active" : "") + '" type="button" data-mode="1">×1</button>';
    html += '<button class="mode-button ' + (buyMode === "10" ? "is-active" : "") + '" type="button" data-mode="10">×10</button>';
    html += '<button class="mode-button ' + (buyMode === "max" ? "is-active" : "") + '" type="button" data-mode="max">MAX</button>';
    html += '</div><div class="upgrade-list">';
    for (const def of UPGRADE_DEFS) {
      html += '<article class="upgrade-card">';
      html += '<div class="upgrade-icon" aria-hidden="true"><svg><use href="./assets/kenney-icons.svg#icon-' + def.icon + '"></use></svg></div>';
      html += '<div class="upgrade-info"><div class="upgrade-name-row"><span class="upgrade-name">' + def.name + '</span><span class="upgrade-level" id="level-' + def.id + '">Lv. ' + state.upgrades[def.id] + '</span></div>';
      html += '<div class="upgrade-desc">' + def.description + '</div></div>';
      html += '<button class="buy-button" id="buy-' + def.id + '" type="button" data-buy="' + def.id + '"><span class="buy-label" id="buy-label-' + def.id + '">Buy</span><span class="buy-price" id="buy-price-' + def.id + '"></span></button>';
      html += '</article>';
    }
    html += '</div><div class="section-divider"></div><p class="tab-intro">Tip: Overdrive doubles both tap power and machine output for a short burst.</p>';
    return html;
  }
  function renderMilestones() {
    const unlocked = unlockedMilestones();
    const next = MILESTONES.find(function (item) { return state.lifetime < item.at; });
    const previousAt = unlocked > 0 ? MILESTONES[unlocked - 1].at : 0;
    const progress = next ? Math.max(0, Math.min(100, ((state.lifetime - previousAt) / (next.at - previousAt)) * 100)) : 100;
    let html = '<div class="milestone-summary"><span class="summary-label">MILESTONES UNLOCKED</span><strong class="summary-value">' + unlocked + ' / ' + MILESTONES.length + '</strong>';
    html += '<span class="summary-note">' + (next ? format(next.at - state.lifetime) + ' lifetime energy until ' + next.name + '.' : "Every milestone discovered. Your core is truly infinite.") + '</span>';
    html += '<div class="rank-progress-track" style="margin-top:12px"><div class="rank-progress-fill" style="width:' + progress + '%"></div></div></div>';
    html += '<div class="milestone-list">';
    for (const item of MILESTONES) {
      const done = state.lifetime >= item.at;
      html += '<div class="milestone-row ' + (done ? "is-unlocked" : "") + '"><div class="milestone-icon" aria-hidden="true"><svg><use href="./assets/kenney-icons.svg#icon-' + item.icon + '"></use></svg></div>';
      html += '<div><div class="milestone-name">' + item.name + '</div><div class="milestone-desc">' + item.note + ' · ' + format(item.at) + ' energy</div></div>';
      html += '<span class="milestone-reward">' + item.reward + '</span></div>';
    }
    html += '</div><p class="tab-intro" style="margin-top:13px">Each unlocked milestone permanently increases all energy production by 3%.</p>';
    return html;
  }
  function previewCores() {
    return Math.max(1, Math.floor(Math.sqrt(state.runEarned / ASCEND_REQUIREMENT)));
  }
  function renderAscend() {
    const ready = state.runEarned >= ASCEND_REQUIREMENT;
    const gain = previewCores();
    let html = '<div class="ascend-summary"><div class="shard-art" aria-hidden="true"><img src="./assets/kenney/gem-blue.png" alt=""></div><span class="summary-label">THE NEXT EVOLUTION</span>';
    html += '<strong class="summary-value">Turn progress into power.</strong>';
    html += '<span class="summary-note">Ascension resets your current energy and purchased upgrades, but Core Shards permanently increase all output. Your lifetime milestones stay unlocked.</span></div>';
    html += '<div class="ascend-stats"><div class="ascend-stat"><span>CORE SHARDS OWNED</span><strong>' + format(state.cores) + '</strong></div>';
    html += '<div class="ascend-stat"><span>PERMANENT MULTIPLIER</span><strong>' + powerMultiplier().toFixed(2) + '×</strong></div>';
    html += '<div class="ascend-stat"><span>THIS RUN EARNED</span><strong>' + format(state.runEarned) + '</strong></div>';
    html += '<div class="ascend-stat"><span>SHARDS ON ASCENSION</span><strong>' + (ready ? "+" + format(gain) : "—") + '</strong></div></div>';
    html += '<button class="primary-button" id="ascend-button" type="button" ' + (ready ? "" : "disabled") + '>ASCEND ' + (ready ? "· GAIN " + format(gain) + " SHARDS" : "· NOT READY") + '</button>';
    html += '<p class="requirement-note">' + (ready ? "Your next run will start stronger." : "Earn " + format(Math.max(0, ASCEND_REQUIREMENT - state.runEarned)) + " more energy this run to unlock ascension. The first shard is waiting at 25K.") + '</p>';
    return html;
  }
  function renderTab() {
    const content = $("tab-content");
    if (!content) return;
    if (activeTab === "upgrades") content.innerHTML = renderUpgrades();
    if (activeTab === "milestones") content.innerHTML = renderMilestones();
    if (activeTab === "ascend") content.innerHTML = renderAscend();
    refreshCurrentTab();
  }
  function refreshUpgradeButtons() {
    for (const def of UPGRADE_DEFS) {
      const button = $("buy-" + def.id);
      if (!button) continue;
      const bundle = getBundle(def, buyMode);
      button.disabled = bundle.quantity === 0;
      const label = $("buy-label-" + def.id);
      const price = $("buy-price-" + def.id);
      const level = $("level-" + def.id);
      if (label) label.textContent = bundle.quantity ? "Buy ×" + bundle.quantity : "Need " + format(bundle.nextCost);
      if (price) price.textContent = bundle.quantity ? format(bundle.cost) + " energy" : "not enough energy";
      if (level) level.textContent = "Lv. " + state.upgrades[def.id];
    }
    document.querySelectorAll("[data-mode]").forEach(function (button) {
      button.classList.toggle("is-active", button.dataset.mode === buyMode);
    });
  }
  function refreshAscend() {
    const button = $("ascend-button");
    if (!button) return;
    const ready = state.runEarned >= ASCEND_REQUIREMENT;
    const gain = previewCores();
    button.disabled = !ready;
    button.textContent = ready ? "ASCEND · GAIN " + format(gain) + " SHARDS" : "ASCEND · NOT READY";
    const stats = document.querySelectorAll(".ascend-stat strong");
    if (stats.length === 4) {
      stats[0].textContent = format(state.cores);
      stats[1].textContent = powerMultiplier().toFixed(2) + "×";
      stats[2].textContent = format(state.runEarned);
      stats[3].textContent = ready ? "+" + format(gain) : "—";
    }
    const note = document.querySelector(".requirement-note");
    if (note) note.textContent = ready ? "Your next run will start stronger." : "Earn " + format(Math.max(0, ASCEND_REQUIREMENT - state.runEarned)) + " more energy this run to unlock ascension. The first shard is waiting at 25K.";
  }
  function refreshCurrentTab() {
    if (activeTab === "upgrades") refreshUpgradeButtons();
    if (activeTab === "ascend") refreshAscend();
  }
  function setTab(tab) {
    if (!["upgrades", "milestones", "ascend"].includes(tab)) return;
    activeTab = tab;
    setMobileScreen(tab);
    document.querySelectorAll("[data-tab]").forEach(function (button) {
      const selected = button.dataset.tab === tab;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-selected", selected ? "true" : "false");
    });
    renderTab();
  }
  function setMobileScreen(screen) {
    if (!["play", "upgrades", "milestones", "ascend"].includes(screen)) return;
    document.body.dataset.mobileView = screen;
    document.querySelectorAll("[data-mobile-view]").forEach(function (button) {
      if (button.dataset.mobileView === screen) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
  }
  function buyUpgrade(id) {
    const def = UPGRADE_DEFS.find(function (item) { return item.id === id; });
    if (!def) return;
    const bundle = getBundle(def, buyMode);
    if (bundle.quantity < 1 || bundle.cost > state.energy) return;
    prepareAudio();
    state.energy -= bundle.cost;
    state.upgrades[id] += bundle.quantity;
    playSound("buy");
    showToast("UPGRADE PURCHASED", def.name + " · +" + bundle.quantity + " level" + (bundle.quantity === 1 ? "" : "s"));
    saveState();
    updateHud();
    refreshCurrentTab();
  }
  function ascend() {
    if (state.runEarned < ASCEND_REQUIREMENT) return;
    const gain = previewCores();
    const message = "Ascend now for " + gain + " Core Shard" + (gain === 1 ? "" : "s") + "?\\n\\nYour current energy and upgrades will reset. Lifetime milestones and existing shards stay.";
    if (!window.confirm(message)) return;
    prepareAudio();
    playSound("ascend");
    showToast("ASCENSION COMPLETE", "+" + format(gain) + " Core Shards · " + (1 + (state.cores + gain) * 0.25).toFixed(2) + "× base power");
    state.cores += gain;
    state.energy = 0;
    state.runEarned = 0;
    state.upgrades = { pulse: 0, drone: 0, reactor: 0, void: 0 };
    state.boostUntil = 0;
    saveState();
    updateHud();
    renderTab();
  }
  function activateBoost() {
    const now = Date.now();
    if (now < state.boostReadyAt || now < state.boostUntil) return;
    prepareAudio();
    playSound("boost");
    showToast("OVERDRIVE ONLINE", "All energy production doubled for 30 seconds.");
    state.boostUntil = now + 30000;
    state.boostReadyAt = now + 300000;
    saveState();
    updateHud();
  }
  function formatTime(ms) {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return minutes > 0 ? minutes + ":" + String(rest).padStart(2, "0") : rest + "s";
  }
  function updateBoost() {
    const button = $("overdrive-button");
    const label = $("overdrive-label");
    const sub = $("overdrive-sub");
    if (!button || !label || !sub) return;
    const now = Date.now();
    if (now < state.boostUntil) {
      label.textContent = "OVERDRIVE ACTIVE · " + formatTime(state.boostUntil - now);
      sub.textContent = "Output doubled";
      button.disabled = true;
    } else if (now < state.boostReadyAt) {
      label.textContent = "OVERDRIVE RECHARGING";
      sub.textContent = "Ready in " + formatTime(state.boostReadyAt - now);
      button.disabled = true;
    } else {
      label.textContent = "ACTIVATE OVERDRIVE";
      sub.textContent = "2× output for 30 seconds";
      button.disabled = false;
    }
  }
  function updateHud() {
    $("energy-value").textContent = format(state.energy);
    $("rate-value").textContent = format(incomePerSecond());
    $("tap-value").textContent = format(tapPower());
    $("lifetime-value").textContent = format(state.lifetime);
    $("core-count").textContent = format(state.cores);
    $("multiplier-label").textContent = powerMultiplier().toFixed(2) + "× total output";
    const info = rankInfo();
    $("rank-name").textContent = info.current.name;
    const rankIcon = $("rank-icon-use");
    if (rankIcon) rankIcon.setAttribute("href", "./assets/kenney-icons.svg#icon-" + info.current.icon);
    $("rank-next-label").textContent = info.next ? "NEXT: " + info.next.name.toUpperCase() : "MAX CLASS";
    $("rank-progress-fill").style.width = info.percent + "%";
    $("rank-progress").setAttribute("aria-valuenow", String(Math.round(info.percent)));
    $("rank-progress-label").textContent = info.next ? format(state.lifetime) + " / " + format(info.next.at) + " lifetime energy" : "All classes reached";
    $("rank-bonus-label").textContent = "+" + Math.round(unlockedMilestones() * 3) + "% milestone boost";
    updateBoost();
    refreshCurrentTab();
  }
  function saveState() {
    state.lastSavedAt = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      lastSave = Date.now();
      const indicator = $("save-status");
      if (indicator) indicator.innerHTML = '<svg class="save-icon" aria-hidden="true"><use href="./assets/kenney-icons.svg#icon-save"></use></svg><span class="save-dot"></span><span>SAVED LOCALLY</span>';
    } catch (error) {
      console.warn("Could not save game progress.", error);
      const indicator = $("save-status");
      if (indicator) indicator.textContent = "SAVE UNAVAILABLE";
    }
  }
  function collectAwayEarnings() {
    const now = Date.now();
    const seconds = Math.min(MAX_OFFLINE_SECONDS, Math.max(0, (now - state.lastSavedAt) / 1000));
    const gained = incomePerSecond() / boostMultiplier() * seconds;
    if (gained > 0) {
      earn(gained);
      const note = $("offline-note");
      note.hidden = false;
      note.textContent = "Welcome back. Your machines generated " + format(gained) + " energy while you were away (" + formatTime(seconds * 1000) + ").";
    }
    state.lastSavedAt = now;
    lastTick = now;
    saveState();
    updateHud();
  }

  $("sound-toggle").addEventListener("click", function () {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem(SOUND_KEY, soundEnabled ? "on" : "off"); } catch (error) {}
    updateSoundControl();
    if (soundEnabled) {
      prepareAudio();
      playSound("toggle");
    }
  });
  $("pulse-button").addEventListener("click", tap);
  $("overdrive-button").addEventListener("click", activateBoost);
  $("tab-content").addEventListener("click", function (event) {
    const modeButton = event.target.closest("[data-mode]");
    if (modeButton) {
      buyMode = modeButton.dataset.mode;
      refreshUpgradeButtons();
      return;
    }
    const buyButton = event.target.closest("[data-buy]");
    if (buyButton) {
      buyUpgrade(buyButton.dataset.buy);
      return;
    }
    if (event.target.closest("#ascend-button")) ascend();
  });
  document.querySelectorAll("[data-tab]").forEach(function (button) {
    button.addEventListener("click", function () { setTab(button.dataset.tab); });
  });
  document.querySelectorAll("[data-mobile-view]").forEach(function (button) {
    button.addEventListener("click", function () {
      const view = button.dataset.mobileView;
      if (view === "play") setMobileScreen(view);
      else setTab(view);
    });
  });
  document.querySelectorAll("[data-open-tab]").forEach(function (button) {
    button.addEventListener("click", function () { setTab(button.dataset.openTab); $("tab-content").scrollIntoView({ behavior: "smooth", block: "nearest" }); });
  });
  $("reset-button").addEventListener("click", function () {
    if (!window.confirm("Delete all Zero to Infinite progress and start over? This cannot be undone.")) return;
    state = defaultState();
    saveState();
    $("offline-note").hidden = true;
    renderTab();
    updateHud();
  });

  updateSoundControl();

  // Apply capped idle income earned since the previous save.
  const awaySeconds = Math.min(MAX_OFFLINE_SECONDS, Math.max(0, (Date.now() - state.lastSavedAt) / 1000));
  const awayGain = incomePerSecond() / boostMultiplier() * awaySeconds;
  if (awayGain > 0) {
    earn(awayGain);
    $("offline-note").hidden = false;
    $("offline-note").textContent = "Welcome back. Your machines generated " + format(awayGain) + " energy while you were away (" + formatTime(awaySeconds * 1000) + ").";
  }
  state.lastSavedAt = Date.now();
  renderTab();
  updateHud();
  saveState();

  window.setInterval(function () {
    const now = Date.now();
    if (document.hidden) {
      lastTick = now;
      return;
    }
    const elapsed = Math.max(0, Math.min(5, (now - lastTick) / 1000));
    lastTick = now;
    const income = incomePerSecond() * elapsed;
    if (income > 0) earn(income);
    updateHud();
    if (now - lastSave >= 2000) saveState();
  }, 250);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      saveState();
    } else {
      collectAwayEarnings();
    }
  });
  window.addEventListener("pagehide", saveState);
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function (error) { console.info("Offline app install is unavailable in this browser.", error); });
    });
  }
})();