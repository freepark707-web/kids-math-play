// ☁️ 단어 비 말하기·타자 게임 (Word Rain — 5세~초1 한·영·베 말하기 & 타자!) v4.4
// Supports:
//  1) Real-time continuous Web SpeechRecognition (Chrome/Edge/Android)
//  2) Universal Cloudflare Whisper STT fallback (iPhone Safari/PWA — 0원 0.4s!)
//  3) Direct Keyboard Typing (초1 한글/영어 타자 연습!)
(() => {
  "use strict";

  const STT_WORKER_URL = "https://proud-brook-b962.freepark707.workers.dev/stt";
  const BEST_KEY = "kids_word_rain_best_v1";

  const SPEEDS = {
    slow: { labelKo: "🐢 느리게", fallSec: 15.0, spawnMs: 3600, maxActive: 3 },
    normal: { labelKo: "🐇 보통", fallSec: 10.5, spawnMs: 2700, maxActive: 4 },
    fast: { labelKo: "🚀 빠르게", fallSec: 7.2, spawnMs: 2100, maxActive: 5 },
  };

  let running = false;
  let lang = "ko";          // ko | en | vi
  let speedKey = "slow";    // slow | normal | fast
  let score = 0;
  let bestScore = 0;
  let lives = 5;
  let hitsForStar = 0;
  let drops = [];           // { id, word, text, el, xPct, yPct, speedPctPerSec }
  let dropSeq = 0;
  let rafId = null;
  let lastTs = 0;
  let spawnTimer = 0;

  // Voice state
  let micActive = false;
  let recognition = null;
  let mediaRec = null;
  let mediaStream = null;
  let recChunks = [];
  let whisperBusy = false;

  const $ = (id) => document.getElementById(id);

  function loadBest() {
    try { bestScore = Number(localStorage.getItem(BEST_KEY) || "0") || 0; } catch (_) {}
  }
  function saveBest() {
    try { localStorage.setItem(BEST_KEY, String(bestScore)); } catch (_) {}
  }

  // Strip Latin/Vietnamese diacritics safely while keeping Korean Hangul intact (NFC)!
  function normText(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .normalize("NFC")
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9가-힣]/g, "");
  }

  function getTargetAliases(w, gLang) {
    const raw = gLang === "en" ? w.en : gLang === "vi" ? w.vi : w.ko;
    const base = normText(raw);
    const aliases = new Set([base]);
    if (gLang === "vi") {
      // Allow omitting classifier "con " or "qua " or "mau " or "xe " (e.g., "sư tử" matches "Con sư tử"!)
      const stripped = normText(raw.replace(/^(con|quả|màu|xe)\s+/i, ""));
      if (stripped.length >= 2) aliases.add(stripped);
    }
    if (gLang === "ko" && w.ko === "빨간색") aliases.add("빨강");
    if (gLang === "ko" && w.ko === "파란색") aliases.add("파랑");
    if (gLang === "ko" && w.ko === "노란색") aliases.add("노랑");
    if (gLang === "ko" && w.ko === "초록색") aliases.add("초록");
    if (gLang === "ko" && w.ko === "강아지") aliases.add("개");
    if (gLang === "ko" && w.ko === "태양") aliases.add("해");
    if (gLang === "en" && w.en === "Airplane") aliases.add("plane");
    if (gLang === "en" && w.en === "Bicycle") aliases.add("bike");
    if (gLang === "en" && w.en === "Mom") aliases.add("mommy");
    if (gLang === "en" && w.en === "Dad") aliases.add("daddy");
    return Array.from(aliases).filter((a) => a.length >= 1);
  }

  function updateHud() {
    if ($("rainScore")) $("rainScore").textContent = String(score);
    if ($("rainBest")) $("rainBest").textContent = String(bestScore);
    if ($("rainLives")) $("rainLives").textContent = "❤️".repeat(Math.max(0, lives)) + "🤍".repeat(Math.max(0, 5 - lives));
  }

  function setHeardText(msg, isHit = false) {
    const el = $("rainHeardText");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("hit", isHit);
  }

  function clearAllDrops() {
    drops.forEach((d) => { if (d.el && d.el.parentNode) d.el.parentNode.removeChild(d.el); });
    drops = [];
  }

  function spawnDrop() {
    const words = (window.KIDS_LEARNING_DATA && window.KIDS_LEARNING_DATA.words) || [];
    if (!words.length) return;
    const cfg = SPEEDS[speedKey] || SPEEDS.slow;
    if (drops.length >= cfg.maxActive) return;

    // Avoid duplicating currently falling words
    const activeIds = new Set(drops.map((d) => d.word.id));
    const pool = words.filter((w) => !activeIds.has(w.id));
    const w = pool[Math.floor(Math.random() * pool.length)] || words[0];

    const sky = $("rainSky");
    if (!sky) return;

    // Pick a non-overlapping horizontal lane (12% ~ 76%)
    const lanes = [10, 32, 54, 72];
    const usedLanes = drops.filter((d) => d.yPct < 28).map((d) => d.lane);
    const freeLanes = lanes.filter((l) => !usedLanes.includes(l));
    const lane = freeLanes.length ? freeLanes[Math.floor(Math.random() * freeLanes.length)] : lanes[Math.floor(Math.random() * lanes.length)];
    const xPct = Math.max(4, Math.min(72, lane + (Math.random() * 6 - 3)));

    const text = lang === "en" ? w.en : lang === "vi" ? w.vi : w.ko;
    const mediaHtml = w.photo
      ? `<img src="${w.photo}" alt="${text}" />`
      : `<span>${w.emoji || "🌟"}</span>`;

    const el = document.createElement("button");
    el.type = "button";
    el.className = "rain-drop";
    el.style.left = `${xPct}%`;
    el.style.top = "-6%";
    el.innerHTML = `<div class="rd-media">${mediaHtml}</div><div class="rd-word">${text}</div>`;
    // Tapping a falling word plays its native pronunciation hint!
    el.addEventListener("click", () => {
      if (typeof window.kidsPlayClip === "function") {
        window.kidsPlayClip(`w_${lang}_${w.id}`);
      }
    });

    sky.appendChild(el);
    drops.push({
      id: ++dropSeq,
      word: w,
      text,
      aliases: getTargetAliases(w, lang),
      el,
      lane,
      xPct,
      yPct: -6,
      speedPctPerSec: 92 / cfg.fallSec,
    });
  }

  function showBurstAt(xPct, yPct, label) {
    const sky = $("rainSky");
    if (!sky) return;
    const b = document.createElement("div");
    b.className = "rain-burst";
    b.style.left = `${xPct + 8}%`;
    b.style.top = `${Math.max(8, yPct)}%`;
    b.textContent = label;
    sky.appendChild(b);
    setTimeout(() => { if (b.parentNode) b.parentNode.removeChild(b); }, 700);
  }

  function popDrop(drop, spokenText) {
    drops = drops.filter((d) => d.id !== drop.id);
    if (drop.el) {
      drop.el.classList.add("popped");
      setTimeout(() => { if (drop.el && drop.el.parentNode) drop.el.parentNode.removeChild(drop.el); }, 280);
    }
    score += 10;
    if (score > bestScore) { bestScore = score; saveBest(); }
    hitsForStar += 1;
    updateHud();
    showBurstAt(drop.xPct, drop.yPct, `💥 ${drop.text}! +10`);
    setHeardText(`🎉 "${spokenText || drop.text}" 정답! 팡!`, true);

    if (typeof window.kidsPlayPop === "function") window.kidsPlayPop(Math.min(10, (score / 10) % 10 + 1));
    if (typeof window.kidsPlayClip === "function") window.kidsPlayClip(`w_${lang}_${drop.word.id}`);

    // Every 3 popped words earns 1 academy star (5 stars -> 3-character Dance Party!)
    if (hitsForStar >= 3) {
      hitsForStar = 0;
      if (typeof window.kidsAwardRainStar === "function") {
        window.kidsAwardRainStar();
      }
    }
  }

  function checkMatchInput(rawInput) {
    if (!running || !rawInput) return false;
    const norm = normText(rawInput);
    if (!norm) return false;

    // Prefer the lowest (closest to ground!) matching drop first
    const sorted = [...drops].sort((a, b) => b.yPct - a.yPct);
    for (const d of sorted) {
      const matched = d.aliases.some((alias) => norm === alias || norm.includes(alias) || (alias.length >= 3 && alias.includes(norm) && norm.length >= 2));
      if (matched) {
        popDrop(d, rawInput.trim());
        return true;
      }
    }
    return false;
  }

  function onMissDrop(drop) {
    drops = drops.filter((d) => d.id !== drop.id);
    if (drop.el && drop.el.parentNode) drop.el.parentNode.removeChild(drop.el);
    lives -= 1;
    updateHud();
    showBurstAt(drop.xPct, 78, `💧 ${drop.text}`);
    if (typeof window.kidsPlayTry === "function") window.kidsPlayTry();

    if (lives <= 0) {
      endGame();
    }
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;

    const cfg = SPEEDS[speedKey] || SPEEDS.slow;
    spawnTimer += dt * 1000;
    if (drops.length === 0 || spawnTimer >= cfg.spawnMs) {
      spawnTimer = 0;
      spawnDrop();
    }

    for (const d of [...drops]) {
      d.yPct += d.speedPctPerSec * dt;
      if (d.el) d.el.style.top = `${d.yPct}%`;
      if (d.yPct >= 82) {
        onMissDrop(d);
      }
    }

    if (running) rafId = requestAnimationFrame(loop);
  }

  function startGame() {
    stopVoice();
    clearAllDrops();
    score = 0;
    lives = 5;
    hitsForStar = 0;
    running = true;
    lastTs = 0;
    spawnTimer = 9999;
    updateHud();

    if ($("rainOverlay")) $("rainOverlay").classList.add("hidden");
    setHeardText(lang === "en" ? "🎤 Tap Mic & say the falling word!" : lang === "vi" ? "🎤 Bấm Mic và đọc to từ đang rơi!" : "🎤 마이크를 켜고 내려오는 단어를 말해보세요!");
    rafId = requestAnimationFrame(loop);
  }

  function endGame() {
    running = false;
    stopVoice();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    clearAllDrops();

    const ov = $("rainOverlay");
    if (ov) {
      ov.classList.remove("hidden");
      $("rainOverlayTitle").textContent = score >= 50 ? "🏆 우와! 단어 박사님!" : "☁️ 게임 종료! 다시 도전해볼까?";
      $("rainOverlayDesc").textContent = `이번 점수: ${score}점 · 최고 기록: ${bestScore}점`;
      $("btnRainStart").textContent = "🔄 다시 시작하기!";
    }
  }

  function stopGameCompletely() {
    running = false;
    stopVoice();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    clearAllDrops();
  }

  // ── 🎤 듀얼 음성 인식 엔진 (Chrome/Android 실시간 SpeechRecognition + iOS Whisper 0원 STT!) ──
  function hasNativeSpeech() {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return !isIOS && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function updateMicUi(active, label = null) {
    const btn = $("btnRainMic");
    if (!btn) return;
    btn.classList.toggle("listening", active);
    if (label) {
      btn.textContent = label;
    } else if (active) {
      btn.textContent = hasNativeSpeech() ? "🔴 듣는 중... (단어를 말해요!)" : "🔴 말하는 중... (다시 눌러 전송)";
    } else {
      btn.textContent = hasNativeSpeech() ? "🎤 마이크 켜고 말하기!" : "🎤 눌러서 말하기 (아이폰)";
    }
  }

  function stopVoice() {
    micActive = false;
    if (recognition) {
      try { recognition.onend = null; recognition.stop(); } catch (_) {}
      recognition = null;
    }
    if (mediaRec && mediaRec.state !== "inactive") {
      try { mediaRec.stop(); } catch (_) {}
    }
    if (mediaStream) {
      try { mediaStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      mediaStream = null;
    }
    updateMicUi(false);
  }

  function startNativeSpeech() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return false;
    recognition = new SR();
    recognition.lang = lang === "en" ? "en-US" : lang === "vi" ? "vi-VN" : "ko-KR";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    recognition.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const txt = (res[0] && res[0].transcript) || "";
        if (!txt.trim()) continue;
        let hit = false;
        for (let alt = 0; alt < res.length; alt += 1) {
          if (checkMatchInput(res[alt].transcript)) { hit = true; break; }
        }
        if (!hit) setHeardText(`👂 들린 말: "${txt.trim()}"`);
      }
    };

    recognition.onerror = (ev) => {
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        setHeardText("⚠️ 마이크 권한을 허용하거나 아래 칸에 타자로 입력해 주세요!");
        stopVoice();
      }
    };

    recognition.onend = () => {
      // Auto-restart while mic is ON & game is running!
      if (micActive && running && recognition) {
        try { recognition.start(); } catch (_) {}
      }
    };

    try {
      recognition.start();
      micActive = true;
      updateMicUi(true);
      setHeardText("🎤 듣는 중! 하늘에서 내려오는 단어를 크게 말해보세요!");
      return true;
    } catch (_) {
      return false;
    }
  }

  async function toggleWhisperTap() {
    if (whisperBusy) return;
    if (micActive && mediaRec && mediaRec.state === "recording") {
      mediaRec.stop();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setHeardText("⚠️ 마이크가 지원되지 않아 아래 타자 입력으로 놀아주세요!");
      return;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "audio/webm";
      mediaRec = new MediaRecorder(mediaStream, { mimeType: mime });
      recChunks = [];
      mediaRec.ondataavailable = (e) => { if (e.data && e.data.size > 0) recChunks.push(e.data); };
      mediaRec.onstop = async () => {
        micActive = false;
        if (mediaStream) {
          mediaStream.getTracks().forEach((t) => t.stop());
          mediaStream = null;
        }
        const blob = new Blob(recChunks, { type: mime });
        if (blob.size < 800) { updateMicUi(false); return; }
        whisperBusy = true;
        updateMicUi(false, "⏳ 목소리 인식 중...");
        try {
          const fd = new FormData();
          fd.append("file", blob, mime.includes("mp4") ? "speech.mp4" : "speech.webm");
          fd.append("language", lang === "en" ? "en" : lang === "vi" ? "vi" : "ko");
          const resp = await fetch(STT_WORKER_URL, { method: "POST", body: fd });
          const data = await resp.json();
          const spoken = (data && data.text) || "";
          if (spoken) {
            if (!checkMatchInput(spoken)) setHeardText(`👂 들린 말: "${spoken}" — 다시 말해볼까?`);
          } else {
            setHeardText("👂 소리가 작았어요! 조금 더 크게 말해보세요!");
          }
        } catch (_) {
          setHeardText("⚠️ 음성 서버 연결 지연 — 아래 타자로도 바로 터뜨릴 수 있어요!");
        } finally {
          whisperBusy = false;
          updateMicUi(false);
        }
      };
      mediaRec.start();
      micActive = true;
      updateMicUi(true);
      setHeardText("🎤 지금 단어를 말하고 버튼을 한 번 더 눌러주세요!");
      // Auto-stop after 2.6 seconds for effortless 1-tap kids flow!
      setTimeout(() => {
        if (mediaRec && mediaRec.state === "recording") {
          try { mediaRec.stop(); } catch (_) {}
        }
      }, 2600);
    } catch (_) {
      setHeardText("⚠️ 마이크 권한을 허용해 주세요!");
      stopVoice();
    }
  }

  function handleMicClick() {
    if (!running) startGame();
    if (hasNativeSpeech()) {
      if (micActive) stopVoice();
      else startNativeSpeech();
    } else {
      toggleWhisperTap();
    }
  }

  function initWordRain() {
    loadBest();
    updateHud();
    updateMicUi(false);

    if ($("btnRainStart")) $("btnRainStart").addEventListener("click", startGame);
    if ($("btnRainMic")) $("btnRainMic").addEventListener("click", handleMicClick);

    // Speed tabs
    document.querySelectorAll("[data-rain-speed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        speedKey = btn.dataset.rainSpeed;
        document.querySelectorAll("[data-rain-speed]").forEach((b) => b.classList.toggle("active", b.dataset.rainSpeed === speedKey));
        if (running) startGame();
      });
    });

    // Language tabs
    document.querySelectorAll("[data-rain-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        lang = btn.dataset.rainLang;
        document.querySelectorAll("[data-rain-lang]").forEach((b) => b.classList.toggle("active", b.dataset.rainLang === lang));
        if (running) startGame();
      });
    });

    // Keyboard typing fallback (초1 타자 연습!)
    const form = $("rainTypeForm");
    const inp = $("rainTypeInput");
    if (form && inp) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const v = inp.value.trim();
        inp.value = "";
        if (!v) return;
        if (!running) startGame();
        if (!checkMatchInput(v)) {
          setHeardText(`⌨️ "${v}" — 하늘에 있는 단어를 똑같이 입력해보세요!`);
        }
      });
    }
  }

  window.KidsWordRain = {
    init: initWordRain,
    onEnter() {
      loadBest();
      updateHud();
      if (!running && $("rainOverlay")) {
        $("rainOverlay").classList.remove("hidden");
        $("rainOverlayTitle").textContent = "☁️ 하늘에서 내려오는 단어를 말해요!";
        $("rainOverlayDesc").textContent = "마이크로 소리 내어 말하거나 타자로 치면 단어가 팡! 터져요!";
        $("btnRainStart").textContent = "🚀 게임 시작!";
      }
    },
    onLeave: stopGameCompletely,
    // Expose helper for Playwright testing
    _testMatch: checkMatchInput,
    _getDrops: () => drops.map((d) => ({ text: d.text, yPct: d.yPct })),
  };
})();
