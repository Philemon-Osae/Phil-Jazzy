"use strict";
document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. MOBILE NAV */
  const menuToggle = $("#menuToggle");
  const navLinks = $("#navLinks");
  if (menuToggle && navLinks) {
    const closeMenu = () => {
      navLinks.classList.remove("open");
      menuToggle.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation menu");
      document.body.classList.remove("menu-open");
    };
    menuToggle.addEventListener("click", () => {
      const isOpen = !navLinks.classList.contains("open");
      navLinks.classList.toggle("open", isOpen);
      menuToggle.classList.toggle("active", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
      document.body.classList.toggle("menu-open", isOpen);
    });
    $$("a", navLinks).forEach(link => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
    document.addEventListener("click", e => {
      if (navLinks.classList.contains("open") && !navLinks.contains(e.target) && !menuToggle.contains(e.target)) closeMenu();
    });
    window.addEventListener("resize", () => { if (window.innerWidth > 760) closeMenu(); });
  }

  /* 2. HERO TAGLINE */
  const rotatingTag = $("#rotatingTag");
  if (rotatingTag) {
    const phrases = ["Pocket & Feel", "Serve The Song", "Code by Day, Drum by Night", "Accra's Steady Groove"];
    let phraseIndex = 0, characterIndex = phrases[0].length, deleting = false;
    if (!prefersReducedMotion) {
      const typeTagline = () => {
        const currentPhrase = phrases[phraseIndex];
        if (!deleting) {
          characterIndex++;
          rotatingTag.textContent = currentPhrase.substring(0, characterIndex);
          if (characterIndex >= currentPhrase.length) { deleting = true; setTimeout(typeTagline, 1800); return; }
        } else {
          characterIndex--;
          rotatingTag.textContent = currentPhrase.substring(0, characterIndex);
          if (characterIndex <= 0) { deleting = false; phraseIndex = (phraseIndex + 1) % phrases.length; }
        }
        setTimeout(typeTagline, deleting ? 45 : 85);
      };
      setTimeout(typeTagline, 1800);
    }
  }

  /* 3. SCROLL PROGRESS + BACK TO TOP */
  const progress = $("#progress");
  const toTop = $("#toTop");
  const updateScrollUI = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const percentage = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    if (progress) progress.style.width = `${percentage}%`;
    if (toTop) toTop.classList.toggle("show", scrollTop > 450);
  };
  window.addEventListener("scroll", updateScrollUI, { passive: true });
  updateScrollUI();
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" }));

  /* 4. CARD REVEAL */
  const cards = $$(".card");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const cardObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add("visible"); cardObserver.unobserve(entry.target); } });
    }, { threshold: 0.12 });
    cards.forEach(card => cardObserver.observe(card));
  } else cards.forEach(card => card.classList.add("visible"));

  /* 5. ACTIVE NAV */
  const sections = $$("main section[id]");
  const navigationLinks = $$("#navLinks a[href^='#']");
  if ("IntersectionObserver" in window && sections.length) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navigationLinks.forEach(link => link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`));
      });
    }, { rootMargin: "-30% 0px -60% 0px", threshold: 0 });
    sections.forEach(s => sectionObserver.observe(s));
  }

  /* 6. AUDIO ENGINE */
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioContext = null, masterGain = null;
  function initializeAudio() {
    if (!AudioContextClass) { alert("Your browser does not support the audio features."); return false; }
    if (!audioContext) {
      audioContext = new AudioContextClass();
      masterGain = audioContext.createGain(); masterGain.gain.value = 0.7;
      const compressor = audioContext.createDynamicsCompressor();
      compressor.threshold.value = -18; compressor.knee.value = 20; compressor.ratio.value = 4; compressor.attack.value = 0.003; compressor.release.value = 0.25;
      masterGain.connect(compressor); compressor.connect(audioContext.destination);
    }
    if (audioContext.state === "suspended") audioContext.resume();
    return true;
  }
  function getAudio() { if (!initializeAudio()) return null; return audioContext; }
  function getOutput() { if (!initializeAudio()) return null; return masterGain; }

  /* 7. DRUM SOUNDS */
  function createNoise(duration = 0.2) {
    const context = getAudio(); if (!context) return null;
    const bufferSize = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource(); source.buffer = buffer; return source;
  }
  function playKick() {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    const o = context.createOscillator(), g = context.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(150, context.currentTime); o.frequency.exponentialRampToValueAtTime(42, context.currentTime + 0.22);
    g.gain.setValueAtTime(0.95, context.currentTime); g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.28);
    o.connect(g); g.connect(output); o.start(); o.stop(context.currentTime + 0.3);
  }
  function playSnare() {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    const noise = createNoise(0.22); if (!noise) return;
    const filter = context.createBiquadFilter(), ng = context.createGain();
    filter.type = "highpass"; filter.frequency.value = 1200;
    ng.gain.setValueAtTime(0.75, context.currentTime); ng.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.2);
    noise.connect(filter); filter.connect(ng); ng.connect(output);
    const o = context.createOscillator(), tg = context.createGain();
    o.type = "triangle"; o.frequency.value = 180;
    tg.gain.setValueAtTime(0.35, context.currentTime); tg.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
    o.connect(tg); tg.connect(output); noise.start(); noise.stop(context.currentTime + 0.22); o.start(); o.stop(context.currentTime + 0.13);
  }
  function playHiHat() {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    const noise = createNoise(0.12); if (!noise) return;
    const filter = context.createBiquadFilter(), g = context.createGain();
    filter.type = "highpass"; filter.frequency.value = 7500;
    g.gain.setValueAtTime(0.3, context.currentTime); g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.09);
    noise.connect(filter); filter.connect(g); g.connect(output); noise.start(); noise.stop(context.currentTime + 0.12);
  }
  function playTom() {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    const o = context.createOscillator(), g = context.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(180, context.currentTime); o.frequency.exponentialRampToValueAtTime(75, context.currentTime + 0.3);
    g.gain.setValueAtTime(0.65, context.currentTime); g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.35);
    o.connect(g); g.connect(output); o.start(); o.stop(context.currentTime + 0.36);
  }
  function playRide() {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    const noise = createNoise(0.7); if (!noise) return;
    const filter = context.createBiquadFilter(), g = context.createGain();
    filter.type = "highpass"; filter.frequency.value = 4500;
    g.gain.setValueAtTime(0.28, context.currentTime); g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.65);
    noise.connect(filter); filter.connect(g); g.connect(output); noise.start(); noise.stop(context.currentTime + 0.7);
  }
  function playCrash() {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    const noise = createNoise(1.5); if (!noise) return;
    const filter = context.createBiquadFilter(), g = context.createGain();
    filter.type = "highpass"; filter.frequency.value = 3000;
    g.gain.setValueAtTime(0.42, context.currentTime); g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 1.4);
    noise.connect(filter); filter.connect(g); g.connect(output); noise.start(); noise.stop(context.currentTime + 1.5);
  }
  function playClap() {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    const noise = createNoise(0.2); if (!noise) return;
    const filter = context.createBiquadFilter(), g = context.createGain();
    filter.type = "bandpass"; filter.frequency.value = 1800;
    g.gain.setValueAtTime(0.6, context.currentTime);
    [0.015, 0.045, 0.075].forEach((delay, index) => {
      g.gain.setValueAtTime(0.6 - index * 0.12, context.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + delay + 0.04);
    });
    noise.connect(filter); filter.connect(g); g.connect(output); noise.start(); noise.stop(context.currentTime + 0.2);
  }
  function playCowbell() {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    [540, 800].forEach((frequency, index) => {
      const o = context.createOscillator(), g = context.createGain();
      o.type = "square"; o.frequency.value = frequency;
      g.gain.setValueAtTime(0.18, context.currentTime); g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.25);
      o.connect(g); g.connect(output); o.start(context.currentTime + index * 0.002); o.stop(context.currentTime + 0.26);
    });
  }
  function playRimshot() {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    const o = context.createOscillator(), g = context.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(900, context.currentTime); o.frequency.exponentialRampToValueAtTime(250, context.currentTime + 0.07);
    g.gain.setValueAtTime(0.45, context.currentTime); g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.09);
    o.connect(g); g.connect(output); o.start(); o.stop(context.currentTime + 0.1);
  }

  /* 8. DRUM PAD CONTROLS */
  const drumSounds = { kick: playKick, snare: playSnare, hihat: playHiHat, tom: playTom, ride: playRide, crash: playCrash, clap: playClap, cowbell: playCowbell, rimshot: playRimshot };
  const drumPads = $$(".pad");
  function triggerDrum(pad) {
    if (!pad) return;
    const sound = drumSounds[pad.dataset.sound]; if (!sound) return;
    sound(); pad.classList.remove("hit"); void pad.offsetWidth; pad.classList.add("hit");
    setTimeout(() => pad.classList.remove("hit"), 130);
  }
  drumPads.forEach(pad => pad.addEventListener("pointerdown", e => { e.preventDefault(); triggerDrum(pad); }));
  document.addEventListener("keydown", e => {
    if (e.repeat) return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    const pad = drumPads.find(item => item.dataset.key === e.key.toLowerCase());
    if (pad) { e.preventDefault(); triggerDrum(pad); }
  });

  /* 9. WORSHIP PAD */
  let chordMode = "major", currentTone = "warm", activeWorshipPad = null, activeVoices = [];
  const majorBtn = $("#majorBtn"), minorBtn = $("#minorBtn"), toneButtons = $$(".tone-btn"), worshipPads = $$(".wpad");
  const toneSettings = {
    warm: { wave: "sine", volume: 0.12, filter: 1100, detune: 2, attack: 0.7, release: 0.9 },
    bright: { wave: "triangle", volume: 0.085, filter: 2600, detune: 1, attack: 0.3, release: 0.7 },
    strings: { wave: "sawtooth", volume: 0.045, filter: 1800, detune: 5, attack: 0.9, release: 1.1 },
    airy: { wave: "sine", volume: 0.1, filter: 3200, detune: 7, attack: 1.1, release: 1.2 }
  };
  function stopWorshipPad() {
    if (!audioContext) return;
    const now = audioContext.currentTime;
    activeVoices.forEach(voice => {
      try { voice.gain.gain.cancelScheduledValues(now); voice.gain.gain.setTargetAtTime(0, now, 0.12); voice.oscillator.stop(now + 0.5); } catch (_) {}
    });
    activeVoices = []; worshipPads.forEach(p => p.classList.remove("playing")); activeWorshipPad = null;
  }
  function startWorshipChord(pad) {
    const context = getAudio(), output = getOutput(); if (!context || !output) return;
    const rootFrequency = Number(pad.dataset.freq); if (!Number.isFinite(rootFrequency) || rootFrequency <= 0) return;
    const settings = toneSettings[currentTone];
    const intervals = chordMode === "major" ? [1, 1.259921, 1.498307] : [1, 1.189207, 1.498307];
    const now = context.currentTime;
    intervals.forEach((interval, index) => {
      const o = context.createOscillator(), g = context.createGain(), f = context.createBiquadFilter();
      o.type = settings.wave; o.frequency.value = rootFrequency * interval; o.detune.value = settings.detune * (index - 1);
      f.type = "lowpass"; f.frequency.value = settings.filter;
      const v = settings.volume / (index === 0 ? 1 : 1.5);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(v, now + settings.attack);
      o.connect(f); f.connect(g); g.connect(output); o.start(now);
      activeVoices.push({ oscillator: o, gain: g });
    });
    activeWorshipPad = pad; pad.classList.add("playing");
  }
  worshipPads.forEach(pad => pad.addEventListener("click", () => {
    if (activeWorshipPad === pad) { stopWorshipPad(); return; }
    stopWorshipPad(); startWorshipChord(pad);
  }));
  function setChordMode(mode) {
    chordMode = mode;
    if (majorBtn) { majorBtn.classList.toggle("active", mode === "major"); majorBtn.setAttribute("aria-pressed", String(mode === "major")); }
    if (minorBtn) { minorBtn.classList.toggle("active", mode === "minor"); minorBtn.setAttribute("aria-pressed", String(mode === "minor")); }
    stopWorshipPad();
  }
  if (majorBtn) majorBtn.addEventListener("click", () => setChordMode("major"));
  if (minorBtn) minorBtn.addEventListener("click", () => setChordMode("minor"));
  toneButtons.forEach(button => button.addEventListener("click", () => {
    const t = button.dataset.tone; if (!toneSettings[t]) return;
    currentTone = t; toneButtons.forEach(i => i.classList.toggle("active", i === button)); stopWorshipPad();
  }));

  /* 10. BOOKING ASSISTANT */
  const assistantButton = $("#pj-ai-btn"), assistantBox = $("#pj-ai-box"), assistantClose = $("#pj-ai-close"), assistantMessages = $("#pj-ai-messages"), assistantInput = $("#pj-ai-text"), assistantSend = $("#pj-ai-send");
  const booking = { event: "", date: "", location: "", details: "" };
  let bookingStep = 0, assistantStarted = false;
  const whatsappNumber = "233206834470";
  function openAssistant() {
    if (!assistantBox || !assistantButton) return;
    assistantBox.classList.add("open"); assistantBox.setAttribute("aria-hidden", "false"); assistantButton.setAttribute("aria-expanded", "true");
    if (!assistantStarted) {
      assistantStarted = true;
      addBotMessage("Hello! Welcome to Phil Jazzy's booking assistant.");
      addBotMessage("I can help collect your event details so you can send a booking enquiry directly to Phil.");
      showQuickOptions(["Church Program", "Wedding / Event", "Studio Recording", "Concert / Live Show", "Other"]);
    }
    setTimeout(() => { if (assistantInput) assistantInput.focus(); }, 200);
  }
  function closeAssistant() {
    if (!assistantBox || !assistantButton) return;
    assistantBox.classList.remove("open"); assistantBox.setAttribute("aria-hidden", "true"); assistantButton.setAttribute("aria-expanded", "false");
  }
  function addMessage(message, type = "bot") {
    if (!assistantMessages) return null;
    const el = document.createElement("div"); el.className = `pj-msg ${type === "user" ? "pj-user" : "pj-bot"}`; el.textContent = message;
    assistantMessages.appendChild(el); assistantMessages.scrollTop = assistantMessages.scrollHeight; return el;
  }
  function addBotMessage(m) { return addMessage(m, "bot"); }
  function addUserMessage(m) { return addMessage(m, "user"); }
  function showQuickOptions(options) {
    if (!assistantMessages) return;
    const container = document.createElement("div"); container.className = "pj-quick";
    options.forEach(option => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = option;
      b.addEventListener("click", () => { container.remove(); handleAssistantMessage(option); });
      container.appendChild(b);
    });
    assistantMessages.appendChild(container); assistantMessages.scrollTop = assistantMessages.scrollHeight;
  }
  function showWhatsAppLink() {
    if (!assistantMessages) return;
    const message = ["Hello Phil Jazzy, I would like to make a booking enquiry.", "", `Event: ${booking.event}`, `Date: ${booking.date}`, `Location: ${booking.location}`, `Additional details: ${booking.details || "Not provided"}`, "", "Please let me know your availability and booking details."].join("\n");
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    const link = document.createElement("a"); link.className = "pj-wa-link"; link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Continue to WhatsApp ↗";
    assistantMessages.appendChild(link); assistantMessages.scrollTop = assistantMessages.scrollHeight;
  }
  function restartBooking() {
    booking.event = ""; booking.date = ""; booking.location = ""; booking.details = ""; bookingStep = 0;
    addBotMessage("No problem. Let's start again. What kind of event are you planning?");
    showQuickOptions(["Church Program", "Wedding / Event", "Studio Recording", "Concert / Live Show", "Other"]);
  }
  function handleAssistantMessage(rawMessage) {
    const message = rawMessage.trim(); if (!message) return;
    addUserMessage(message);
    const normalized = message.toLowerCase();
    if (normalized === "restart" || normalized === "start again") { restartBooking(); return; }
    if (bookingStep === 0) { booking.event = message; bookingStep = 1; addBotMessage("Great! What date is the event? You can enter the date or say that it is not yet confirmed."); return; }
    if (bookingStep === 1) { booking.date = message; bookingStep = 2; addBotMessage("Where will the event take place? Please include the town or venue."); return; }
    if (bookingStep === 2) { booking.location = message; bookingStep = 3; addBotMessage("Any additional details Phil should know? For example, the event time, type of performance or music requirements. You can also type 'None'."); return; }
    if (bookingStep === 3) {
      booking.details = normalized === "none" ? "None" : message; bookingStep = 4;
      addBotMessage("Thank you! Your booking enquiry is ready. Please continue to WhatsApp to send these details to Phil. He will personally confirm availability and discuss the booking.");
      showWhatsAppLink(); showQuickOptions(["Start again"]); return;
    }
    if (bookingStep === 4) {
      if (normalized.includes("start")) restartBooking();
      else addBotMessage("Your enquiry is ready. Use the WhatsApp link above to send it to Phil, or type 'restart' to prepare another enquiry.");
      return;
    }
  }
  function sendAssistantMessage() {
    if (!assistantInput) return;
    const message = assistantInput.value.trim(); if (!message) return;
    assistantInput.value = ""; handleAssistantMessage(message);
  }
  if (assistantButton) assistantButton.addEventListener("click", () => {
    if (assistantBox && assistantBox.classList.contains("open")) closeAssistant(); else openAssistant();
  });
  if (assistantClose) assistantClose.addEventListener("click", closeAssistant);
  if (assistantSend) assistantSend.addEventListener("click", sendAssistantMessage);
  if (assistantInput) assistantInput.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); sendAssistantMessage(); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && assistantBox?.classList.contains("open")) closeAssistant(); });

  /* 11. WHATSAPP LINKS */
  const whatsappLinks = $$('a[href*="wa.me/"]');
  whatsappLinks.forEach(link => link.addEventListener("click", () => {
    if (typeof window.gtag === "function") window.gtag("event", "whatsapp_booking_click", { event_category: "booking", event_label: link.textContent.trim() });
  }));

  /* 12. REMOTE TRACKING FORM -> WHATSAPP */
  const remoteForm = $("#remoteForm");
  if (remoteForm) {
    remoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const msg = [
        "Hello Phil Jazzy, I want to order a Remote Drum Track.",
        "",
        `Name: ${$("#remoteName").value}`,
        `Song: ${$("#remoteSong").value}`,
        `Track link: ${$("#remoteLink").value}`,
        `Tempo: ${$("#remoteBpm").value || "Not given"} BPM`,
        `Vibe: ${$("#remoteVibe").value}`,
        `Deadline: ${$("#remoteDate").value || "Flexible"}`,
        "",
        "Please send me a quote and deposit details."
      ].join("\n");
      window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank");
    });
  }

  /* 13. METRONOME */
  let metroTimer = null, metroBpm = 92, lastTap = 0, taps = [];
  const metroToggle = $("#metroToggle"), metroBpmInput = $("#metroBpm"), metroLabel = $("#metroBpmLabel"), metroTap = $("#metroTap");
  function metroTick() {
    const ctx = getAudio(); if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "square"; o.frequency.value = 1800;
    g.gain.setValueAtTime(0.2, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    o.connect(g); g.connect(getOutput()); o.start(); o.stop(ctx.currentTime + 0.06);
  }
  if (metroBpmInput) metroBpmInput.addEventListener("input", () => {
    metroBpm = Number(metroBpmInput.value);
    if (metroLabel) metroLabel.textContent = `${metroBpm} BPM`;
    if (metroTimer) { clearInterval(metroTimer); metroTimer = setInterval(metroTick, 60000 / metroBpm); }
  });
  if (metroTap) metroTap.addEventListener("click", () => {
    const now = Date.now();
    if (lastTap && now - lastTap < 2000) {
      taps.push(60000 / (now - lastTap)); if (taps.length > 4) taps.shift();
      metroBpm = Math.round(taps.reduce((a, b) => a + b, 0) / taps.length);
      if (metroBpmInput) metroBpmInput.value = metroBpm;
      if (metroLabel) metroLabel.textContent = `${metroBpm} BPM`;
    }
    lastTap = now;
  });
  if (metroToggle) metroToggle.addEventListener("click", () => {
    if (metroTimer) { clearInterval(metroTimer); metroTimer = null; metroToggle.textContent = "Start Metronome"; }
    else { metroTick(); metroTimer = setInterval(metroTick, 60000 / metroBpm); metroToggle.textContent = "Stop Metronome"; }
  });

  /* 14. GHANA PRAISE LOOP */
  let loopTimer = null, loopStep = 0;
  const loopToggle = $("#loopToggle"), loopStyle = $("#loopStyle");
  function loopTick() {
    const style = loopStyle ? loopStyle.value : "praise";
    const patterns = {
      praise: ["kick", "hihat", "snare", "hihat", "kick", "hihat", "snare", "hihat"],
      worship: ["kick", "hihat", "hihat", "snare", "hihat", "hihat", "kick", "snare"],
      afro: ["kick", "hihat", "kick", "snare", "hihat", "kick", "hihat", "snare"]
    };
    const pat = patterns[style] || patterns.praise;
    const sound = pat[loopStep % 8];
    if (drumSounds[sound]) drumSounds[sound]();
    loopStep++;
  }
  if (loopToggle) loopToggle.addEventListener("click", () => {
    if (loopTimer) { clearInterval(loopTimer); loopTimer = null; loopToggle.textContent = "Play Loop"; }
    else { loopStep = 0; loopTick(); loopTimer = setInterval(loopTick, 320); loopToggle.textContent = "Stop Loop"; }
  });

  document.documentElement.classList.add("js-ready");
  console.log("Phil Jazzy website JavaScript loaded successfully.");
});