(() => {
  "use strict";

  const STORAGE_KEY = "kids_academy_v4";
  const CHARS = window.KIDS_CHARS || [];
  const DATA = window.KIDS_LEARNING_DATA || { hangulConsonants: [], hangulVowels: [], alphabet: [], wordCategories: [], words: [] };

  const NUM_KO = ["영", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
  const NUM_EN = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  const NUM_VI = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];

  const state = {
    view: "home",         // home | math | hangul | alpha | words
    lang: "ko",           // ko | en | vi | all
    stage: 1,             // 1 | 2 | 3 (초1 숫자 암산)
    mode: "add",          // count | add | sub | mul | div | compare
    series: "all",        // all | teenieping | pinkfong
    stars: 0,             // 누적 공부 별 (5별마다 동요 댄스 파티!)
    gameStars: 0,         // 게임 입장용 보유 별 (공부할 때만 적립 → 게임 시작 시 차감!)
    unlockedStickers: 0,

    // Math state
    q: null,
    solved: false,
    countedSet: new Set(),
    lv3HintOpen: false,

    // Hangul state
    hgTab: "consonants",  // consonants | vowels | quiz
    hgSelectedId: "hg_g",
    hgQuiz: null,
    hgSolved: false,

    // Alphabet state
    enTab: "cards",       // cards | quiz
    enSelectedId: "en_a",
    enQuiz: null,
    enSolved: false,

    // Words state
    wTab: "cards",        // cards | game
    wCat: "animal",       // animal | fruit | vehicle | nature | family
    wSelectedId: "lion",
    wGameLang: "ko",      // ko | en | vi
    wQuiz: null,
    wSolved: false,

    // Pending callback after 5-star dance modal closes
    afterRewardCb: null,
    activeGame: null,     // defense | coloring | run
  };

  const GAMES_CATALOG = {
    rain: {
      url: null,
      cost: 3,
      mins: 3,
      pillId: "lockPillRain",
      ko: "☁️ 단어 비 말하기",
      en: "☁️ Word Rain Mic",
      vi: "☁️ Mưa Từ Vựng",
    },
    coloring: {
      url: "https://freepark707-web.github.io/magic-coloring/",
      cost: 5,
      mins: 5,
      pillId: "lockPillColoring",
      ko: "🎨 마법 색칠놀이",
      en: "🎨 Magic Coloring",
      vi: "🎨 Tô Màu Phép Thuật",
    },
    run: {
      url: "https://freepark707-web.github.io/kkoryong-run/",
      cost: 8,
      mins: 5,
      pillId: "lockPillRun",
      ko: "🏃 꼬룡이 달리기",
      en: "🏃 Kkoryong Run",
      vi: "🏃 Khủng Long Chạy Nhảy",
    },
    defense: {
      url: "https://freepark707-web.github.io/kkoryong-craft/",
      cost: 10,
      mins: 7,
      pillId: "lockPillDefense",
      ko: "🏰 꼬룡이 마을 디펜스",
      en: "🏰 Village Defense",
      vi: "🏰 Bảo Vệ Làng Khủng Long",
    },
  };

  let gameTimerId = null;
  let gameRemainingSec = 0;

  const $ = (id) => document.getElementById(id);

  // ── 실제 풀컬러 나라 국기 SVG (대한민국 태극기 · 미국 성조기 · 베트남 금성홍기) ──
  // Windows/Android/iPhone 어디서나 알파벳 'KR/US/VN' 대신 100% 선명한 진짜 국기 그림으로 표시!
  const FLAGS_SVG = {
    ko: `<svg viewBox="0 0 36 24" xmlns="http://www.w3.org/2000/svg">
      <rect width="36" height="24" fill="#ffffff"/>
      <g transform="translate(18 12) rotate(-33)">
        <path d="M-6,0 A6,6 0 0,1 6,0 Z" fill="#cd2e3a"/>
        <path d="M-6,0 A6,6 0 0,0 6,0 Z" fill="#0047a0"/>
        <circle cx="-3" cy="0" r="3" fill="#cd2e3a"/>
        <circle cx="3" cy="0" r="3" fill="#0047a0"/>
      </g>
      <g stroke="#111111" stroke-width="1.35">
        <g transform="translate(7.5 6) rotate(-34)"><line x1="-3.2" y1="-2" x2="3.2" y2="-2"/><line x1="-3.2" y1="0" x2="3.2" y2="0"/><line x1="-3.2" y1="2" x2="3.2" y2="2"/></g>
        <g transform="translate(28.5 6) rotate(34)"><line x1="-3.2" y1="-2" x2="-0.5" y2="-2"/><line x1="0.5" y1="-2" x2="3.2" y2="-2"/><line x1="-3.2" y1="0" x2="3.2" y2="0"/><line x1="-3.2" y1="2" x2="-0.5" y2="2"/><line x1="0.5" y1="2" x2="3.2" y2="2"/></g>
        <g transform="translate(7.5 18) rotate(34)"><line x1="-3.2" y1="-2" x2="3.2" y2="-2"/><line x1="-3.2" y1="0" x2="-0.5" y2="0"/><line x1="0.5" y1="0" x2="3.2" y2="0"/><line x1="-3.2" y1="2" x2="3.2" y2="2"/></g>
        <g transform="translate(28.5 18) rotate(-34)"><line x1="-3.2" y1="-2" x2="-0.5" y2="-2"/><line x1="0.5" y1="-2" x2="3.2" y2="-2"/><line x1="-3.2" y1="0" x2="-0.5" y2="0"/><line x1="0.5" y1="0" x2="3.2" y2="0"/><line x1="-3.2" y1="2" x2="-0.5" y2="2"/><line x1="0.5" y1="2" x2="3.2" y2="2"/></g>
      </g>
    </svg>`,
    en: `<svg viewBox="0 0 36 24" xmlns="http://www.w3.org/2000/svg">
      <rect width="36" height="24" fill="#ffffff"/>
      <rect y="0" width="36" height="2.4" fill="#d92128"/>
      <rect y="4.8" width="36" height="2.4" fill="#d92128"/>
      <rect y="9.6" width="36" height="2.4" fill="#d92128"/>
      <rect y="14.4" width="36" height="2.4" fill="#d92128"/>
      <rect y="19.2" width="36" height="2.4" fill="#d92128"/>
      <rect y="22.2" width="36" height="1.8" fill="#d92128"/>
      <rect width="16" height="13" fill="#1b3c88"/>
      <g fill="#ffffff">
        <circle cx="3" cy="2.6" r="0.9"/><circle cx="6.5" cy="2.6" r="0.9"/><circle cx="10" cy="2.6" r="0.9"/><circle cx="13.5" cy="2.6" r="0.9"/>
        <circle cx="4.7" cy="5.4" r="0.9"/><circle cx="8.2" cy="5.4" r="0.9"/><circle cx="11.7" cy="5.4" r="0.9"/>
        <circle cx="3" cy="8.2" r="0.9"/><circle cx="6.5" cy="8.2" r="0.9"/><circle cx="10" cy="8.2" r="0.9"/><circle cx="13.5" cy="8.2" r="0.9"/>
        <circle cx="4.7" cy="10.8" r="0.9"/><circle cx="8.2" cy="10.8" r="0.9"/><circle cx="11.7" cy="10.8" r="0.9"/>
      </g>
    </svg>`,
    vi: `<svg viewBox="0 0 36 24" xmlns="http://www.w3.org/2000/svg">
      <rect width="36" height="24" fill="#da251d"/>
      <polygon points="18,4.2 20.1,10.5 26.8,10.5 21.4,14.4 23.4,20.7 18,16.8 12.6,20.7 14.6,14.4 9.2,10.5 15.9,10.5" fill="#ffcd00"/>
    </svg>`,
  };

  function flagHtml(code, size = "") {
    return `<span class="flag-ic ${size}">${FLAGS_SVG[code] || ""}</span>`;
  }

  function hydrateStaticFlags() {
    document.querySelectorAll(".flag-slot[data-flag]").forEach((el) => {
      const code = el.dataset.flag;
      if (FLAGS_SVG[code]) el.innerHTML = flagHtml(code);
    });
  }

  // ── Web Audio API 실로폰 & 효과음 ──
  let audioCtx = null;
  function getCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  const SCALE = [261.6, 293.7, 329.6, 349.2, 392.0, 440.0, 493.9, 523.3, 587.3, 659.3, 698.5];
  function playNote(freq, dur = 0.18, type = "sine", vol = 0.16, delay = 0) {
    const ctx = getCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  function playCountPop(n) {
    const f = SCALE[Math.min(SCALE.length - 1, Math.max(0, n - 1))];
    playNote(f, 0.18, "triangle", 0.2);
    playNote(f * 2, 0.1, "sine", 0.08, 0.02);
  }
  function playSuccessFanfare() {
    playNote(523.3, 0.14, "triangle", 0.18, 0.0);
    playNote(659.3, 0.14, "triangle", 0.18, 0.1);
    playNote(784.0, 0.15, "triangle", 0.18, 0.2);
    playNote(1046.5, 0.32, "triangle", 0.2, 0.3);
  }
  function playGentleTry() {
    playNote(330, 0.15, "sine", 0.12, 0);
    playNote(294, 0.18, "sine", 0.1, 0.13);
  }
  function playPopOut() {
    playNote(480, 0.1, "sine", 0.14, 0);
    playNote(300, 0.15, "sine", 0.12, 0.08);
  }

  // ── 3개국어 스튜디오 MP3 플레이어 (KO SunHi + EN Ana + 100% 정통 하노이 북부 VI!) ──
  const voicePlayer = new Audio();
  voicePlayer.preload = "auto";
  let voiceToken = 0;

  function playSingleMp3(key, token) {
    return new Promise((resolve) => {
      if (token !== voiceToken) { resolve(); return; }
      voicePlayer.onended = () => resolve();
      voicePlayer.onerror = () => resolve();
      voicePlayer.src = `./audio/${key}.mp3?v=4.0`;
      const p = voicePlayer.play();
      if (p && typeof p.catch === "function") p.catch(() => resolve());
    });
  }

  async function playClipList(keys) {
    const list = (keys || []).filter(Boolean);
    if (!list.length) return;
    const myTok = ++voiceToken;
    try { voicePlayer.pause(); } catch (_) {}
    if (window.KidsMusicBox) window.KidsMusicBox.setDucking(true);
    for (const k of list) {
      if (myTok !== voiceToken) break;
      await playSingleMp3(k, myTok);
    }
    if (myTok === voiceToken && window.KidsMusicBox) {
      window.KidsMusicBox.setDucking(false);
    }
  }

  function playClip(key) {
    return playClipList([key]);
  }

  function playLangClips(map) {
    const keys = [];
    if (state.lang === "all") {
      if (map.ko) keys.push(map.ko);
      if (map.en) keys.push(map.en);
      if (map.vi) keys.push(map.vi);
    } else if (map[state.lang]) {
      keys.push(map[state.lang]);
    } else if (map.ko) {
      keys.push(map.ko);
    }
    return playClipList(keys);
  }

  function speakCountNum(n) {
    if (n < 1 || n > 10) return;
    playLangClips({ ko: `ko_cnt_${n}`, en: `en_cnt_${n}`, vi: `vi_cnt_${n}` });
  }
  function speakMathPrompt(mode) {
    playLangClips({ ko: `ko_prompt_${mode}`, en: `en_prompt_${mode}`, vi: `vi_prompt_${mode}` });
  }
  function speakRandomWin() {
    const i = randInt(1, 5);
    playLangClips({ ko: `ko_win_${i}`, en: `en_win_${i}`, vi: `vi_win_${i}` });
  }
  function speakGentleTry(isCompare = false) {
    const i = isCompare ? 2 : 1;
    playLangClips({ ko: `ko_try_${i}`, en: `en_try_${i}`, vi: `vi_try_${i}` });
  }
  function speakStickerGift() {
    playLangClips({ ko: "ko_sticker", en: "en_sticker", vi: "vi_sticker" });
  }

  // ── 폭죽 컨페티 ──
  function launchConfetti(count = 75) {
    const cvs = $("confettiCanvas");
    if (!cvs) return;
    cvs.width = window.innerWidth;
    cvs.height = window.innerHeight;
    const ctx = cvs.getContext("2d");
    const colors = ["#ff5d9e", "#fbbf24", "#34d399", "#38bdf8", "#a78bfa", "#fb7185"];
    const parts = Array.from({ length: count }, () => ({
      x: cvs.width * (0.15 + Math.random() * 0.7),
      y: cvs.height * 0.3,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 10,
      size: 7 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
    }));
    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      let alive = false;
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.34; p.rot += p.vr; p.life -= 0.012;
        if (p.life > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
      frame += 1;
      if (alive && frame < 110) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, cvs.width, cvs.height);
    }
    requestAnimationFrame(tick);
  }

  // ── 저장/불러오기 ──
  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        lang: state.lang,
        stage: state.stage,
        mode: state.mode,
        series: state.series,
        stars: state.stars,
        gameStars: state.gameStars,
        unlockedStickers: state.unlockedStickers,
      }));
    } catch (_) {}
  }

  function loadProgress() {
    try {
      const d = JSON.parse(localStorage.getItem(STORAGE_KEY) || localStorage.getItem("kids_math_play_v2") || "null");
      if (d) {
        if (["ko", "en", "vi", "all"].includes(d.lang)) state.lang = d.lang;
        if ([1, 2, 3].includes(Number(d.stage))) state.stage = Number(d.stage);
        if (["count", "add", "sub", "mul", "div", "compare"].includes(d.mode)) state.mode = d.mode;
        if (["all", "teenieping", "pinkfong"].includes(d.series)) state.series = d.series;
        state.stars = Number(d.stars) || 0;
        state.gameStars = Number(d.gameStars) || 0;
        state.unlockedStickers = Number(d.unlockedStickers) || 0;
      }
    } catch (_) {}
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function renderMediaHtml(item) {
    if (item && item.photo) {
      return `<img src="${item.photo}" alt="${item.en || item.ko || ""}" loading="lazy" />`;
    }
    return `<span>${(item && item.emoji) || "🌟"}</span>`;
  }

  // ── 공통 별 적립 & 별 5개 댄스 파티 엔진 (전 과목 공유!) ──
  function updateAllStarsUi() {
    const mod = state.stars % 5;
    ["homeStarSlots", "starSlots", "hgStarSlots", "enStarSlots", "wStarSlots"].forEach((id) => {
      const wrap = $(id);
      if (!wrap) return;
      wrap.querySelectorAll(".star-slot").forEach((el, idx) => {
        const filled = idx < mod;
        el.textContent = filled ? "⭐" : "☆";
        el.classList.toggle("filled", filled);
      });
    });
    if ($("stickerCountText")) $("stickerCountText").textContent = String(state.unlockedStickers);
    updateGameGatesUi();
  }

  function updateGameGatesUi() {
    if ($("gameStarsCount")) $("gameStarsCount").textContent = String(state.gameStars);
    const isEn = state.lang === "en";
    const isVi = state.lang === "vi";
    Object.entries(GAMES_CATALOG).forEach(([key, g]) => {
      const card = document.querySelector(`[data-game-gate="${key}"]`);
      const pill = $(g.pillId);
      const ready = state.gameStars >= g.cost;
      if (card) {
        card.classList.toggle("locked-game", !ready);
        card.classList.toggle("unlocked-ready", ready);
      }
      if (pill) {
        pill.textContent = ready
          ? (isEn ? `🔓 PLAY! ⭐${g.cost}` : isVi ? `🔓 CHƠI! ⭐${g.cost}` : `🔓 열림! ⭐${g.cost}`)
          : `🔒 ⭐ ${state.gameStars}/${g.cost}`;
      }
    });
  }

  function formatTimer(sec) {
    const m = Math.floor(Math.max(0, sec) / 60);
    const s = Math.max(0, sec) % 60;
    return `⏱️ ${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function stopGameTimer() {
    if (gameTimerId) {
      clearInterval(gameTimerId);
      gameTimerId = null;
    }
    gameRemainingSec = 0;
  }

  function startGameTimer(mins) {
    stopGameTimer();
    gameRemainingSec = Math.max(60, mins * 60);
    const renderT = () => {
      const txt = formatTimer(gameRemainingSec);
      if ($("gameTimerBadge")) $("gameTimerBadge").textContent = txt;
      if ($("rainTimerBadge")) $("rainTimerBadge").textContent = txt;
    };
    renderT();
    gameTimerId = window.setInterval(() => {
      gameRemainingSec -= 1;
      renderT();
      if (gameRemainingSec <= 0) {
        stopGameTimer();
        showView("home");
        openGateModal({
          icon: "⏰🌟",
          title: state.lang === "en" ? "Playtime is up! Great fun!" : state.lang === "vi" ? "Hết giờ chơi rồi!" : "⏰ 신나게 놀았다! 이제 공부 타임!",
          desc: state.lang === "en"
            ? "Earn more study stars ⭐ in Math, Hangul, ABC or Words to play again!"
            : state.lang === "vi"
              ? "Bé học thêm để gom sao ⭐ rồi lại chơi tiếp nhé!"
              : "숫자·한글·영어·단어 공부에서 별 ⭐을 모아 또 신나게 놀자!",
          pct: 100,
        });
      }
    }, 1000);
  }

  function openGateModal({ icon, title, desc, pct = 0 }) {
    if ($("gateModalIcon")) $("gateModalIcon").textContent = icon;
    if ($("gateModalTitle")) $("gateModalTitle").textContent = title;
    if ($("gateModalDesc")) $("gateModalDesc").textContent = desc;
    if ($("gateProgressFill")) $("gateProgressFill").style.width = `${Math.min(100, Math.max(0, pct))}%`;
    if ($("gateModal")) $("gateModal").classList.remove("hidden");
  }

  function tryEnterGame(gameKey) {
    const g = GAMES_CATALOG[gameKey];
    if (!g) return;
    const isEn = state.lang === "en";
    const isVi = state.lang === "vi";
    const title = isEn ? g.en : isVi ? g.vi : g.ko;

    if (state.gameStars < g.cost) {
      const need = g.cost - state.gameStars;
      playGentleTry();
      openGateModal({
        icon: "🔒⭐",
        title: isEn ? `Need ${need} more ⭐ for ${title}!` : isVi ? `Cần thêm ${need} ⭐ để mở ${title}!` : `${title} 열려면 별 ⭐ ${need}개 더 필요해요!`,
        desc: isEn
          ? `You have ⭐${state.gameStars} / ⭐${g.cost}. Solve fun puzzles to unlock ${g.mins} mins of playtime!`
          : isVi
            ? `Bé đang có ⭐${state.gameStars} / ⭐${g.cost}. Học thêm để mở ${g.mins} phút chơi nhé!`
            : `지금 별 ⭐${state.gameStars}개 모았어요! (${g.cost}개 모으면 ${g.mins}분 게임 오픈!)`,
        pct: Math.round((state.gameStars / g.cost) * 100),
      });
      return;
    }

    // ⭐ 별 지불 → 게임 입장권 발동 + 타이머 시작!
    state.gameStars -= g.cost;
    state.activeGame = gameKey;
    saveProgress();
    updateAllStarsUi();
    playSuccessFanfare();

    if (gameKey === "rain") {
      showView("rain");
      startGameTimer(g.mins);
    } else {
      if ($("gamePlayerTitle")) $("gamePlayerTitle").textContent = title;
      showView("game");
      if ($("gameIframe")) $("gameIframe").src = g.url;
      startGameTimer(g.mins);
    }
  }

  function updateRewardSongLabel() {
    const mb = window.KidsMusicBox;
    if (!mb) return;
    const song = mb.currentSong();
    const title = state.lang === "vi" ? song.vi : song.ko;
    if ($("rewardSongTag")) {
      $("rewardSongTag").textContent = state.lang === "en"
        ? `🎶 5-Star Dance Party! ${song.ko}`
        : state.lang === "vi"
          ? `🎶 Tiệc nhảy 5 sao! ${song.vi}`
          : `🎶 별 5개 댄스 파티! ${title}`;
    }
  }
  window.onKidsSongChange = () => updateRewardSongLabel();

  function awardStar(nextActionCallback, allowMathLevelUp = false, addGameStar = true) {
    playSuccessFanfare();
    launchConfetti(65);
    speakRandomWin();

    state.stars += 1;
    if (addGameStar) state.gameStars += 1;
    const gotSticker = state.stars % 5 === 0;
    if (gotSticker && state.unlockedStickers < CHARS.length) {
      state.unlockedStickers += 1;
    }
    saveProgress();
    updateAllStarsUi();

    if (gotSticker) {
      state.afterRewardCb = nextActionCallback;
      const idx = Math.min(CHARS.length - 1, Math.max(0, state.unlockedStickers - 1));
      const ch = CHARS[idx];
      const leftFriend = CHARS[(idx + 1) % CHARS.length];
      const rightFriend = CHARS.find((c) => c.id === "babyshark" && c.id !== ch.id) || CHARS[(idx + 2) % CHARS.length];
      $("rewardStickerBig").innerHTML = ch.svg;
      if ($("rewardDancerLeft") && leftFriend) $("rewardDancerLeft").innerHTML = leftFriend.svg;
      if ($("rewardDancerRight") && rightFriend) $("rewardDancerRight").innerHTML = rightFriend.svg;

      const lastChCode = ch.ko.charCodeAt(ch.ko.length - 1);
      const hasJong = lastChCode >= 0xac00 && lastChCode <= 0xd7a3 && (lastChCode - 0xac00) % 28 !== 0;
      $("rewardTitle").textContent = state.lang === "en"
        ? `Woohoo! Dance with ${ch.vi}!`
        : state.lang === "vi"
          ? `Bé giỏi quá! Nhảy cùng ${ch.vi}!`
          : `최고예요! '${ch.ko}'${hasJong ? "이랑" : "랑"} 신나게 춤춰요!`;

      const canLvlUp = allowMathLevelUp && state.view === "math" && state.stage < 3;
      const lvlBtn = $("btnLevelUpNext");
      if (canLvlUp) {
        lvlBtn.classList.remove("hidden");
        const nextSt = state.stage + 1;
        lvlBtn.textContent = nextSt === 2
          ? (state.lang === "en" ? "🚀 Level 2!" : state.lang === "vi" ? "🚀 Lên Bước 2!" : "🚀 2단계로 올라가기!")
          : (state.lang === "en" ? "👑 Level 3 (Mental Math!)" : state.lang === "vi" ? "👑 Bước 3 (Chỉ số!)" : "👑 3단계(초1 숫자만!) 도전!");
        $("rewardSub").textContent = state.lang === "en"
          ? "You earned 5 stars! Ready for the next level?"
          : state.lang === "vi"
            ? "Đủ 5 sao rồi! Lên bước khó hơn nhé!"
            : "별 5개를 다 모았어요! 신나게 춤추고 다음 단계 도전할까요?";
      } else {
        lvlBtn.classList.add("hidden");
        $("rewardSub").textContent = state.lang === "en"
          ? "5 stars unlocked a brand-new sticker friend!"
          : state.lang === "vi"
            ? "Đủ 5 sao mở thêm 1 bạn mới rồi!"
            : "별 5개 완성! 새 캐릭터 스티커 선물이 열렸어요!";
      }

      setTimeout(() => {
        $("rewardModal").classList.remove("hidden");
        launchConfetti(115);
        if (window.KidsMusicBox) {
          const prefer = ch.series === "pinkfong" ? "babyshark" : ch.series === "teenieping" ? "hachuping" : null;
          window.KidsMusicBox.startPartyDance(prefer);
          updateRewardSongLabel();
        }
        speakStickerGift();
      }, 900);
    } else {
      setTimeout(() => {
        if (typeof nextActionCallback === "function") nextActionCallback();
      }, 1750);
    }
  }

  // ── 다국어 UI 라벨 적용 ──
  function applyGlobalLabels() {
    const l = state.lang;
    const isVi = l === "vi";
    const isEn = l === "en";

    if ($("lblBackHome")) $("lblBackHome").textContent = isEn ? "Back" : isVi ? "Quay lại" : "뒤로";
    $("appTitle").textContent = isEn ? "Sparkle Academy" : isVi ? "Học Viện Nhí" : "반짝 아카데미";
    $("homeWelcomeTitle").textContent = isEn
      ? "Hi! What shall we play & learn today?"
      : isVi
        ? "Chào bé! Hôm nay mình học chơi gì nào?"
        : "안녕! 오늘 무엇을 놀며 배울까?";
    $("homeWelcomeSub").innerHTML = isEn
      ? `Ages 5~7 · ${flagHtml("ko")} Korean · ${flagHtml("en")} English · ${flagHtml("vi")} Vietnamese`
      : isVi
        ? `5 tuổi ~ Lớp 1 · ${flagHtml("ko")} Hàn · ${flagHtml("en")} Anh · ${flagHtml("vi")} Việt`
        : `5세 ~ 초1 · ${flagHtml("ko")} 한국어 · ${flagHtml("en")} 영어 · ${flagHtml("vi")} 베트남어`;
    $("homeStarHint").textContent = isEn ? "5 stars = Dance Party!" : isVi ? "Đủ 5 sao = Tiệc nhảy!" : "별 5개 모으면 댄스 파티!";

    $("hubTitleMath").textContent = isEn ? "Math Playground" : isVi ? "Toán Tư Duy" : "숫자 · 연산 놀이터";
    $("hubDescMath").textContent = isEn ? "Count · Add · Sub · Multiply · Divide" : isVi ? "Đếm · Cộng · Trừ · Nhân · Chia" : "세기 · 더하기 · 빼기 · 곱하기 · 나누기";
    $("hubTitleHangul").textContent = isEn ? "Korean Hangul" : isVi ? "Chữ Cái Tiếng Hàn" : "한글 자음 · 모음";
    $("hubDescHangul").textContent = isEn ? "14 Consonants · 10 Vowels · Quiz" : isVi ? "14 Phụ âm · 10 Nguyên âm · Đố vui" : "자음 14 · 모음 10 · 소리 퀴즈";
    $("hubTitleAlpha").textContent = isEn ? "English A~Z Phonics" : isVi ? "Tiếng Anh A~Z" : "영어 알파벳 파닉스";
    $("hubDescAlpha").textContent = isEn ? "Native Audio · Animal Words · Quiz" : isVi ? "Phát âm chuẩn Mỹ · Từ vựng · Đố vui" : "A~Z 원어민 발음 · 동물 단어 · 퀴즈";
    $("hubTitleWords").textContent = isEn ? "Animal Photos & Words" : isVi ? "Thẻ Ảnh Động Vật" : "동물사진 · 단어 게임";
    $("hubDescWords").textContent = isEn ? "16 Real Animal Photos · 3-Lang Game" : isVi ? "16 Ảnh Thật · Game 3 Ngôn Ngữ" : "실제 동물 사진 16종 · 한·영·베 맞추기";

    if ($("gamesHubTitle")) $("gamesHubTitle").textContent = isEn ? "🎮 Star Reward Games" : isVi ? "🎮 Đổi Sao Chơi Game" : "🎮 별 보상 게임 놀이터";
    if ($("gTitleRain")) $("gTitleRain").textContent = isEn ? "Word Rain Mic" : isVi ? "Mưa Từ Vựng" : "단어 비 말하기";
    if ($("gDescRain")) $("gDescRain").textContent = isEn ? "⭐3 · 3 min play" : isVi ? "⭐3 · Chơi 3 phút" : "⭐3 · 3분 놀기";
    if ($("gTitleColoring")) $("gTitleColoring").textContent = isEn ? "Magic Coloring" : isVi ? "Tô Màu" : "마법 색칠놀이";
    if ($("gDescColoring")) $("gDescColoring").textContent = isEn ? "⭐5 · 5 min play" : isVi ? "⭐5 · Chơi 5 phút" : "⭐5 · 5분 놀기";
    if ($("gTitleRun")) $("gTitleRun").textContent = isEn ? "Kkoryong Run" : isVi ? "Chạy Nhảy" : "꼬룡이 달리기";
    if ($("gDescRun")) $("gDescRun").textContent = isEn ? "⭐8 · 5 min play" : isVi ? "⭐8 · Chơi 5 phút" : "⭐8 · 5분 놀기";
    if ($("gTitleDefense")) $("gTitleDefense").textContent = isEn ? "Village Defense" : isVi ? "Thủ Thành" : "마을 디펜스";
    if ($("gDescDefense")) $("gDescDefense").textContent = isEn ? "⭐10 · 7 min play" : isVi ? "⭐10 · Chơi 7 phút" : "⭐10 · 7분 놀기";
    if ($("btnGateGoStudy")) $("btnGateGoStudy").textContent = isEn ? "🔢 Go Study & Earn Stars!" : isVi ? "🔢 Đi học gom sao nào!" : "🔢 지금 공부해서 별 모으기!";
    if ($("btnGateClose")) $("btnGateClose").textContent = isEn ? "Back to Home" : isVi ? "Về trang chủ" : "홈으로 돌아가기";
    if (state.activeGame && GAMES_CATALOG[state.activeGame] && $("gamePlayerTitle")) {
      const g = GAMES_CATALOG[state.activeGame];
      $("gamePlayerTitle").textContent = isEn ? g.en : isVi ? g.vi : g.ko;
    }

    $("btnStage1").textContent = isEn ? "🐣 Lv.1 Pictures" : isVi ? "🐣 Bước 1 (Hình)" : "🐣 1단계 (그림)";
    $("btnStage2").textContent = isEn ? "🌼 Lv.2 Bigger" : isVi ? "🌼 Bước 2 (Mở rộng)" : "🌼 2단계 (확장)";
    $("btnStage3").textContent = isEn ? "👑 Lv.3 Numbers!" : isVi ? "👑 Bước 3 (Chỉ số!)" : "👑 3단계 (초1 숫자만!)";

    $("lblTabCount").textContent = isEn ? "Count" : isVi ? "Đếm" : "세기";
    $("lblTabAdd").textContent = isEn ? "Add" : isVi ? "Cộng" : "더하기";
    $("lblTabSub").textContent = isEn ? "Sub" : isVi ? "Trừ" : "빼기";
    $("lblTabMul").textContent = isEn ? "Multiply" : isVi ? "Nhân" : "곱하기";
    $("lblTabDiv").textContent = isEn ? "Divide" : isVi ? "Chia" : "나누기";
    $("lblTabCompare").textContent = isEn ? "Bigger?" : isVi ? "So sánh" : "누가 커?";

    $("btnSkipQ").textContent = isEn ? "⏭️ Next" : isVi ? "⏭️ Câu khác" : "⏭️ 다른 문제";
    $("btnDemoAnim").textContent = state.stage === 3
      ? (isEn ? "💡 Picture Hint" : isVi ? "💡 Xem hình gợi ý" : "💡 그림 힌트 잠깐 보기")
      : (isEn ? "✨ Count Along" : isVi ? "✨ Đếm lại" : "✨ 하나씩 세어보기");

    const seriesBtn = $("btnSeriesCycle");
    if (seriesBtn) {
      const cnt = getSeriesPool().length;
      if (state.series === "teenieping") seriesBtn.textContent = isEn ? `🎀 Teenieping (${cnt})` : isVi ? `🎀 Teenieping (${cnt})` : `🎀 티니핑 (${cnt})`;
      else if (state.series === "pinkfong") seriesBtn.textContent = isEn ? `🦈 Pinkfong (${cnt})` : isVi ? `🦈 Pinkfong (${cnt})` : `🦈 핑크퐁 (${cnt})`;
      else seriesBtn.textContent = isEn ? `🌈 All (${cnt})` : isVi ? `🌈 Tất cả (${cnt})` : `🌈 전체 (${cnt})`;
    }

    $("sbTitle").textContent = isEn
      ? `🎁 Stickers (${state.unlockedStickers}/${CHARS.length})`
      : isVi
        ? `🎁 Bộ sưu tập (${state.unlockedStickers}/${CHARS.length})`
        : `🎁 인기 캐릭터 스티커 (${state.unlockedStickers}/${CHARS.length})`;
    $("btnCloseReward").textContent = isEn ? "💖 Keep Playing!" : isVi ? "💖 Chơi tiếp nào!" : "💖 계속 놀기!";
    $("btnRewardNextSong").textContent = isEn ? "🎶 Next Dance Song!" : isVi ? "🎶 Đổi bài hát nhảy!" : "🎶 다른 동요로 춤추기!";

    document.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.lang === state.lang));
    document.querySelectorAll(".stage-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.stage) === state.stage));
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === state.mode));

    updateAllStarsUi();
    updateRewardSongLabel();
  }

  // ── 뷰(대시보드 화면) 전환 + 휴대폰/브라우저 뒤로가기(History API) 100% 연동 ──
  function showView(viewName, fromPopState = false) {
    const prevView = state.view;
    state.view = viewName;
    if (window.KidsMusicBox) window.KidsMusicBox.stop();
    const map = {
      home: "viewHome",
      math: "viewMath",
      hangul: "viewHangul",
      alpha: "viewAlpha",
      words: "viewWords",
      game: "viewGame",
      rain: "viewRain",
    };
    Object.entries(map).forEach(([k, id]) => {
      const el = $(id);
      if (el) el.classList.toggle("hidden", k !== viewName);
    });
    // 게임 화면을 벗어나면 타이머·iframe·단어비 마이크를 깔끔하게 정지!
    if (viewName !== "game" && viewName !== "rain") {
      stopGameTimer();
    }
    if (viewName !== "game" && $("gameIframe") && $("gameIframe").src !== "about:blank") {
      $("gameIframe").src = "about:blank";
      state.activeGame = null;
    }
    if (viewName !== "rain" && window.KidsWordRain) {
      window.KidsWordRain.onLeave();
    }
    const isSub = viewName !== "home";
    document.body.classList.toggle("in-subview", isSub);
    if ($("btnBackHome")) $("btnBackHome").classList.toggle("hidden", !isSub);

    // 브라우저/휴대폰 물리 뒤로가기 지원 (대시보드 → 학습화면 이동 시 히스토리 쌓기)
    if (!fromPopState && prevView !== viewName && window.history && window.history.pushState) {
      try {
        window.history.pushState({ view: viewName }, "", `#${viewName}`);
      } catch (_) {}
    }

    if (viewName === "math") {
      if (!state.q) nextMathQuestion();
      else renderMathQuestion();
    } else if (viewName === "hangul") {
      renderHangulView();
    } else if (viewName === "alpha") {
      renderAlphaView();
    } else if (viewName === "words") {
      renderWordsView();
    } else if (viewName === "rain" && window.KidsWordRain) {
      window.KidsWordRain.onEnter();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // =========================================================================
  // 🔢 MODULE 1: 숫자 · 사칙연산 놀이터 (세기 · 더하기 · 빼기 · 곱하기 · 나누기 · 비교)
  // =========================================================================
  let firstCharLaunch = true;
  let lastCharId = null;

  function getSeriesPool() {
    if (state.series === "teenieping") return CHARS.filter((c) => c.series === "teenieping");
    if (state.series === "pinkfong") return CHARS.filter((c) => c.series === "pinkfong");
    return CHARS;
  }

  function pickChar() {
    const activePool = getSeriesPool();
    if (!activePool.length) return { id: "hachuping", ko: "하츄핑", vi: "Hachuping", bg: "#fff0f6", border: "#ff5d9e", svg: "🎀" };
    if (firstCharLaunch) {
      firstCharLaunch = false;
      const hero = activePool.find((c) => c.id === "hachuping") || activePool[0];
      lastCharId = hero.id;
      return hero;
    }
    const pool = activePool.filter((c) => c.id !== lastCharId);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || activePool[0];
    lastCharId = chosen.id;
    return chosen;
  }

  function makeChoices(answer, minVal = 1, maxVal = 10) {
    const set = new Set([answer]);
    const low = Math.max(1, minVal);
    const high = Math.max(answer + 3, maxVal);
    let guard = 0;
    while (set.size < 3 && guard < 50) {
      guard += 1;
      // Near-answer distractors feel natural for multiplication/division too!
      const delta = randInt(-4, 4);
      const cand = Math.max(low, Math.min(high, answer + delta));
      if (cand !== answer && cand >= 1) set.add(cand);
    }
    while (set.size < 3) set.add(randInt(low, high));
    return Array.from(set).sort(() => Math.random() - 0.5);
  }

  function nextMathQuestion() {
    state.solved = false;
    state.countedSet = new Set();
    state.lv3HintOpen = false;
    const ch = pickChar();

    let effMode = state.mode;
    if (state.stage === 3 && effMode === "count") {
      effMode = "add";
      state.mode = "add";
      applyGlobalLabels();
    }

    if (effMode === "count") {
      const maxN = state.stage === 1 ? 5 : 10;
      const ans = randInt(1, maxN);
      state.q = {
        type: "count", char: ch, answer: ans, choices: makeChoices(ans, 1, maxN),
        koPrompt: `${ch.ko}를 하나씩 톡톡 눌러서 세어보자! 몇일까?`,
        enPrompt: `Tap each ${ch.vi} to count! How many?`,
        viPrompt: `Chạm từng bạn ${ch.vi} để đếm nhé! Có mấy bạn?`,
      };
    } else if (effMode === "add") {
      const maxTotal = state.stage === 1 ? 5 : state.stage === 2 ? 10 : 20;
      const minTotal = state.stage === 3 ? 6 : 2;
      const total = randInt(minTotal, maxTotal);
      const a = randInt(1, total - 1);
      const b = total - a;
      state.q = {
        type: "add", char: ch, a, b, answer: total, choices: makeChoices(total, 2, maxTotal),
        koPrompt: state.stage === 3 ? `👑 초1 암산! ${a} + ${b} = 얼마일까?` : `${ch.ko} ${a} + ${b} 만나면 모두 몇일까?`,
        enPrompt: state.stage === 3 ? `👑 Mental Math! ${a} + ${b} = ?` : `${a} + ${b} = How many in all?`,
        viPrompt: state.stage === 3 ? `👑 Tính nhẩm! ${a} + ${b} = mấy?` : `${a} cộng ${b} là tất cả mấy bạn nhỉ?`,
      };
    } else if (effMode === "sub") {
      const maxA = state.stage === 1 ? 5 : state.stage === 2 ? 10 : 20;
      const minA = state.stage === 3 ? 6 : 2;
      const a = randInt(minA, maxA);
      const b = randInt(1, a - 1);
      const ans = a - b;
      state.q = {
        type: "sub", char: ch, a, b, answer: ans, choices: makeChoices(ans, 1, maxA),
        koPrompt: state.stage === 3 ? `👑 초1 암산! ${a} − ${b} = 얼마일까?` : `${ch.ko} ${a}에서 ${b}이 뿅 사라졌어! 몇 남았을까?`,
        enPrompt: state.stage === 3 ? `👑 Mental Math! ${a} − ${b} = ?` : `${a} minus ${b} — how many left?`,
        viPrompt: state.stage === 3 ? `👑 Tính nhẩm! ${a} − ${b} = mấy?` : `Có ${a} bạn, đi mất ${b} bạn! Còn mấy bạn?`,
      };
    } else if (effMode === "mul") {
      // ✖️ 곱하기: Lv.1 (2~3 × 2~3 묶음 그림), Lv.2 (2~5 × 2~4 묶음), Lv.3 (초1~초2 구구단 2~9단 숫자만!)
      const a = state.stage === 1 ? randInt(2, 3) : state.stage === 2 ? randInt(2, 5) : randInt(2, 9);
      const b = state.stage === 1 ? randInt(2, 3) : state.stage === 2 ? randInt(2, 4) : randInt(2, 9);
      const ans = a * b;
      state.q = {
        type: "mul", char: ch, a, b, answer: ans, choices: makeChoices(ans, 2, ans + 6),
        koPrompt: state.stage === 3 ? `👑 구구단 도전! ${a} × ${b} = 얼마일까?` : `${ch.ko} ${a}명씩 ${b}묶음! 모두 몇 명일까?`,
        enPrompt: state.stage === 3 ? `👑 Multiply! ${a} × ${b} = ?` : `${b} groups of ${a} — how many in total?`,
        viPrompt: state.stage === 3 ? `👑 Phép nhân! ${a} × ${b} = mấy?` : `${b} nhóm, mỗi nhóm ${a} bạn! Có tất cả mấy bạn?`,
      };
    } else if (effMode === "div") {
      // ➗ 나누기: 똑같이 나누어 떨어지는 초1 맞춤 문제!
      const groups = state.stage === 1 ? randInt(2, 3) : state.stage === 2 ? randInt(2, 4) : randInt(2, 9);
      const perGroup = state.stage === 1 ? randInt(1, 3) : state.stage === 2 ? randInt(2, 4) : randInt(2, 9);
      const total = groups * perGroup;
      state.q = {
        type: "div", char: ch, a: total, b: groups, answer: perGroup, choices: makeChoices(perGroup, 1, Math.max(6, perGroup + 3)),
        koPrompt: state.stage === 3 ? `👑 나눗셈 도전! ${total} ÷ ${groups} = 얼마일까?` : `${ch.ko} ${total}명을 바구니 ${groups}개에 똑같이 나누면 한 바구니에 몇 명?`,
        enPrompt: state.stage === 3 ? `👑 Divide! ${total} ÷ ${groups} = ?` : `Share ${total} equally into ${groups} baskets! How many in each?`,
        viPrompt: state.stage === 3 ? `👑 Phép chia! ${total} ÷ ${groups} = mấy?` : `Chia đều ${total} bạn vào ${groups} giỏ! Mỗi giỏ có mấy bạn?`,
      };
    } else {
      const maxN = state.stage === 1 ? 5 : state.stage === 2 ? 10 : 20;
      const a = randInt(1, maxN);
      let b = randInt(1, maxN);
      while (b === a) b = randInt(1, maxN);
      state.q = {
        type: "compare", char: ch, a, b, answer: a > b ? "A" : "B",
        koPrompt: state.stage === 3 ? `👑 어느 숫자가 더 클까? 큰 숫자를 톡 눌러봐!` : `어느 쪽에 ${ch.ko}가 더 많을까? 톡 눌러봐!`,
        enPrompt: state.stage === 3 ? `👑 Which number is bigger? Tap it!` : `Which side has more? Tap it!`,
        viPrompt: state.stage === 3 ? `👑 Số nào lớn hơn nhỉ? Bấm vào nhé!` : `Bên nào có nhiều bạn hơn nhỉ? Bấm vào nhé!`,
      };
    }

    renderMathQuestion();
    speakMathPrompt(state.q.type);
  }

  function renderMathPromptText() {
    const q = state.q;
    if (!q) return;
    if (state.lang === "en") {
      $("promptMain").textContent = q.enPrompt;
      $("promptSub").textContent = "";
    } else if (state.lang === "vi") {
      $("promptMain").textContent = q.viPrompt;
      $("promptSub").textContent = "";
    } else if (state.lang === "all") {
      $("promptMain").textContent = q.koPrompt;
      $("promptSub").textContent = `${q.enPrompt} · ${q.viPrompt}`;
    } else {
      $("promptMain").textContent = q.koPrompt;
      $("promptSub").textContent = "";
    }
  }

  function renderMathEquation(solvedAnswer = null) {
    const eq = $("equationBar");
    const q = state.q;
    eq.innerHTML = "";
    if (!q || q.type === "compare" || (state.stage === 3 && !state.lv3HintOpen)) {
      eq.style.display = "none";
      return;
    }
    eq.style.display = "flex";
    const ansText = solvedAnswer !== null ? String(solvedAnswer) : "?";
    const ansCls = solvedAnswer !== null ? "eq-chip eq-solved" : "eq-chip eq-q";
    const opMap = { add: "+", sub: "−", mul: "×", div: "÷" };
    if (q.type === "count") {
      const cnt = state.countedSet.size;
      eq.innerHTML = `<span class="eq-chip">${q.char.ko}</span><span class="eq-chip eq-op">=</span><span class="${ansCls}">${solvedAnswer !== null ? solvedAnswer : (cnt > 0 ? cnt : "?")}</span>`;
    } else {
      eq.innerHTML = `<span class="eq-chip">${q.a}</span><span class="eq-chip eq-op">${opMap[q.type]}</span><span class="eq-chip">${q.b}</span><span class="eq-chip eq-op">=</span><span class="${ansCls}">${ansText}</span>`;
    }
  }

  function makeCharToken(ch, idx, sizeCls = "", clickable = true) {
    const tk = document.createElement("button");
    tk.type = "button";
    tk.className = `item-token ${sizeCls}`;
    tk.style.background = ch.bg;
    tk.style.borderColor = ch.border;
    tk.style.animationDelay = `${Math.min(idx, 12) * 0.04}s`;
    tk.innerHTML = ch.svg;
    if (clickable) {
      tk.addEventListener("click", () => {
        if (!state.countedSet.has(idx)) {
          state.countedSet.add(idx);
          const n = state.countedSet.size;
          tk.classList.add("counted");
          tk.innerHTML = `${ch.svg}<span class="count-badge">${n}</span>`;
          playCountPop(n);
          speakCountNum(n);
          if (state.q && state.q.type === "count") renderMathEquation(state.solved ? state.q.answer : null);
        }
      });
    }
    return tk;
  }

  function renderMathQuestion() {
    const q = state.q;
    if (!q) return;
    renderMathPromptText();
    renderMathEquation(state.solved ? q.answer : null);
    applyGlobalLabels();

    const stage = $("visualStage");
    const choices = $("choicesGrid");
    stage.innerHTML = "";
    choices.innerHTML = "";

    const isPureNum = state.stage === 3 && !state.lv3HintOpen;
    const opMap = { add: "+", sub: "−", mul: "×", div: "÷" };

    if (isPureNum && q.type !== "compare") {
      // 👑 3단계 초1 순수 숫자 암산 무대 (캐릭터 0개!)
      const wrap = document.createElement("div");
      wrap.className = "pure-math-stage";
      const badge = state.lang === "en" ? "👑 Lv.3 Mental Math!" : state.lang === "vi" ? "👑 Bước 3 · Tính nhẩm!" : "👑 3단계 · 그림 없이 초1 암산!";
      wrap.innerHTML = `
        <div class="pure-badge">${badge}</div>
        <div class="pure-eq-row">
          <div class="pure-num-card n-a">${q.a}</div>
          <div class="pure-op">${opMap[q.type]}</div>
          <div class="pure-num-card n-b">${q.b}</div>
          <div class="pure-op">=</div>
          <div class="pure-num-card ${state.solved ? "n-solved" : "n-q"}" id="pureAnswerCard">${state.solved ? q.answer : "?"}</div>
        </div>
      `;
      stage.appendChild(wrap);
    } else if (q.type === "count") {
      const grid = document.createElement("div");
      grid.className = "count-grid";
      const cls = q.answer > 5 ? "dense" : "";
      for (let i = 0; i < q.answer; i += 1) grid.appendChild(makeCharToken(q.char, i, cls, true));
      stage.appendChild(grid);
    } else if (q.type === "add") {
      const wrap = document.createElement("div");
      wrap.className = "add-stage";
      const cls = q.a + q.b > 5 ? "dense" : "";
      const bL = document.createElement("div");
      bL.className = "basket b-left";
      const iL = document.createElement("div");
      iL.className = "basket-items";
      for (let i = 0; i < q.a; i += 1) iL.appendChild(makeCharToken(q.char, i, q.a > 3 ? "dense" : cls, true));
      bL.appendChild(iL);
      bL.innerHTML += `<span class="basket-num-tag">${q.a}</span>`;

      const op = document.createElement("div");
      op.className = "op-circle";
      op.textContent = "+";

      const bR = document.createElement("div");
      bR.className = "basket b-right";
      const iR = document.createElement("div");
      iR.className = "basket-items";
      for (let j = 0; j < q.b; j += 1) iR.appendChild(makeCharToken(q.char, q.a + j, q.b > 3 ? "dense" : cls, true));
      bR.appendChild(iR);
      bR.innerHTML += `<span class="basket-num-tag">${q.b}</span>`;

      wrap.appendChild(bL); wrap.appendChild(op); wrap.appendChild(bR);
      stage.appendChild(wrap);
    } else if (q.type === "sub") {
      const banner = document.createElement("div");
      banner.className = "sub-banner";
      banner.textContent = state.lang === "en" ? `${q.a} start · ${q.b} went away! 💨`
        : state.lang === "vi" ? `Có ${q.a} bạn · Đi mất ${q.b} bạn! 💨`
          : `처음 ${q.a}명에서 ${q.b}명이 뿅 사라졌어요! 💨`;
      stage.appendChild(banner);
      const grid = document.createElement("div");
      grid.className = "count-grid";
      const cls = q.a > 5 ? "dense" : "";
      const tokens = [];
      for (let i = 0; i < q.a; i += 1) {
        const isGone = i >= q.a - q.b;
        const tk = makeCharToken(q.char, i, cls, !isGone);
        tokens.push({ tk, isGone });
        grid.appendChild(tk);
      }
      stage.appendChild(grid);
      setTimeout(() => {
        if (state.q !== q) return;
        let delay = 0;
        tokens.forEach((item) => {
          if (item.isGone) {
            setTimeout(() => {
              if (state.q !== q) return;
              item.tk.classList.add("removed");
              playPopOut();
            }, delay);
            delay += 220;
          }
        });
      }, 340);
    } else if (q.type === "mul") {
      // ✖️ 곱하기 묶음 그림: a명씩 b묶음!
      const banner = document.createElement("div");
      banner.className = "sub-banner";
      banner.textContent = state.lang === "en" ? `${q.a} in each group × ${q.b} groups`
        : state.lang === "vi" ? `Mỗi nhóm ${q.a} bạn × ${q.b} nhóm`
          : `${q.a}명씩 ${q.b}묶음 = ${q.a} × ${q.b}`;
      stage.appendChild(banner);

      const pods = document.createElement("div");
      pods.className = "groups-stage";
      const sizeCls = q.a * q.b > 9 ? "mini" : "dense";
      let idx = 0;
      for (let g = 0; g < q.b; g += 1) {
        const pod = document.createElement("div");
        pod.className = "group-pod";
        const items = document.createElement("div");
        items.className = "group-pod-items";
        for (let k = 0; k < q.a; k += 1) {
          items.appendChild(makeCharToken(q.char, idx++, sizeCls, true));
        }
        const tag = document.createElement("span");
        tag.className = "group-pod-tag";
        tag.textContent = `${g + 1}묶음 (${q.a})`;
        pod.appendChild(items);
        pod.appendChild(tag);
        pods.appendChild(pod);
      }
      stage.appendChild(pods);
    } else if (q.type === "div") {
      // ➗ 나누기 바구니 그림: 총 total(q.a)명을 b개 바구니에 똑같이 나누기!
      const banner = document.createElement("div");
      banner.className = "sub-banner";
      banner.textContent = state.lang === "en" ? `${q.a} shared into ${q.b} baskets → How many in 1 basket?`
        : state.lang === "vi" ? `Chia ${q.a} bạn vào ${q.b} giỏ → Mỗi giỏ có mấy bạn?`
          : `총 ${q.a}명을 바구니 ${q.b}개에 똑같이 나누면?`;
      stage.appendChild(banner);

      const pods = document.createElement("div");
      pods.className = "groups-stage";
      const sizeCls = q.a > 9 ? "mini" : "dense";
      let idx = 0;
      for (let g = 0; g < q.b; g += 1) {
        const pod = document.createElement("div");
        pod.className = "group-pod div-pod";
        const items = document.createElement("div");
        items.className = "group-pod-items";
        for (let k = 0; k < q.answer; k += 1) {
          items.appendChild(makeCharToken(q.char, idx++, sizeCls, true));
        }
        const tag = document.createElement("span");
        tag.className = "group-pod-tag";
        tag.textContent = state.lang === "en" ? `Basket ${g + 1}` : state.lang === "vi" ? `Giỏ ${g + 1}` : `바구니 ${g + 1}`;
        pod.appendChild(items);
        pod.appendChild(tag);
        pods.appendChild(pod);
      }
      stage.appendChild(pods);
    } else if (q.type === "compare") {
      choices.style.display = "none";
      const wrap = document.createElement("div");
      wrap.className = "compare-stage";
      const makePlate = (side, count, cls) => {
        const p = document.createElement("button");
        p.type = "button";
        p.className = `compare-plate ${cls}`;
        const sideLabel = side === "A"
          ? (state.lang === "en" ? "Left" : state.lang === "vi" ? "Bên Trái" : "왼쪽")
          : (state.lang === "en" ? "Right" : state.lang === "vi" ? "Bên Phải" : "오른쪽");
        if (isPureNum) {
          p.innerHTML = `<div class="plate-pure-num">${count}</div><div class="plate-label">${sideLabel}</div>`;
        } else {
          const items = document.createElement("div");
          items.className = "plate-items";
          for (let i = 0; i < count; i += 1) {
            const cdiv = document.createElement("div");
            cdiv.className = `plate-char ${count > 4 ? "dense" : ""}`;
            cdiv.innerHTML = q.char.svg;
            items.appendChild(cdiv);
          }
          const lbl = document.createElement("div");
          lbl.className = "plate-label";
          lbl.textContent = sideLabel;
          p.appendChild(items);
          p.appendChild(lbl);
        }
        p.addEventListener("click", () => {
          if (state.solved) return;
          if (side === q.answer) {
            state.solved = true;
            p.classList.add("correct-win");
            const lb = p.querySelector(".plate-label");
            if (lb) lb.textContent = `🎉 ${count}!`;
            awardStar(() => nextMathQuestion(), true);
          } else {
            p.classList.add("try-shake");
            playGentleTry();
            speakGentleTry(true);
            setTimeout(() => p.classList.remove("try-shake"), 420);
          }
        });
        return p;
      };
      wrap.appendChild(makePlate("A", q.a, "plate-a"));
      wrap.appendChild(makePlate("B", q.b, "plate-b"));
      stage.appendChild(wrap);
    }

    if (q.type !== "compare") {
      choices.style.display = "grid";
      q.choices.forEach((num) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        const word = num <= 10
          ? (state.lang === "en" ? NUM_EN[num] : state.lang === "vi" ? NUM_VI[num] : NUM_KO[num])
          : "";
        if (state.stage === 3) {
          btn.innerHTML = `<span class="choice-num">${num}</span>`;
        } else if (state.stage === 2 || num > 10) {
          btn.innerHTML = `<span class="choice-num">${num}</span>${word ? `<span class="choice-word">${word}</span>` : ""}`;
        } else {
          const dots = "●".repeat(Math.min(num, 10));
          btn.innerHTML = `<span class="choice-num">${num}</span><span class="choice-dots">${dots}</span><span class="choice-word">${word}</span>`;
        }
        btn.addEventListener("click", () => {
          if (state.solved) return;
          if (num === q.answer) {
            state.solved = true;
            btn.classList.add("is-correct");
            renderMathEquation(q.answer);
            const pc = $("pureAnswerCard");
            if (pc) { pc.textContent = String(q.answer); pc.classList.remove("n-q"); pc.classList.add("n-solved"); }
            awardStar(() => nextMathQuestion(), true);
          } else {
            btn.classList.add("is-wrong");
            playGentleTry();
            speakGentleTry(false);
            setTimeout(() => btn.classList.remove("is-wrong"), 460);
          }
        });
        choices.appendChild(btn);
      });
    }
  }

  function runMathDemo() {
    const q = state.q;
    if (!q) return;
    if (state.stage === 3 && !state.lv3HintOpen) {
      state.lv3HintOpen = true;
      renderMathQuestion();
      return;
    }
    if (q.type === "compare") { speakMathPrompt("compare"); return; }
    const tokens = Array.from($("visualStage").querySelectorAll(".item-token:not(.removed)"));
    state.countedSet = new Set();
    tokens.forEach((tk) => { tk.classList.remove("counted"); tk.innerHTML = q.char.svg; });
    tokens.forEach((tk, idx) => {
      setTimeout(() => {
        if (state.q !== q) return;
        const n = idx + 1;
        state.countedSet.add(idx);
        tk.classList.add("counted");
        tk.innerHTML = `${q.char.svg}<span class="count-badge">${n}</span>`;
        playCountPop(n);
        if (n <= 10) speakCountNum(n);
      }, idx * 450);
    });
  }

  // =========================================================================
  // 🇰🇷 MODULE 2: 한글 자음 · 모음 놀이터 + 소리 퀴즈
  // =========================================================================
  function getHangulList() {
    return state.hgTab === "vowels" ? DATA.hangulVowels : DATA.hangulConsonants;
  }

  function renderHangulView() {
    document.querySelectorAll("[data-hg-tab]").forEach((b) => b.classList.toggle("active", b.dataset.hgTab === state.hgTab));
    const isQuiz = state.hgTab === "quiz";
    $("hangulLearnWrap").classList.toggle("hidden", isQuiz);
    $("hangulQuizWrap").classList.toggle("hidden", !isQuiz);

    if (isQuiz) {
      nextHangulQuiz();
      return;
    }

    const list = getHangulList();
    let activeItem = list.find((x) => x.id === state.hgSelectedId) || list[0];
    state.hgSelectedId = activeItem.id;

    // Focus Card
    const fc = $("hangulFocusCard");
    fc.style.background = activeItem.bg;
    fc.style.borderColor = activeItem.color;
    fc.innerHTML = `
      <div class="lf-glyph" style="color:${activeItem.color}; border-color:${activeItem.color};">${activeItem.ch}</div>
      <div class="lf-media">${renderMediaHtml(activeItem)}</div>
      <div class="lf-info">
        <div class="lf-word">${activeItem.name} · ${activeItem.word}</div>
        <div class="lf-sub">${flagHtml("en")} ${activeItem.en} · ${flagHtml("vi")} ${activeItem.vi}</div>
        <button type="button" class="lf-speak-btn" id="btnHgSpeakNow">🔊 소리 듣기</button>
      </div>
    `;
    $("btnHgSpeakNow").addEventListener("click", () => playClip(activeItem.id));

    // Grid
    const grid = $("hangulTileGrid");
    grid.innerHTML = "";
    list.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `letter-tile ${item.id === activeItem.id ? "active" : ""}`;
      btn.innerHTML = `<span class="lt-big" style="color:${item.color};">${item.ch}</span><span class="lt-small">${item.word}</span>`;
      btn.addEventListener("click", () => {
        state.hgSelectedId = item.id;
        renderHangulView();
        playClip(item.id);
      });
      grid.appendChild(btn);
    });
  }

  function nextHangulQuiz() {
    state.hgSolved = false;
    const all = [...DATA.hangulConsonants, ...DATA.hangulVowels];
    const target = all[randInt(0, all.length - 1)];
    const pool = [target];
    while (pool.length < 3) {
      const c = all[randInt(0, all.length - 1)];
      if (!pool.some((x) => x.id === c.id)) pool.push(c);
    }
    pool.sort(() => Math.random() - 0.5);
    state.hgQuiz = { target, choices: pool };

    $("hgQuizPrompt").textContent = state.lang === "vi" ? "Nghe âm và bấm chữ Hàn đúng nhé!" : "소리를 듣고 알맞은 한글 글자를 톡 눌러봐!";
    $("hgQuizSub").textContent = `힌트: ${target.word} (${target.en} · ${target.vi})`;
    $("hgQuizMedia").innerHTML = `<div class="quiz-photo-box">${renderMediaHtml(target)}</div><div class="quiz-hint-text">${target.word}</div>`;

    const grid = $("hgQuizChoices");
    grid.innerHTML = "";
    pool.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.innerHTML = `<span class="choice-num" style="color:${item.color};">${item.ch}</span><span class="choice-word">${item.name}</span>`;
      btn.addEventListener("click", () => {
        if (state.hgSolved) return;
        if (item.id === target.id) {
          state.hgSolved = true;
          btn.classList.add("is-correct");
          awardStar(() => nextHangulQuiz(), false);
        } else {
          btn.classList.add("is-wrong");
          playGentleTry();
          speakGentleTry(false);
          setTimeout(() => btn.classList.remove("is-wrong"), 450);
        }
      });
      grid.appendChild(btn);
    });

    playClip(target.id);
  }

  // =========================================================================
  // 🇺🇸 MODULE 3: 영어 알파벳 A~Z 파닉스 + 원어민 퀴즈
  // =========================================================================
  function renderAlphaView() {
    document.querySelectorAll("[data-en-tab]").forEach((b) => b.classList.toggle("active", b.dataset.enTab === state.enTab));
    const isQuiz = state.enTab === "quiz";
    $("alphaLearnWrap").classList.toggle("hidden", isQuiz);
    $("alphaQuizWrap").classList.toggle("hidden", !isQuiz);

    if (isQuiz) {
      nextAlphaQuiz();
      return;
    }

    const list = DATA.alphabet;
    const activeItem = list.find((x) => x.id === state.enSelectedId) || list[0];
    state.enSelectedId = activeItem.id;

    const fc = $("alphaFocusCard");
    fc.style.background = activeItem.bg;
    fc.style.borderColor = activeItem.color;
    fc.innerHTML = `
      <div class="lf-glyph" style="color:${activeItem.color}; border-color:${activeItem.color};">${activeItem.up}${activeItem.low}</div>
      <div class="lf-media">${renderMediaHtml(activeItem)}</div>
      <div class="lf-info">
        <div class="lf-word">${activeItem.word}</div>
        <div class="lf-sub">${flagHtml("ko")} ${activeItem.ko} · ${flagHtml("vi")} ${activeItem.vi}</div>
        <button type="button" class="lf-speak-btn" id="btnEnSpeakNow">🔊 Listen (${activeItem.up})</button>
      </div>
    `;
    $("btnEnSpeakNow").addEventListener("click", () => playClip(activeItem.id));

    const grid = $("alphaTileGrid");
    grid.innerHTML = "";
    list.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `letter-tile ${item.id === activeItem.id ? "active" : ""}`;
      btn.innerHTML = `<span class="lt-big" style="color:${item.color};">${item.up}${item.low}</span><span class="lt-small">${item.emoji}</span>`;
      btn.addEventListener("click", () => {
        state.enSelectedId = item.id;
        renderAlphaView();
        playClip(item.id);
      });
      grid.appendChild(btn);
    });
  }

  function nextAlphaQuiz() {
    state.enSolved = false;
    const list = DATA.alphabet;
    const target = list[randInt(0, list.length - 1)];
    const pool = [target];
    while (pool.length < 3) {
      const c = list[randInt(0, list.length - 1)];
      if (!pool.some((x) => x.id === c.id)) pool.push(c);
    }
    pool.sort(() => Math.random() - 0.5);
    state.enQuiz = { target, choices: pool };

    $("enQuizPrompt").textContent = state.lang === "vi" ? "Nghe và bấm chữ cái tiếng Anh đúng nhé!" : "원어민 소리를 듣고 알맞은 알파벳을 눌러봐!";
    $("enQuizSub").textContent = `Hint: ${target.word} (${target.ko} · ${target.vi})`;
    $("enQuizMedia").innerHTML = `<div class="quiz-photo-box">${renderMediaHtml(target)}</div><div class="quiz-hint-text">${target.word}</div>`;

    const grid = $("enQuizChoices");
    grid.innerHTML = "";
    pool.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.innerHTML = `<span class="choice-num" style="color:${item.color};">${item.up}${item.low}</span>`;
      btn.addEventListener("click", () => {
        if (state.enSolved) return;
        if (item.id === target.id) {
          state.enSolved = true;
          btn.classList.add("is-correct");
          awardStar(() => nextAlphaQuiz(), false);
        } else {
          btn.classList.add("is-wrong");
          playGentleTry();
          speakGentleTry(false);
          setTimeout(() => btn.classList.remove("is-wrong"), 450);
        }
      });
      grid.appendChild(btn);
    });

    playClip(target.id);
  }

  // =========================================================================
  // 🦁 MODULE 4: 동물 사진 · 3개국어 단어 카드 & 단어 맞추기 게임
  // =========================================================================
  function getWordsInCat() {
    return DATA.words.filter((w) => w.cat === state.wCat);
  }

  function renderWordsView() {
    document.querySelectorAll("[data-w-tab]").forEach((b) => b.classList.toggle("active", b.dataset.wTab === state.wTab));
    const isGame = state.wTab === "game";
    $("wordCardsWrap").classList.toggle("hidden", isGame);
    $("wordGameWrap").classList.toggle("hidden", !isGame);

    // Category Pills
    const pills = $("wordCatPills");
    pills.innerHTML = "";
    DATA.wordCategories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cat-pill ${cat.id === state.wCat ? "active" : ""}`;
      const label = state.lang === "en" ? cat.en : state.lang === "vi" ? cat.vi : cat.ko;
      btn.textContent = `${cat.icon} ${label}`;
      btn.addEventListener("click", () => {
        state.wCat = cat.id;
        const first = getWordsInCat()[0];
        if (first) state.wSelectedId = first.id;
        renderWordsView();
      });
      pills.appendChild(btn);
    });

    if (isGame) {
      document.querySelectorAll(".glang-btn").forEach((b) => b.classList.toggle("active", b.dataset.glang === state.wGameLang));
      nextWordGame();
      return;
    }

    const list = getWordsInCat();
    const activeWord = list.find((w) => w.id === state.wSelectedId) || list[0];
    state.wSelectedId = activeWord.id;

    // 3개국어 대형 카드 (실제 동물 사진 + 진짜 나라 국기로 한·영·베 각각 듣기!)
    const fc = $("wordFocusCard");
    fc.style.background = activeWord.bg;
    fc.innerHTML = `
      <div class="wf-photo">${renderMediaHtml(activeWord)}</div>
      <div class="wf-langs">
        <button type="button" class="wf-lang-btn ko" id="btnWSpkKo">
          <span><b class="wf-lang-main">${flagHtml("ko", "lg")} ${activeWord.ko}</b></span>
          <span class="wf-sp">🔊</span>
        </button>
        <button type="button" class="wf-lang-btn en" id="btnWSpkEn">
          <span><b class="wf-lang-main">${flagHtml("en", "lg")} ${activeWord.en}</b></span>
          <span class="wf-sp">🔊</span>
        </button>
        <button type="button" class="wf-lang-btn vi" id="btnWSpkVi">
          <span>
            <b class="wf-lang-main">${flagHtml("vi", "lg")} ${activeWord.vi}</b>
            <small class="wf-lang-pron">[하노이 발음: ${activeWord.viPron}]</small>
          </span>
          <span class="wf-sp">🔊</span>
        </button>
      </div>
    `;
    $("btnWSpkKo").addEventListener("click", () => playClip(`w_ko_${activeWord.id}`));
    $("btnWSpkEn").addEventListener("click", () => playClip(`w_en_${activeWord.id}`));
    $("btnWSpkVi").addEventListener("click", () => playClip(`w_vi_${activeWord.id}`));

    // 썸네일 그리드
    const grid = $("wordThumbGrid");
    grid.innerHTML = "";
    list.forEach((w) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `word-thumb ${w.id === activeWord.id ? "active" : ""}`;
      const cap = state.lang === "en" ? w.en : state.lang === "vi" ? w.vi : w.ko;
      btn.innerHTML = `<div class="wt-img">${renderMediaHtml(w)}</div><small>${cap}</small>`;
      btn.addEventListener("click", () => {
        state.wSelectedId = w.id;
        renderWordsView();
        // 선택한 언어에 맞춰 바로 발음 들려주기!
        if (state.lang === "all") {
          playClipList([`w_ko_${w.id}`, `w_en_${w.id}`, `w_vi_${w.id}`]);
        } else {
          playClip(`w_${state.lang}_${w.id}`);
        }
      });
      grid.appendChild(btn);
    });
  }

  function nextWordGame() {
    state.wSolved = false;
    const list = getWordsInCat();
    const target = list[randInt(0, list.length - 1)];
    const pool = [target];
    while (pool.length < 3 && pool.length < list.length) {
      const c = list[randInt(0, list.length - 1)];
      if (!pool.some((x) => x.id === c.id)) pool.push(c);
    }
    pool.sort(() => Math.random() - 0.5);
    state.wQuiz = { target, choices: pool };

    const gl = state.wGameLang;
    const wordDisplay = gl === "en"
      ? `${flagHtml("en", "lg")} ${target.en}`
      : gl === "vi"
        ? `${flagHtml("vi", "lg")} ${target.vi}`
        : `${flagHtml("ko", "lg")} ${target.ko}`;
    $("wGameWordBig").innerHTML = wordDisplay;
    $("wGameWordHint").textContent = gl === "en"
      ? "Listen to the English word & tap the matching photo!"
      : gl === "vi"
        ? `Nghe tiếng Việt [${target.viPron}] và bấm đúng hình nhé!`
        : "한국어 단어를 잘 듣고 알맞은 사진을 톡 눌러봐!";

    const grid = $("wGameChoices");
    grid.innerHTML = "";
    pool.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "photo-choice";
      btn.innerHTML = `<div class="pc-img">${renderMediaHtml(item)}</div>`;
      btn.addEventListener("click", () => {
        if (state.wSolved) return;
        if (item.id === target.id) {
          state.wSolved = true;
          btn.classList.add("is-correct");
          awardStar(() => nextWordGame(), false);
        } else {
          btn.classList.add("is-wrong");
          playGentleTry();
          speakGentleTry(false);
          setTimeout(() => btn.classList.remove("is-wrong"), 450);
        }
      });
      grid.appendChild(btn);
    });

    playClip(`w_${gl}_${target.id}`);
  }

  // ── 🎁 32종 스티커방 ──
  function openStickerBook() {
    const grid = $("stickerGrid");
    grid.innerHTML = "";
    CHARS.forEach((ch, idx) => {
      const unlocked = idx < state.unlockedStickers;
      const cell = document.createElement("div");
      cell.className = `sticker-cell ${unlocked ? "" : "locked"}`;
      const name = state.lang === "vi" || state.lang === "en" ? ch.vi : ch.ko;
      cell.innerHTML = `<div class="sc-art">${unlocked ? ch.svg : "❓"}</div><small>${unlocked ? name : "???"}</small>`;
      grid.appendChild(cell);
    });
    $("stickerBookModal").classList.remove("hidden");
  }

  // ── 이벤트 바인딩 ──
  function bindEvents() {
    const unlockOnce = () => {
      if (window.KidsMusicBox) window.KidsMusicBox.unlock();
      getCtx();
    };
    document.addEventListener("pointerdown", unlockOnce, { once: true, passive: true });
    document.addEventListener("touchstart", unlockOnce, { once: true, passive: true });

    // 언어 전환 (한 / EN / Việt / 3국어)
    document.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.dataset.lang;
        saveProgress();
        applyGlobalLabels();
        if (state.view === "math") renderMathQuestion();
        else if (state.view === "hangul") renderHangulView();
        else if (state.view === "alpha") renderAlphaView();
        else if (state.view === "words") renderWordsView();
      });
    });

    // 대시보드 홈 네비게이션 (⬅️ 뒤로 버튼 + 로고 클릭 + 휴대폰/브라우저 뒤로가기 모두 지원!)
    const goHome = () => showView("home");
    $("btnBackHome").addEventListener("click", goHome);
    if ($("btnBrandHome")) $("btnBrandHome").addEventListener("click", goHome);
    window.addEventListener("popstate", (ev) => {
      // 열린 모달이 있으면 모달부터 닫기
      if (!$("rewardModal").classList.contains("hidden")) {
        $("rewardModal").classList.add("hidden");
        if (window.KidsMusicBox) window.KidsMusicBox.stop();
        return;
      }
      if ($("gateModal") && !$("gateModal").classList.contains("hidden")) {
        $("gateModal").classList.add("hidden");
        return;
      }
      if (!$("stickerBookModal").classList.contains("hidden")) {
        $("stickerBookModal").classList.add("hidden");
        return;
      }
      const target = (ev.state && ev.state.view) || (location.hash || "").replace("#", "") || "home";
      showView(["home", "math", "hangul", "alpha", "words", "game", "rain"].includes(target) ? target : "home", true);
    });

    // 🎮 별 보상 게임 입장 게이트 (별이 충분해야 오픈 + 타이머 자동 작동!)
    document.querySelectorAll("[data-game-gate]").forEach((btn) => {
      btn.addEventListener("click", () => tryEnterGame(btn.dataset.gameGate));
    });

    // 🔒 별 부족 / 시간 종료 모달 버튼
    if ($("btnGateGoStudy")) {
      $("btnGateGoStudy").addEventListener("click", () => {
        $("gateModal").classList.add("hidden");
        showView("math");
      });
    }
    if ($("btnGateClose")) {
      $("btnGateClose").addEventListener("click", () => {
        $("gateModal").classList.add("hidden");
      });
    }

    // 👨‍👩‍👧 아빠/엄마 숨겨진 보너스 별 지급 (제목 5연타 → +10⭐)
    let parentTapCnt = 0;
    let parentTapTimer = null;
    if ($("gamesHubTitle")) {
      $("gamesHubTitle").addEventListener("click", () => {
        parentTapCnt += 1;
        clearTimeout(parentTapTimer);
        parentTapTimer = setTimeout(() => { parentTapCnt = 0; }, 1800);
        if (parentTapCnt >= 5) {
          parentTapCnt = 0;
          state.gameStars += 10;
          saveProgress();
          updateAllStarsUi();
          playSuccessFanfare();
          launchConfetti(60);
        }
      });
    }
    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => showView(btn.dataset.goto));
    });
    $("quickMul").addEventListener("click", () => {
      state.mode = "mul";
      applyGlobalLabels();
      showView("math");
      nextMathQuestion();
    });
    $("quickDiv").addEventListener("click", () => {
      state.mode = "div";
      applyGlobalLabels();
      showView("math");
      nextMathQuestion();
    });
    $("quickWordGame").addEventListener("click", () => {
      state.wTab = "game";
      state.wCat = "animal";
      showView("words");
    });

    // 수학 컨트롤
    document.querySelectorAll(".stage-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stage = Number(btn.dataset.stage);
        saveProgress();
        applyGlobalLabels();
        nextMathQuestion();
      });
    });
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        saveProgress();
        applyGlobalLabels();
        nextMathQuestion();
      });
    });
    $("btnReplayPrompt").addEventListener("click", () => { if (state.q) speakMathPrompt(state.q.type); });
    $("btnDemoAnim").addEventListener("click", runMathDemo);
    $("btnSkipQ").addEventListener("click", nextMathQuestion);
    $("btnSeriesCycle").addEventListener("click", () => {
      const order = ["all", "teenieping", "pinkfong"];
      state.series = order[(order.indexOf(state.series) + 1) % order.length];
      firstCharLaunch = true;
      saveProgress();
      applyGlobalLabels();
      nextMathQuestion();
    });

    // 한글 탭 & 퀴즈 리플레이
    document.querySelectorAll("[data-hg-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.hgTab = btn.dataset.hgTab;
        renderHangulView();
      });
    });
    $("btnHgQuizReplay").addEventListener("click", () => {
      if (state.hgQuiz) playClip(state.hgQuiz.target.id);
    });

    // 영어 알파벳 탭 & 퀴즈 리플레이
    document.querySelectorAll("[data-en-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.enTab = btn.dataset.enTab;
        renderAlphaView();
      });
    });
    $("btnEnQuizReplay").addEventListener("click", () => {
      if (state.enQuiz) playClip(state.enQuiz.target.id);
    });

    // 단어 카드 / 맞추기 게임 탭 & 언어 선택
    document.querySelectorAll("[data-w-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.wTab = btn.dataset.wTab;
        renderWordsView();
      });
    });
    document.querySelectorAll(".glang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.wGameLang = btn.dataset.glang;
        document.querySelectorAll(".glang-btn").forEach((b) => b.classList.toggle("active", b.dataset.glang === state.wGameLang));
        nextWordGame();
      });
    });
    $("btnWGameReplay").addEventListener("click", () => {
      if (state.wQuiz) playClip(`w_${state.wGameLang}_${state.wQuiz.target.id}`);
    });

    // 🎉 5별 댄스 파티 모달 컨트롤
    $("btnRewardNextSong").addEventListener("click", () => {
      if (!window.KidsMusicBox) return;
      window.KidsMusicBox.startPartyDance(null);
      updateRewardSongLabel();
    });
    $("btnCloseReward").addEventListener("click", () => {
      $("rewardModal").classList.add("hidden");
      if (window.KidsMusicBox) window.KidsMusicBox.stop();
      const cb = state.afterRewardCb;
      state.afterRewardCb = null;
      if (typeof cb === "function") cb();
    });
    $("btnLevelUpNext").addEventListener("click", () => {
      if (state.stage < 3) state.stage += 1;
      saveProgress();
      $("rewardModal").classList.add("hidden");
      if (window.KidsMusicBox) window.KidsMusicBox.stop();
      applyGlobalLabels();
      state.afterRewardCb = null;
      nextMathQuestion();
    });

    // 🎁 스티커방
    $("btnOpenStickers").addEventListener("click", openStickerBook);
    $("btnCloseStickerBook").addEventListener("click", () => $("stickerBookModal").classList.add("hidden"));
  }

  function init() {
    loadProgress();
    hydrateStaticFlags();
    if ($("brandCharIcon") && CHARS[0]) $("brandCharIcon").innerHTML = CHARS[0].svg;
    if ($("homeHeroChars") && CHARS.length >= 3) {
      const hachu = CHARS.find((c) => c.id === "hachuping") || CHARS[0];
      const pink = CHARS.find((c) => c.id === "pinkfong") || CHARS[1];
      const shark = CHARS.find((c) => c.id === "babyshark") || CHARS[2];
      $("homeHeroChars").innerHTML = `
        <div class="hc-item">${pink.svg}</div>
        <div class="hc-item main">${hachu.svg}</div>
        <div class="hc-item">${shark.svg}</div>
      `;
    }
    applyGlobalLabels();
    bindEvents();
    // ☁️ 단어 비 게임 연동 브릿지
    window.kidsPlayClip = playClip;
    window.kidsPlayPop = playCountPop;
    window.kidsPlayTry = playGentleTry;
    window.kidsAwardRainStar = () => awardStar(() => {}, false, false);
    if (window.KidsWordRain) window.KidsWordRain.init();
    try { window.history.replaceState({ view: "home" }, "", "#home"); } catch (_) {}
    showView("home", true);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
