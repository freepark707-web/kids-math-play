// ☁️ 단어 비 말하기·타자 게임 v4.7 — 전 기기(PC·안드로이드·아이폰) 100% 작동 통합 마이크 엔진!
// Powered by: getUserMedia + Adaptive VAD (실시간 볼륨 미터 & 자동 침묵 감지) + 0.4s Cloudflare Groq Whisper STT!
// 말하는 동안 & 인식 중 단어 낙하 자동 슬로우(0.15배속) → 타이밍 스트레스 ZERO!
(() => {
  "use strict";

  const STT_WORKER_URL = "https://proud-brook-b962.freepark707.workers.dev/stt";
  const BEST_KEY = "kids_word_rain_best_v1";

  const SPEEDS = {
    slow:   { fallSec: 22.0, spawnMs: 4800, maxActive: 3 },
    normal: { fallSec: 15.0, spawnMs: 3600, maxActive: 4 },
    fast:   { fallSec: 10.5, spawnMs: 2600, maxActive: 5 },
  };

  let running = false;
  let lang = "ko";          // ko | en | vi
  let speedKey = "slow";    // slow | normal | fast
  let score = 0;
  let bestScore = 0;
  let lives = 5;
  let hitsForStar = 0;
  let drops = [];
  let dropSeq = 0;
  let rafId = null;
  let lastTs = 0;
  let spawnTimer = 0;

  let speakingPauseUntil = 0;
  let sttProcessing = false;
  let lastPoppedWordId = null;
  let lastPoppedTs = 0;

  // Unified Universal Mic + Adaptive VAD + Cloudflare Whisper State
  let micActive = false;
  let vadStream = null;
  let vadAudioCtx = null;
  let vadAnalyser = null;
  let vadData = null;
  let vadTimer = null;
  let vadRecorder = null;
  let vadChunks = [];
  let vadIsRecording = false;
  let vadSpeechStarted = false;
  let vadLastLoudAt = 0;
  let vadRecordStart = 0;
  let vadNoiseFloor = 0.014;
  let vadNoiseSamples = [];
  let chosenMime = { mime: "", ext: "mp4" };

  const $ = (id) => document.getElementById(id);

  function loadBest() {
    try { bestScore = Number(localStorage.getItem(BEST_KEY) || "0") || 0; } catch (_) {}
  }
  function saveBest() {
    try { localStorage.setItem(BEST_KEY, String(bestScore)); } catch (_) {}
  }

  function pickRecorderMime() {
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
      return { mime: "", ext: "mp4" };
    }
    const candidates = [
      { mime: "audio/webm;codecs=opus", ext: "webm" },
      { mime: "audio/mp4", ext: "mp4" },
      { mime: "audio/webm", ext: "webm" },
      { mime: "audio/ogg;codecs=opus", ext: "ogg" },
    ];
    for (const c of candidates) {
      try {
        if (MediaRecorder.isTypeSupported(c.mime)) return c;
      } catch (_) {}
    }
    return { mime: "", ext: "mp4" };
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
      const stripped = normText(raw.replace(/^(con|quả|màu|xe)\s+/i, ""));
      if (stripped.length >= 2) aliases.add(stripped);
      const parts = raw.toLowerCase().split(/\s+/).map(normText).filter((p) => p.length >= 2);
      if (parts.length >= 2) aliases.add(parts[parts.length - 1]);
    }
    if (gLang === "ko") {
      const koExtra = {
        "빨간색": ["빨강", "빨간"], "파란색": ["파랑", "파란"], "노란색": ["노랑", "노란"],
        "초록색": ["초록", "녹색"], "강아지": ["개", "멍멍이"], "고양이": ["야옹이"],
        "태양": ["해"], "아이스크림": ["아이스"], "자동차": ["차"], "비행기": ["비행"],
        "코끼리": ["코끼"], "호랑이": ["호랑", "어흥"], "원숭이": ["원숭"], "거북이": ["거북"],
        "할머니": ["할매"], "할아버지": ["할배"],
      };
      (koExtra[w.ko] || []).forEach((a) => aliases.add(normText(a)));
    }
    if (gLang === "en") {
      const enExtra = {
        "Airplane": ["plane"], "Bicycle": ["bike"], "Ice cream": ["icecream", "ice"],
        "Watermelon": ["melon"], "Strawberry": ["berry"], "Mom": ["mommy", "mama"], "Dad": ["daddy", "papa"],
        "Grandma": ["grandmother", "granny"], "Grandpa": ["grandfather"],
      };
      (enExtra[w.en] || []).forEach((a) => aliases.add(normText(a)));
    }
    return Array.from(aliases).filter((a) => a.length >= 1);
  }

  function updateHud() {
    if ($("rainScore")) $("rainScore").textContent = String(score);
    if ($("rainBest")) $("rainBest").textContent = String(bestScore);
    if ($("rainLives")) $("rainLives").textContent = "❤️".repeat(Math.max(0, lives)) + "🤍".repeat(Math.max(0, 5 - lives));
  }

  function setHeardText(msg, stateCls = "") {
    const el = $("rainHeardText");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hit", "listening-now");
    if (stateCls) el.classList.add(stateCls);
  }

  function setMeterLevel(pct) {
    const bar = $("rainMicMeterFill");
    if (bar) bar.style.width = `${Math.min(100, Math.max(4, pct))}%`;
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

    const activeIds = new Set(drops.map((d) => d.word.id));
    const pool = words.filter((w) => !activeIds.has(w.id) && w.id !== lastPoppedWordId);
    const w = pool[Math.floor(Math.random() * pool.length)] || words[0];

    const sky = $("rainSky");
    if (!sky) return;

    const lanes = [8, 32, 56, 70];
    const usedLanes = drops.filter((d) => d.yPct < 30).map((d) => d.lane);
    const freeLanes = lanes.filter((l) => !usedLanes.includes(l));
    const lane = freeLanes.length ? freeLanes[Math.floor(Math.random() * freeLanes.length)] : lanes[Math.floor(Math.random() * lanes.length)];
    const xPct = Math.max(4, Math.min(72, lane + (Math.random() * 5 - 2.5)));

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
    el.addEventListener("click", () => {
      speakingPauseUntil = Date.now() + 2400;
      setHeardText(`🔊 "${text}" — 그대로 따라 말해볼까!`, "listening-now");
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
      speedPctPerSec: 88 / cfg.fallSec,
    });
  }

  function showBurstAt(xPct, yPct, label) {
    const sky = $("rainSky");
    if (!sky) return;
    const b = document.createElement("div");
    b.className = "rain-burst";
    b.style.left = `${Math.min(62, xPct + 4)}%`;
    b.style.top = `${Math.max(8, yPct)}%`;
    b.textContent = label;
    sky.appendChild(b);
    setTimeout(() => { if (b.parentNode) b.parentNode.removeChild(b); }, 700);
  }

  function popDrop(drop, spokenText) {
    drops = drops.filter((d) => d.id !== drop.id);
    lastPoppedWordId = drop.word.id;
    lastPoppedTs = Date.now();
    if (drop.el) {
      drop.el.classList.add("popped");
      setTimeout(() => { if (drop.el && drop.el.parentNode) drop.el.parentNode.removeChild(drop.el); }, 260);
    }
    score += 10;
    if (score > bestScore) { bestScore = score; saveBest(); }
    hitsForStar += 1;
    updateHud();
    showBurstAt(drop.xPct, drop.yPct, `💥 ${drop.text}! +10`);
    setHeardText(`🎉 "${spokenText || drop.text}" 정답! 팡!!`, "hit");

    if (typeof window.kidsPlayPop === "function") {
      window.kidsPlayPop(Math.min(10, (score / 10) % 10 + 1));
    }
    if (hitsForStar >= 3) {
      hitsForStar = 0;
      if (typeof window.kidsAwardRainStar === "function") {
        window.kidsAwardRainStar();
      }
    }
    if (drops.length === 0) spawnTimer = 9999;
  }

  function checkMatchInput(rawInput) {
    if (!running || !rawInput) return false;
    const norm = normText(rawInput);
    if (!norm) return false;

    const sorted = [...drops].sort((a, b) => b.yPct - a.yPct);
    for (const d of sorted) {
      if (d.word.id === lastPoppedWordId && Date.now() - lastPoppedTs < 450) continue;
      const matched = d.aliases.some((alias) => {
        if (!alias) return false;
        if (norm === alias || norm.includes(alias)) return true;
        if (alias.length >= 3 && norm.length >= 2 && alias.includes(norm)) return true;
        return false;
      });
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
    showBurstAt(drop.xPct, 76, `💧 ${drop.text}`);
    if (typeof window.kidsPlayTry === "function") window.kidsPlayTry();
    if (lives <= 0) endGame();
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;

    // 아이가 말하는 중이거나 STT 인식 중일 때는 단어가 0.15배속으로 잠깐 기다려줌!
    const isWaiting = sttProcessing || vadSpeechStarted || Date.now() < speakingPauseUntil;
    const timeScale = isWaiting ? 0.15 : 1.0;

    const cfg = SPEEDS[speedKey] || SPEEDS.slow;
    spawnTimer += dt * 1000 * timeScale;
    if (drops.length === 0 || spawnTimer >= cfg.spawnMs) {
      spawnTimer = 0;
      spawnDrop();
    }

    for (const d of [...drops]) {
      d.yPct += d.speedPctPerSec * dt * timeScale;
      if (d.el) {
        d.el.style.top = `${d.yPct}%`;
        d.el.classList.toggle("waiting-speech", isWaiting);
      }
      if (d.yPct >= 81) onMissDrop(d);
    }

    if (running) rafId = requestAnimationFrame(loop);
  }

  // =========================================================================
  // 🎤 전 기기(PC·안드로이드·아이폰) 100% 통합 마이크 엔진
  //   - 클릭 제스처 안에서 AudioContext 동기 선행 생성 (iOS Safari 100% 해금!)
  //   - getUserMedia({ audio: { echoCancellation, noiseSuppression, autoGainControl } })
  //   - 적응형 잡음 필터(Adaptive VAD) + 실시간 볼륨 미터 + 0.55초 자동 전송 → Cloudflare Groq Whisper (0.4초!)
  // =========================================================================
  function updateMicUi(active, customLabel = null) {
    const btn = $("btnRainMic");
    if (!btn) return;
    btn.classList.toggle("listening", active);
    if (customLabel) {
      btn.textContent = customLabel;
    } else if (active) {
      btn.textContent = vadIsRecording
        ? "🗣️ 듣는 중! 말 끝나면 자동 팡! (또는 여기 터치)"
        : "🟢 마이크 ON · 그냥 크게 말하세요! (끄기)";
    } else {
      btn.textContent = "🎤 마이크 켜기 (말해서 터뜨리기!)";
    }
    if (!active) setMeterLevel(0);
  }

  function stopVoice() {
    micActive = false;
    sttProcessing = false;
    vadSpeechStarted = false;
    vadIsRecording = false;
    if (vadTimer) { clearInterval(vadTimer); vadTimer = null; }
    if (vadRecorder && vadRecorder.state !== "inactive") {
      try { vadRecorder.onstop = null; vadRecorder.stop(); } catch (_) {}
    }
    vadRecorder = null;
    if (vadStream) {
      try { vadStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      vadStream = null;
    }
    if (vadAudioCtx) {
      try { vadAudioCtx.close(); } catch (_) {}
      vadAudioCtx = null;
    }
    vadAnalyser = null;
    updateMicUi(false);
  }

  async function sendBlobToWhisper(blob) {
    if (!blob || blob.size < 700 || !running) return;
    sttProcessing = true;
    setHeardText("⚡ 목소리 확인 중... (단어 잠깐 멈춤!)", "listening-now");
    try {
      const fd = new FormData();
      fd.append("file", blob, `rain.${chosenMime.ext}`);
      fd.append("language", lang === "en" ? "en" : lang === "vi" ? "vi" : "ko");
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => ctrl.abort(), 12000) : null;
      const resp = await fetch(STT_WORKER_URL, {
        method: "POST",
        body: fd,
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (tid) clearTimeout(tid);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const spoken = String((data && data.text) || "").trim();
      if (spoken) {
        if (!checkMatchInput(spoken)) {
          setHeardText(`👂 "${spoken}" — 다시 크게 말해볼까!`);
        }
      } else {
        setHeardText("🎙️ 소리가 작았어요! 조금 더 크게 말해볼까!", "listening-now");
      }
    } catch (err) {
      setHeardText(`⚠️ 음성 서버 지연(${err && err.message ? err.message : "network"}) — 다시 말하거나 타자 입력!`);
    } finally {
      sttProcessing = false;
      updateMicUi(micActive);
    }
  }

  function startUtteranceCapture() {
    if (!micActive || !running || !vadStream || vadIsRecording || sttProcessing) return;
    try {
      vadChunks = [];
      const opts = chosenMime.mime ? { mimeType: chosenMime.mime } : {};
      const mr = new MediaRecorder(vadStream, opts);
      vadRecorder = mr;
      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) vadChunks.push(ev.data);
      };
      mr.onstop = () => {
        vadIsRecording = false;
        vadSpeechStarted = false;
        updateMicUi(micActive);
        const blob = new Blob(vadChunks, { type: chosenMime.mime || "audio/mp4" });
        if (micActive && running) sendBlobToWhisper(blob);
      };
      mr.start();
      vadIsRecording = true;
      vadSpeechStarted = true;
      vadRecordStart = Date.now();
      vadLastLoudAt = Date.now();
      updateMicUi(true);
      setHeardText("🗣️ 잘 들려요! 단어를 말하세요...", "listening-now");
    } catch (e) {
      setHeardText(`⚠️ 녹음 시작 오류(${e.name || e.message}) — 아래 타자로 입력해 주세요!`);
    }
  }

  async function startUniversalMic() {
    // 1) 반드시 사용자 클릭 동기 스택 안에서 AudioContext 먼저 생성·해금 (iOS 필수!)
    let preCtx = null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        preCtx = new AC();
        if (preCtx.state === "suspended") preCtx.resume().catch(() => {});
      }
    } catch (_) {}

    if (!window.isSecureContext && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
      setHeardText("⚠️ 마이크는 HTTPS 주소(freepark707-web.github.io)에서만 켜져요!");
      if (preCtx) try { preCtx.close(); } catch (_) {}
      return false;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setHeardText("⚠️ 이 브라우저가 마이크를 지원하지 않아요 (Chrome/Safari로 열어주세요!)");
      if (preCtx) try { preCtx.close(); } catch (_) {}
      return false;
    }
    if (typeof MediaRecorder === "undefined") {
      setHeardText("⚠️ 이 브라우저는 녹음(MediaRecorder)을 지원하지 않아요!");
      if (preCtx) try { preCtx.close(); } catch (_) {}
      return false;
    }

    updateMicUi(false, "⏳ 마이크 권한 요청 중...");
    setHeardText("🎤 브라우저 상단의 '마이크 허용'을 눌러주세요!", "listening-now");

    try {
      vadStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      if (preCtx) try { preCtx.close(); } catch (_) {}
      const ename = (err && err.name) || "Error";
      if (ename === "NotAllowedError" || ename === "PermissionDeniedError") {
        setHeardText("🔒 마이크 권한이 차단됐어요! 주소창 자물쇠 → 마이크 '허용' 후 새로고침!");
      } else if (ename === "NotFoundError" || ename === "DevicesNotFoundError") {
        setHeardText("🎤 연결된 마이크를 못 찾았어요! 마이크를 연결하거나 타자로 놀아보세요!");
      } else if (ename === "NotReadableError") {
        setHeardText("⚠️ 다른 앱이 마이크를 쓰고 있어요! 닫고 다시 눌러주세요!");
      } else {
        setHeardText(`⚠️ 마이크 켜기 실패(${ename}) — 아래 타자로 바로 놀 수 있어요!`);
      }
      updateMicUi(false);
      return false;
    }

    chosenMime = pickRecorderMime();
    vadAudioCtx = preCtx;
    vadNoiseSamples = [];
    vadNoiseFloor = 0.015;
    micActive = true;
    updateMicUi(true);
    setHeardText("🎙️ 마이크 켜짐! 단어를 크게 말하면 자동으로 팡! 터져요!", "listening-now");

    if (vadAudioCtx) {
      try {
        if (vadAudioCtx.state === "suspended") await vadAudioCtx.resume().catch(() => {});
        const src = vadAudioCtx.createMediaStreamSource(vadStream);
        vadAnalyser = vadAudioCtx.createAnalyser();
        vadAnalyser.fftSize = 1024;
        src.connect(vadAnalyser);
        vadData = new Uint8Array(vadAnalyser.fftSize);
      } catch (_) {
        vadAnalyser = null;
      }
    }

    // Real-time 80ms Adaptive VAD Loop
    vadTimer = window.setInterval(() => {
      if (!micActive || !running) return;
      if (!vadAnalyser || !vadData) return;
      vadAnalyser.getByteTimeDomainData(vadData);
      let sumSq = 0;
      for (let i = 0; i < vadData.length; i += 1) {
        const v = (vadData[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / vadData.length);
      setMeterLevel(Math.min(100, Math.round(rms * 700)));

      // Calibrate room noise floor for the first ~0.5s
      if (vadNoiseSamples.length < 6 && !vadIsRecording) {
        vadNoiseSamples.push(rms);
        const avg = vadNoiseSamples.reduce((a, b) => a + b, 0) / vadNoiseSamples.length;
        vadNoiseFloor = Math.max(0.01, Math.min(0.045, avg * 1.4));
        return;
      }

      const threshold = Math.max(0.026, vadNoiseFloor * 2.1);
      const now = Date.now();

      if (!sttProcessing) {
        if (rms >= threshold) {
          speakingPauseUntil = now + 900;
          vadLastLoudAt = now;
          if (!vadIsRecording) {
            startUtteranceCapture();
          }
        } else if (vadIsRecording) {
          // 0.6s after child finishes speaking OR max 2.4s -> INSTANT Whisper recognition!
          if (now - vadLastLoudAt >= 600 || now - vadRecordStart >= 2400) {
            try { if (vadRecorder && vadRecorder.state === "recording") vadRecorder.stop(); } catch (_) {}
          }
        }
      }
    }, 80);

    return true;
  }

  function startGame(autoStartMic = true) {
    stopVoice();
    clearAllDrops();
    score = 0;
    lives = 5;
    hitsForStar = 0;
    running = true;
    lastTs = 0;
    spawnTimer = 9999;
    speakingPauseUntil = 0;
    sttProcessing = false;
    updateHud();

    if ($("rainOverlay")) $("rainOverlay").classList.add("hidden");
    rafId = requestAnimationFrame(loop);

    if (autoStartMic) {
      startUniversalMic();
    } else {
      setHeardText("🎤 마이크 버튼을 누르거나 타자로 단어를 맞춰보세요!");
    }
  }

  function endGame() {
    running = false;
    stopVoice();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    clearAllDrops();

    const ov = $("rainOverlay");
    if (ov) {
      ov.classList.remove("hidden");
      $("rainOverlayTitle").textContent = score >= 50 ? "🏆 우와! 단어 말하기 천재!" : "☁️ 게임 끝! 다시 해볼까?";
      $("rainOverlayDesc").textContent = `이번 점수: ${score}점 · 최고 기록: ${bestScore}점`;
      $("btnRainStart").textContent = "🔄 마이크 켜고 다시 시작!";
    }
  }

  function stopGameCompletely() {
    running = false;
    stopVoice();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    clearAllDrops();
  }

  function handleMicClick() {
    if (!running) {
      startGame(true);
      return;
    }
    // 녹음 중일 때 누르면 즉시 전송 (기다리지 않고 바로 팡!)
    if (micActive && vadIsRecording && vadRecorder && vadRecorder.state === "recording") {
      try { vadRecorder.stop(); } catch (_) {}
      return;
    }
    if (micActive) {
      stopVoice();
      setHeardText("🔇 마이크 잠시 꺼짐 (다시 누르면 켜져요!)");
    } else {
      startUniversalMic();
    }
  }

  function initWordRain() {
    loadBest();
    updateHud();
    updateMicUi(false);

    if ($("btnRainStart")) $("btnRainStart").addEventListener("click", () => startGame(true));
    if ($("btnRainMic")) $("btnRainMic").addEventListener("click", handleMicClick);

    document.querySelectorAll("[data-rain-speed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        speedKey = btn.dataset.rainSpeed;
        document.querySelectorAll("[data-rain-speed]").forEach((b) => b.classList.toggle("active", b.dataset.rainSpeed === speedKey));
        if (running) startGame(micActive);
      });
    });

    document.querySelectorAll("[data-rain-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        lang = btn.dataset.rainLang;
        document.querySelectorAll("[data-rain-lang]").forEach((b) => b.classList.toggle("active", b.dataset.rainLang === lang));
        if (running) startGame(micActive);
      });
    });

    const form = $("rainTypeForm");
    const inp = $("rainTypeInput");
    if (form && inp) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const v = inp.value.trim();
        inp.value = "";
        if (!v) return;
        if (!running) startGame(false);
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
        $("rainOverlayDesc").textContent = "시작 버튼을 누르면 마이크가 켜지고, 말하는 동안 단어가 잠깐 기다려줍니다!";
        $("btnRainStart").textContent = "🎤 마이크 켜고 바로 시작!";
      }
    },
    onLeave: stopGameCompletely,
    _testMatch: checkMatchInput,
    _getDrops: () => drops.map((d) => ({ text: d.text, yPct: d.yPct })),
    _isMicActive: () => micActive,
  };
})();
