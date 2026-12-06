// ☁️ 단어 비 말하기·타자 게임 v4.6 — ZERO 타이밍 어긋남!
// 1) PC Chrome/Edge & Android: 실시간 continuous SpeechRecognition (0.15초 interim 즉각 반응 + 끊김 없는 자동 재시작!)
// 2) iPhone Safari/PWA: 실시간 Web Audio API VAD(자동 말소리 감지) + 0.55초 침묵 자동 전송 → 0.4초 Cloudflare Whisper STT!
//    (매번 버튼 누를 필요 ZERO! 말하는 순간 자동으로 감지 & 인식하는 동안 단어 낙하가 잠깐 기다려줌!)
// 3) 카드 터치 시: 2초 잠깐 멈추고 🔊 원어민 발음 들려주기 → 그대로 따라 말하면 팡!!
// 4) 초1 타자 입력 병행 지원!
(() => {
  "use strict";

  const STT_WORKER_URL = "https://proud-brook-b962.freepark707.workers.dev/stt";
  const BEST_KEY = "kids_word_rain_best_v1";

  // 5세~초1 아이가 당황하지 않고 여유롭게 보고 말할 수 있는 황금 낙하 속도!
  const SPEEDS = {
    slow:   { fallSec: 22.0, spawnMs: 4600, maxActive: 3 },
    normal: { fallSec: 15.0, spawnMs: 3400, maxActive: 4 },
    fast:   { fallSec: 10.0, spawnMs: 2500, maxActive: 5 },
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

  // Smart timing assist: slow/pause drops while child is actively speaking, hearing hint, or STT is processing!
  let speakingPauseUntil = 0;
  let sttProcessing = false;
  let lastPoppedWordId = null;
  let lastPoppedTs = 0;

  // Voice engines
  let micActive = false;
  let recognition = null;
  let srRestartTimer = null;

  // Continuous VAD + Whisper engine (for iOS / browsers without continuous SpeechRecognition)
  let vadStream = null;
  let vadAudioCtx = null;
  let vadAnalyser = null;
  let vadData = null;
  let vadRafId = null;
  let vadRecorder = null;
  let vadChunks = [];
  let vadIsRecording = false;
  let vadSpeechStarted = false;
  let vadSilenceStart = 0;
  let vadRecordStart = 0;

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
      const stripped = normText(raw.replace(/^(con|quả|màu|xe)\s+/i, ""));
      if (stripped.length >= 2) aliases.add(stripped);
      // Also accept common short roots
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
    // 카드를 터치하면 2초 잠깐 멈춰주고 원어민 발음 힌트를 들려줌! (따라 말하기 최고!)
    el.addEventListener("click", () => {
      speakingPauseUntil = Date.now() + 2200;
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

    // 깔끔한 실로폰 팡! 효과음만 재생 (성우 MP3 에코가 마이크에 다시 들어가는 현상 원천 차단!)
    if (typeof window.kidsPlayPop === "function") {
      window.kidsPlayPop(Math.min(10, (score / 10) % 10 + 1));
    }

    if (hitsForStar >= 3) {
      hitsForStar = 0;
      if (typeof window.kidsAwardRainStar === "function") {
        window.kidsAwardRainStar();
      }
    }

    // 다 터뜨렸으면 다음 단어가 바로 부드럽게 내려오게!
    if (drops.length === 0) {
      spawnTimer = 9999;
    }
  }

  function checkMatchInput(rawInput) {
    if (!running || !rawInput) return false;
    const norm = normText(rawInput);
    if (!norm) return false;

    const sorted = [...drops].sort((a, b) => b.yPct - a.yPct);
    for (const d of sorted) {
      // Prevent accidental double echo within 450ms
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

    // 핵심 타이밍 배려: 아이가 말하는 중이거나 STT 인식 중(0.4s)일 때는 단어가 아주 천천히(0.18배속) 기다려줌!
    const isChildSpeaking = sttProcessing || vadSpeechStarted || Date.now() < speakingPauseUntil;
    const timeScale = isChildSpeaking ? 0.18 : 1.0;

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
        d.el.classList.toggle("waiting-speech", isChildSpeaking);
      }
      if (d.yPct >= 81) {
        onMissDrop(d);
      }
    }

    if (running) rafId = requestAnimationFrame(loop);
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

    // 게임 시작과 동시에 마이크를 자동으로 켜서 타이밍 딜레이 0%!!
    if (autoStartMic) {
      startBestVoiceEngine();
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
      $("btnRainStart").textContent = "🔄 다시 시작하기!";
    }
  }

  function stopGameCompletely() {
    running = false;
    stopVoice();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    clearAllDrops();
  }

  // =========================================================================
  // 🎤 무중단 스마트 듀얼 음성 인식 엔진
  //   - Chrome/Edge/Android: 초고속 interim SpeechRecognition + 50ms 자동 재연결
  //   - iOS Safari/PWA: 실시간 Web Audio API 자동 말소리 감지(VAD) + 0.55초 침묵 자동 전송 → Whisper STT!
  // =========================================================================
  function useNativeSpeech() {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return !isIOS && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function updateMicUi(active, customLabel = null) {
    const btn = $("btnRainMic");
    if (!btn) return;
    btn.classList.toggle("listening", active);
    if (customLabel) {
      btn.textContent = customLabel;
    } else if (active) {
      btn.textContent = "🟢 마이크 ON · 그냥 크게 말하세요! (끄기)";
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
    if (srRestartTimer) { clearTimeout(srRestartTimer); srRestartTimer = null; }
    if (recognition) {
      try { recognition.onend = null; recognition.onerror = null; recognition.stop(); } catch (_) {}
      recognition = null;
    }
    if (vadRafId) { cancelAnimationFrame(vadRafId); vadRafId = null; }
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

  // ── Engine A: Chrome / Edge / Android Real-Time Interim SpeechRecognition ──
  function startNativeSpeechEngine() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return false;
    micActive = true;
    updateMicUi(true);
    setHeardText("🎙️ 듣는 중! 내려오는 단어를 바로 크게 말하세요!", "listening-now");

    function spawnRecognizer() {
      if (!micActive || !running) return;
      const rec = new SR();
      recognition = rec;
      rec.lang = lang === "en" ? "en-US" : lang === "vi" ? "vi-VN" : "ko-KR";
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 4;

      rec.onspeechstart = () => {
        speakingPauseUntil = Date.now() + 1800;
        setMeterLevel(75);
      };
      rec.onspeechend = () => {
        setMeterLevel(12);
      };

      rec.onresult = (ev) => {
        speakingPauseUntil = Date.now() + 1200;
        setMeterLevel(85);
        for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
          const res = ev.results[i];
          const primary = (res[0] && res[0].transcript) || "";
          if (!primary.trim()) continue;

          // 1) Try full transcript & last spoken words (e.g. "어 토끼" -> "토끼"!)
          let hit = false;
          for (let alt = 0; alt < res.length; alt += 1) {
            const txt = (res[alt] && res[alt].transcript) || "";
            if (checkMatchInput(txt)) { hit = true; break; }
          }
          if (hit) {
            // Restart fresh recognition session immediately so old buffer doesn't lag the next word!
            try { rec.stop(); } catch (_) {}
            return;
          }
          setHeardText(`👂 "${primary.trim()}"`, "listening-now");
        }
        setTimeout(() => { if (micActive) setMeterLevel(15); }, 280);
      };

      rec.onerror = (ev) => {
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          setHeardText("⚠️ 마이크 권한을 허용하거나 아래 칸에 타자로 입력하세요!");
          stopVoice();
        }
      };

      rec.onend = () => {
        if (micActive && running) {
          // 60ms ultra-fast seamless reconnect — ZERO dead gap!
          srRestartTimer = setTimeout(spawnRecognizer, 60);
        }
      };

      try { rec.start(); } catch (_) {}
    }

    spawnRecognizer();
    return true;
  }

  // ── Engine B: iPhone Safari / PWA Continuous Hands-Free VAD + Cloudflare Whisper ──
  async function startVadWhisperEngine() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setHeardText("⚠️ 이 기기에서는 아래 타자 입력으로 놀아주세요!");
      return false;
    }
    try {
      vadStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || window.webkitAudioContext;
      vadAudioCtx = new AC();
      if (vadAudioCtx.state === "suspended") await vadAudioCtx.resume().catch(() => {});
      const src = vadAudioCtx.createMediaStreamSource(vadStream);
      vadAnalyser = vadAudioCtx.createAnalyser();
      vadAnalyser.fftSize = 512;
      src.connect(vadAnalyser);
      vadData = new Uint8Array(vadAnalyser.fftSize);

      micActive = true;
      updateMicUi(true);
      setHeardText("🎙️ 자동 듣기 ON! 단어를 말하면 알아서 인식해요!", "listening-now");

      const mime = MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : "audio/webm";

      function beginCapture() {
        if (!micActive || !running || !vadStream || vadIsRecording) return;
        try {
          vadChunks = [];
          vadRecorder = new MediaRecorder(vadStream, { mimeType: mime });
          vadRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) vadChunks.push(e.data); };
          vadRecorder.onstop = async () => {
            vadIsRecording = false;
            vadSpeechStarted = false;
            const blob = new Blob(vadChunks, { type: mime });
            if (!micActive || !running || blob.size < 900) return;

            sttProcessing = true;
            setHeardText("⚡ 목소리 확인 중... (단어 잠깐 멈춤!)", "listening-now");
            try {
              const fd = new FormData();
              fd.append("file", blob, mime.includes("mp4") ? "speech.mp4" : "speech.webm");
              fd.append("language", lang === "en" ? "en" : lang === "vi" ? "vi" : "ko");
              const resp = await fetch(STT_WORKER_URL, { method: "POST", body: fd });
              const data = await resp.json();
              const spoken = (data && data.text) || "";
              if (spoken.trim()) {
                if (!checkMatchInput(spoken)) {
                  setHeardText(`👂 "${spoken.trim()}" — 한 번 더 크게 말해볼까!`);
                }
              } else {
                setHeardText("🎙️ 조금 더 크게 말해볼까!", "listening-now");
              }
            } catch (_) {
              setHeardText("⚠️ 음성 연결 지연 — 다시 말하거나 타자로 쳐보세요!");
            } finally {
              sttProcessing = false;
            }
          };
          vadRecorder.start();
          vadIsRecording = true;
          vadSpeechStarted = true;
          vadRecordStart = Date.now();
          vadSilenceStart = 0;
        } catch (_) {}
      }

      const VOICE_THRESHOLD = 0.032; // Clear voice detection above room noise
      const SILENCE_MS = 550;        // 0.55s after child finishes speaking -> INSTANT send!
      const MAX_UTTERANCE_MS = 2400; // Never stall longer than 2.4s

      function vadTick() {
        if (!micActive || !running || !vadAnalyser) return;
        vadAnalyser.getByteTimeDomainData(vadData);
        let sum = 0;
        for (let i = 0; i < vadData.length; i += 1) {
          const v = (vadData[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / vadData.length);
        setMeterLevel(Math.min(100, Math.round(rms * 650)));

        const now = Date.now();
        if (!sttProcessing) {
          if (rms >= VOICE_THRESHOLD) {
            speakingPauseUntil = now + 900;
            vadSilenceStart = 0;
            if (!vadIsRecording) {
              setHeardText("🗣️ 잘 들려요! 계속 말하세요...", "listening-now");
              beginCapture();
            }
          } else if (vadIsRecording) {
            if (!vadSilenceStart) vadSilenceStart = now;
            if (now - vadSilenceStart >= SILENCE_MS || now - vadRecordStart >= MAX_UTTERANCE_MS) {
              try { vadRecorder.stop(); } catch (_) {}
            }
          }
        }
        vadRafId = requestAnimationFrame(vadTick);
      }
      vadRafId = requestAnimationFrame(vadTick);
      return true;
    } catch (_) {
      setHeardText("⚠️ 마이크 권한을 허용하거나 아래 칸에 타자로 입력해 주세요!");
      stopVoice();
      return false;
    }
  }

  function startBestVoiceEngine() {
    if (useNativeSpeech()) {
      startNativeSpeechEngine();
    } else {
      startVadWhisperEngine();
    }
  }

  function handleMicToggle() {
    if (!running) {
      startGame(true);
      return;
    }
    if (micActive) {
      stopVoice();
      setHeardText("🔇 마이크 잠시 꺼짐 (다시 켜거나 타자로 입력하세요)");
    } else {
      startBestVoiceEngine();
    }
  }

  function initWordRain() {
    loadBest();
    updateHud();
    updateMicUi(false);

    if ($("btnRainStart")) $("btnRainStart").addEventListener("click", () => startGame(true));
    if ($("btnRainMic")) $("btnRainMic").addEventListener("click", handleMicToggle);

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
        $("rainOverlayDesc").textContent = "게임 시작하면 마이크가 자동 켜져요! 말하는 동안 단어가 잠깐 기다려줍니다!";
        $("btnRainStart").textContent = "🎤 마이크 켜고 바로 시작!";
      }
    },
    onLeave: stopGameCompletely,
    _testMatch: checkMatchInput,
    _getDrops: () => drops.map((d) => ({ text: d.text, yPct: d.yPct })),
  };
})();
