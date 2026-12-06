(() => {
  "use strict";

  const STORAGE_KEY = "kids_math_play_v2";
  const CHARS = window.KIDS_CHARS || [];

  const NUM_KO = ["영", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
  const NUM_VI = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];

  const state = {
    lang: "ko",    // ko | vi | both
    stage: 1,      // 1 (그림 1~5) | 2 (그림 1~10) | 3 (숫자만! 암산 도전)
    mode: "add",   // count | add | sub | compare
    series: "all", // all (32) | teenieping (18) | pinkfong (9)
    bgmOn: false,  // 배경 동요 ON/OFF
    stars: 0,
    unlockedStickers: 0,
    q: null,
    solved: false,
    countedSet: new Set(),
    lv3HintOpen: false,
  };

  const $ = (id) => document.getElementById(id);

  // ── Web Audio API 실로폰 & 팡파르 효과음 ──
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
    playNote(f, 0.2, "triangle", 0.2);
    playNote(f * 2, 0.12, "sine", 0.08, 0.02);
  }

  function playSuccessFanfare() {
    playNote(523.3, 0.15, "triangle", 0.18, 0.0);
    playNote(659.3, 0.15, "triangle", 0.18, 0.11);
    playNote(784.0, 0.16, "triangle", 0.18, 0.22);
    playNote(1046.5, 0.35, "triangle", 0.2, 0.34);
  }

  function playGentleTry() {
    playNote(330, 0.16, "sine", 0.12, 0);
    playNote(294, 0.2, "sine", 0.1, 0.14);
  }

  function playPopOut() {
    playNote(480, 0.1, "sine", 0.14, 0);
    playNote(300, 0.16, "sine", 0.12, 0.08);
  }

  // ── 성우 MP3 플레이어 (한국어 SunHi + 100% 정통 하노이 북부 Google TTS!) ──
  const voicePlayer = new Audio();
  voicePlayer.preload = "auto";
  let voiceToken = 0;

  function playSingleMp3(key, token) {
    return new Promise((resolve) => {
      if (token !== voiceToken) { resolve(); return; }
      voicePlayer.onended = () => resolve();
      voicePlayer.onerror = () => resolve();
      voicePlayer.src = `./audio/${key}.mp3?v=1.2`;
      const p = voicePlayer.play();
      if (p && typeof p.catch === "function") p.catch(() => resolve());
    });
  }

  async function playBilingualClip(koKey, viKey) {
    const myTok = ++voiceToken;
    try { voicePlayer.pause(); } catch (_) {}
    const list = [];
    if ((state.lang === "ko" || state.lang === "both") && koKey) list.push(koKey);
    if ((state.lang === "vi" || state.lang === "both") && viKey) list.push(viKey);
    if (!list.length) return;
    if (window.KidsMusicBox) window.KidsMusicBox.setDucking(true);
    for (const k of list) {
      if (myTok !== voiceToken) break;
      await playSingleMp3(k, myTok);
    }
    if (myTok === voiceToken && window.KidsMusicBox) {
      window.KidsMusicBox.setDucking(false);
    }
  }

  function speakCountNum(n) {
    if (n >= 1 && n <= 10) playBilingualClip(`ko_cnt_${n}`, `vi_cnt_${n}`);
  }
  function speakPromptForMode(mode) {
    playBilingualClip(`ko_prompt_${mode}`, `vi_prompt_${mode}`);
  }
  function speakRandomWin() {
    const i = randInt(1, 5);
    playBilingualClip(`ko_win_${i}`, `vi_win_${i}`);
  }
  function speakGentleTry(isCompare = false) {
    const i = isCompare ? 2 : 1;
    playBilingualClip(`ko_try_${i}`, `vi_try_${i}`);
  }
  function speakStickerGift() {
    playBilingualClip("ko_sticker", "vi_sticker");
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
      x: cvs.width * (0.18 + Math.random() * 0.64),
      y: cvs.height * 0.32,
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
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.38;
        p.rot += p.vr;
        p.life -= 0.014;
        if (p.life > 0 && p.y < cvs.height + 30) {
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
        unlockedStickers: state.unlockedStickers,
      }));
    } catch (_) {}
  }

  function loadProgress() {
    try {
      const d = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (d) {
        if (["ko", "vi", "both"].includes(d.lang)) state.lang = d.lang;
        if ([1, 2, 3].includes(Number(d.stage))) state.stage = Number(d.stage);
        if (["count", "add", "sub", "compare"].includes(d.mode)) state.mode = d.mode;
        if (["all", "teenieping", "pinkfong"].includes(d.series)) state.series = d.series;
        state.stars = Number(d.stars) || 0;
        state.unlockedStickers = Number(d.unlockedStickers) || 0;
      }
    } catch (_) {}
  }

  function getSeriesPool() {
    if (state.series === "teenieping") return CHARS.filter((c) => c.series === "teenieping");
    if (state.series === "pinkfong") return CHARS.filter((c) => c.series === "pinkfong");
    return CHARS;
  }

  function updateSongUi() {
    const mb = window.KidsMusicBox;
    const playing = Boolean(mb && mb.isPlaying() && state.bgmOn);
    const btn = $("btnMusicToggle");
    const bar = $("songBar");
    if (btn) btn.classList.toggle("playing", playing);
    if (bar) bar.classList.toggle("hidden", !playing);
    if (mb) {
      const song = mb.currentSong();
      const title = state.lang === "vi" ? song.vi : song.ko;
      if ($("songTitleText")) $("songTitleText").textContent = title;
      if ($("rewardSongTag")) {
        $("rewardSongTag").textContent = state.lang === "vi"
          ? `🎶 Giờ nhảy vui! ${song.vi}`
          : `🎶 동요 댄스 타임! ${song.ko}`;
      }
    }
    if ($("btnNextSong")) $("btnNextSong").textContent = state.lang === "vi" ? "⏭️ Bài khác" : "⏭️ 다음 동요";
    if ($("btnRewardNextSong")) $("btnRewardNextSong").textContent = state.lang === "vi" ? "🎶 Đổi bài hát nhảy!" : "🎶 다른 동요로 춤추기!";
  }

  window.onKidsSongChange = () => updateSongUi();

  function getMaxNum() {
    return state.stage === 1 ? 5 : 10;
  }

  function applyLabels() {
    const isVi = state.lang === "vi";
    const isBoth = state.lang === "both";
    $("appTitle").textContent = isVi ? "Học Số Vui Nhộn" : isBoth ? "반짝 숫자놀이 · Học Số" : "반짝 숫자놀이";
    $("btnStage1").textContent = isVi ? "🐣 Bước 1 (Hình 1~5)" : "🐣 1단계 (그림 1~5)";
    $("btnStage2").textContent = isVi ? "🌼 Bước 2 (Hình 1~10)" : "🌼 2단계 (그림 1~10)";
    $("btnStage3").textContent = isVi ? "👑 Bước 3 (Chỉ số!)" : "👑 3단계 (숫자만!)";
    $("lblTabCount").textContent = isVi ? "Đếm số" : "세기";
    $("lblTabAdd").textContent = isVi ? "Cộng" : "더하기";
    $("lblTabSub").textContent = isVi ? "Trừ" : "빼기";
    $("lblTabCompare").textContent = isVi ? "Số lớn?" : "누가 커?";
    $("btnSkipQ").textContent = isVi ? "⏭️ Câu khác" : "⏭️ 다른 문제";
    $("sbTitle").textContent = isVi
      ? `🎁 Bộ sưu tập (${state.unlockedStickers}/${CHARS.length})`
      : `🎁 인기 캐릭터 스티커 (${state.unlockedStickers}/${CHARS.length})`;
    $("sbSub").textContent = isVi
      ? "Đủ 5 ngôi sao bé mở thêm 1 bạn Teenieping / Pinkfong!"
      : "별 5개마다 티니핑·핑크퐁 캐릭터 스티커와 신나는 동요 선물!";
    $("btnCloseReward").textContent = isVi ? "💖 Chơi tiếp nào!" : "💖 계속 놀기!";

    const seriesBtn = $("btnSeriesCycle");
    if (seriesBtn) {
      const cnt = getSeriesPool().length;
      if (state.series === "teenieping") {
        seriesBtn.textContent = isVi ? `🎀 Teenieping (${cnt})` : `🎀 티니핑 (${cnt})`;
      } else if (state.series === "pinkfong") {
        seriesBtn.textContent = isVi ? `🦈 Pinkfong (${cnt})` : `🦈 핑크퐁 (${cnt})`;
      } else {
        seriesBtn.textContent = isVi ? `🌈 Tất cả (${cnt})` : `🌈 전체 (${cnt})`;
      }
    }

    if (state.stage === 3) {
      $("btnDemoAnim").textContent = isVi ? "💡 Xem hình gợi ý" : "💡 그림 힌트 잠깐 보기";
    } else {
      $("btnDemoAnim").textContent = isVi ? "✨ Đếm lại từng hình" : "✨ 하나씩 세어보기";
    }

    document.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.lang === state.lang));
    document.querySelectorAll(".stage-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.stage) === state.stage));
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === state.mode));

    updateStarsUi();
    updateSongUi();
  }

  function updateStarsUi() {
    const slots = $("starSlots").querySelectorAll(".star-slot");
    const mod = state.stars % 5;
    slots.forEach((el, idx) => {
      const filled = idx < mod;
      el.textContent = filled ? "⭐" : "☆";
      el.classList.toggle("filled", filled);
    });
    $("stickerCountText").textContent = String(state.unlockedStickers);
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  let firstQuestionLaunch = true;
  let lastCharId = null;

  function pickChar() {
    const activePool = getSeriesPool();
    if (!activePool.length) {
      return { id: "hachuping", ko: "하츄핑", vi: "Hachuping", bg: "#fff0f6", border: "#ff5d9e", svg: "🎀" };
    }
    // 첫 문제는 5살 최애 '하츄핑' (또는 핑크퐁 선택 시 '핑크퐁')이 먼저 반겨줌!
    if (firstQuestionLaunch) {
      firstQuestionLaunch = false;
      const hero = activePool.find((c) => c.id === "hachuping") || activePool[0];
      lastCharId = hero.id;
      return hero;
    }
    const pool = activePool.filter((c) => c.id !== lastCharId);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || activePool[0];
    lastCharId = chosen.id;
    return chosen;
  }

  function makeChoices(answer, maxVal) {
    const set = new Set([answer]);
    const low = 1;
    const high = Math.max(3, maxVal);
    let guard = 0;
    while (set.size < 3 && guard < 40) {
      guard += 1;
      const cand = randInt(low, high);
      if (cand !== answer) set.add(cand);
    }
    while (set.size < 3) set.add(randInt(1, 10));
    return Array.from(set).sort(() => Math.random() - 0.5);
  }

  function nextQuestion() {
    state.solved = false;
    state.countedSet = new Set();
    state.lv3HintOpen = false;
    const ch = pickChar();
    const maxN = getMaxNum();

    // Lv.3 숫자만 모드에서는 '세기' 대신 자동으로 더하기/빼기/숫자비교 중 출제!
    let effMode = state.mode;
    if (state.stage === 3 && effMode === "count") {
      effMode = "add";
      state.mode = "add";
      applyLabels();
    }

    if (effMode === "count") {
      const ans = randInt(1, maxN);
      state.q = {
        type: "count",
        char: ch,
        answer: ans,
        choices: makeChoices(ans, maxN),
        koPrompt: `${ch.ko}를 하나씩 톡톡 눌러서 세어보자! 모두 몇 마리일까?`,
        viPrompt: `Chạm từng ${ch.vi} để đếm nhé! Có tất cả mấy bạn?`,
      };
    } else if (effMode === "add") {
      const total = randInt(2, maxN);
      const a = randInt(1, total - 1);
      const b = total - a;
      state.q = {
        type: "add",
        char: ch,
        a,
        b,
        answer: total,
        choices: makeChoices(total, maxN),
        koPrompt: state.stage === 3
          ? `👑 숫자 박사! ${a} 더하기 ${b}는 얼마일까? 정답만 톡 눌러봐!`
          : `${ch.ko} ${a} + ${b} 만나면 모두 몇일까?`,
        viPrompt: state.stage === 3
          ? `👑 Siêu trí tuệ! ${a} cộng ${b} bằng mấy nhỉ?`
          : `${a} ${ch.vi} thêm ${b} ${ch.vi} là tất cả mấy bạn nhỉ?`,
      };
    } else if (effMode === "sub") {
      const a = randInt(2, maxN);
      const b = randInt(1, a - 1);
      const ans = a - b;
      state.q = {
        type: "sub",
        char: ch,
        a,
        b,
        answer: ans,
        choices: makeChoices(ans, maxN),
        koPrompt: state.stage === 3
          ? `👑 숫자 박사! ${a} 빼기 ${b}는 얼마일까? 정답만 톡 눌러봐!`
          : `${ch.ko} ${a}에서 ${b}이 뿅 사라졌어! 몇 남았을까?`,
        viPrompt: state.stage === 3
          ? `👑 Siêu trí tuệ! ${a} trừ ${b} bằng mấy nhỉ?`
          : `Có ${a} ${ch.vi}, đi mất ${b} bạn rồi! Còn mấy bạn?`,
      };
    } else {
      let a = randInt(1, maxN);
      let b = randInt(1, maxN);
      while (b === a) b = randInt(1, maxN);
      state.q = {
        type: "compare",
        char: ch,
        a,
        b,
        answer: a > b ? "A" : "B",
        koPrompt: state.stage === 3
          ? `👑 어느 숫자가 더 클까? 더 큰 숫자를 톡 눌러봐!`
          : `어느 쪽에 ${ch.ko}가 더 많을까? 톡 눌러봐!`,
        viPrompt: state.stage === 3
          ? `👑 Số nào lớn hơn nhỉ? Bấm vào số lớn hơn nhé!`
          : `Bên nào có nhiều ${ch.vi} hơn nhỉ? Bấm vào nhé!`,
      };
    }

    renderQuestion();
    speakPromptForMode(state.q.type);
  }

  function renderPromptTexts() {
    const q = state.q;
    if (!q) return;
    if (state.lang === "ko") {
      $("promptMain").textContent = q.koPrompt;
      $("promptSub").textContent = "";
    } else if (state.lang === "vi") {
      $("promptMain").textContent = q.viPrompt;
      $("promptSub").textContent = "";
    } else {
      $("promptMain").textContent = q.koPrompt;
      $("promptSub").textContent = q.viPrompt;
    }
  }

  function renderEquation(solvedAnswer = null) {
    const eq = $("equationBar");
    const q = state.q;
    eq.innerHTML = "";
    // Lv.3는 무대 자체가 거대 수식이므로 아래 중복 equationBar 숨김!
    if (!q || q.type === "compare" || (state.stage === 3 && !state.lv3HintOpen)) {
      eq.style.display = "none";
      return;
    }
    eq.style.display = "flex";
    const ansText = solvedAnswer !== null ? String(solvedAnswer) : "?";
    const ansCls = solvedAnswer !== null ? "eq-chip eq-solved" : "eq-chip eq-q";

    if (q.type === "count") {
      const cnt = state.countedSet.size;
      eq.innerHTML = `
        <span class="eq-chip">${q.char.ko}</span>
        <span class="eq-chip eq-op">=</span>
        <span class="${ansCls}">${solvedAnswer !== null ? solvedAnswer : (cnt > 0 ? cnt : "?")}</span>
      `;
    } else if (q.type === "add") {
      eq.innerHTML = `
        <span class="eq-chip">${q.a}</span>
        <span class="eq-chip eq-op">+</span>
        <span class="eq-chip">${q.b}</span>
        <span class="eq-chip eq-op">=</span>
        <span class="${ansCls}">${ansText}</span>
      `;
    } else if (q.type === "sub") {
      eq.innerHTML = `
        <span class="eq-chip">${q.a}</span>
        <span class="eq-chip eq-op">−</span>
        <span class="eq-chip">${q.b}</span>
        <span class="eq-chip eq-op">=</span>
        <span class="${ansCls}">${ansText}</span>
      `;
    }
  }

  function makeCharToken(ch, idx, dense, clickable = true) {
    const tk = document.createElement("button");
    tk.type = "button";
    tk.className = `item-token ${dense ? "dense" : ""}`;
    tk.style.background = ch.bg;
    tk.style.borderColor = ch.border;
    tk.style.animationDelay = `${idx * 0.05}s`;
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
          if (state.q && state.q.type === "count") renderEquation(state.solved ? state.q.answer : null);
        }
      });
    }
    return tk;
  }

  function renderQuestion() {
    const q = state.q;
    const stage = $("visualStage");
    const choices = $("choicesGrid");
    stage.innerHTML = "";
    choices.innerHTML = "";
    renderPromptTexts();
    renderEquation(null);

    const isPureNum = state.stage === 3 && !state.lv3HintOpen;
    const isDense = getMaxNum() > 5;

    if (isPureNum && (q.type === "add" || q.type === "sub")) {
      // 👑 3단계: 캐릭터 그림 싹 빼고 거대한 숫자 수식만!
      const wrap = document.createElement("div");
      wrap.className = "pure-math-stage";
      const opSym = q.type === "add" ? "+" : "−";
      wrap.innerHTML = `
        <span class="pure-badge">${state.lang === "vi" ? "👑 Bước 3 · Tự tính nhẩm!" : "👑 3단계 · 그림 없이 암산 도전!"}</span>
        <div class="pure-eq-row">
          <div class="pure-num-card n-left">${q.a}</div>
          <span class="pure-op">${opSym}</span>
          <div class="pure-num-card n-right">${q.b}</div>
          <span class="pure-op">=</span>
          <div class="pure-num-card n-q" id="pureAnswerCard">?</div>
        </div>
      `;
      stage.appendChild(wrap);
    } else if (q.type === "count") {
      const grid = document.createElement("div");
      grid.className = "count-grid";
      for (let i = 0; i < q.answer; i += 1) {
        grid.appendChild(makeCharToken(q.char, i, q.answer > 5, true));
      }
      stage.appendChild(grid);
    } else if (q.type === "add") {
      const wrap = document.createElement("div");
      wrap.className = "add-stage";
      const makeBasket = (count, cls, offset) => {
        const b = document.createElement("div");
        b.className = `basket ${cls}`;
        const itemsDiv = document.createElement("div");
        itemsDiv.className = "basket-items";
        for (let i = 0; i < count; i += 1) {
          itemsDiv.appendChild(makeCharToken(q.char, offset + i, isDense || count >= 4, true));
        }
        const tag = document.createElement("div");
        tag.className = "basket-num-tag";
        tag.textContent = String(count);
        b.appendChild(itemsDiv);
        b.appendChild(tag);
        return b;
      };
      const op = document.createElement("div");
      op.className = "op-circle";
      op.textContent = "+";
      wrap.appendChild(makeBasket(q.a, "b-left", 0));
      wrap.appendChild(op);
      wrap.appendChild(makeBasket(q.b, "b-right", q.a));
      stage.appendChild(wrap);
    } else if (q.type === "sub") {
      const banner = document.createElement("div");
      banner.className = "sub-banner";
      banner.textContent = state.lang === "vi"
        ? `💨 ${q.b} bạn đi mất rồi! Đếm phần còn lại nhé!`
        : `💨 ${q.char.ko} ${q.b}마리가 뿅! 사라졌어요! 남은 걸 세어봐요!`;
      stage.appendChild(banner);

      const grid = document.createElement("div");
      grid.className = "count-grid";
      const tokens = [];
      for (let i = 0; i < q.a; i += 1) {
        const isRemoved = i >= q.answer;
        const tk = makeCharToken(q.char, i, q.a > 5, !isRemoved);
        grid.appendChild(tk);
        tokens.push({ tk, isRemoved });
      }
      stage.appendChild(grid);

      setTimeout(() => {
        if (state.q !== q) return;
        let delay = 0;
        tokens.forEach(({ tk, isRemoved }) => {
          if (isRemoved) {
            setTimeout(() => {
              if (state.q !== q) return;
              tk.classList.add("removed");
              playPopOut();
            }, delay);
            delay += 240;
          }
        });
      }, 380);
    } else if (q.type === "compare") {
      choices.style.display = "none";
      const wrap = document.createElement("div");
      wrap.className = "compare-stage";
      const makePlate = (side, count, cls) => {
        const p = document.createElement("button");
        p.type = "button";
        p.className = `compare-plate ${cls}`;
        if (isPureNum) {
          p.innerHTML = `<div class="plate-pure-num">${count}</div><div class="plate-label">${side === "A" ? (state.lang === "vi" ? "Bên Trái" : "왼쪽") : (state.lang === "vi" ? "Bên Phải" : "오른쪽")}</div>`;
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
          lbl.textContent = side === "A"
            ? (state.lang === "vi" ? "Bên Trái" : "왼쪽")
            : (state.lang === "vi" ? "Bên Phải" : "오른쪽");
          p.appendChild(items);
          p.appendChild(lbl);
        }
        p.addEventListener("click", () => {
          if (state.solved) return;
          if (side === q.answer) {
            p.classList.add("correct-win");
            const lb = p.querySelector(".plate-label");
            if (lb) lb.textContent = `🎉 ${count}!`;
            onAnswerCorrect(count);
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

    // 정답 선택 숫자 버튼:
    // Lv.1 = 숫자 + 점 힌트 + 글자 | Lv.2 = 숫자 + 글자 (점 제거!) | Lv.3 = 순수 결과 숫자만 크게!
    if (q.type !== "compare") {
      choices.style.display = "grid";
      q.choices.forEach((num) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        if (state.stage === 3) {
          btn.innerHTML = `<span class="choice-num">${num}</span>`;
        } else if (state.stage === 2) {
          const word = state.lang === "vi" ? NUM_VI[num] : state.lang === "both" ? `${NUM_KO[num]} · ${NUM_VI[num]}` : NUM_KO[num];
          btn.innerHTML = `<span class="choice-num">${num}</span><span class="choice-word">${word}</span>`;
        } else {
          const dots = "●".repeat(Math.min(num, 10));
          const word = state.lang === "vi" ? NUM_VI[num] : state.lang === "both" ? `${NUM_KO[num]} · ${NUM_VI[num]}` : NUM_KO[num];
          btn.innerHTML = `<span class="choice-num">${num}</span><span class="choice-dots">${dots}</span><span class="choice-word">${word}</span>`;
        }
        btn.addEventListener("click", () => handleChoiceClick(btn, num));
        choices.appendChild(btn);
      });
    }
  }

  function handleChoiceClick(btn, num) {
    if (state.solved) return;
    const q = state.q;
    if (num === q.answer) {
      btn.classList.add("is-correct");
      renderEquation(q.answer);
      const pc = $("pureAnswerCard");
      if (pc) {
        pc.textContent = String(q.answer);
        pc.classList.remove("n-q");
        pc.classList.add("n-solved");
      }
      onAnswerCorrect(q.answer);
    } else {
      btn.classList.add("is-wrong");
      playGentleTry();
      speakGentleTry(false);
      setTimeout(() => btn.classList.remove("is-wrong"), 480);
    }
  }

  function onAnswerCorrect() {
    state.solved = true;
    playSuccessFanfare();
    launchConfetti(70);
    speakRandomWin();

    state.stars += 1;
    const gotSticker = state.stars % 5 === 0;
    if (gotSticker && state.unlockedStickers < CHARS.length) {
      state.unlockedStickers += 1;
    }
    saveProgress();
    updateStarsUi();

    if (gotSticker) {
      const idx = Math.min(CHARS.length - 1, Math.max(0, state.unlockedStickers - 1));
      const ch = CHARS[idx];
      $("rewardStickerBig").innerHTML = ch.svg;
      $("rewardTitle").textContent = state.lang === "vi"
        ? `Bé giỏi quá! Mở được bạn ${ch.vi}!`
        : `최고예요! '${ch.ko}' 스티커 선물!`;
      const canLvlUp = state.stage < 3;
      const lvlBtn = $("btnLevelUpNext");
      if (canLvlUp) {
        lvlBtn.classList.remove("hidden");
        const nextSt = state.stage + 1;
        lvlBtn.textContent = nextSt === 2
          ? (state.lang === "vi" ? "🚀 Lên Bước 2 (1~10)!" : "🚀 2단계(1~10)로 올라가기!")
          : (state.lang === "vi" ? "👑 Lên Bước 3 (Chỉ số!)" : "👑 3단계(숫자만!) 도전하기!");
        $("rewardSub").textContent = state.lang === "vi"
          ? "Bé đã gom đủ 5 ngôi sao! Thử lên bước khó hơn nhé!"
          : "별 5개를 다 모았어요! 다음 단계로 올라가 볼까요?";
      } else {
        lvlBtn.classList.add("hidden");
        $("rewardSub").textContent = state.lang === "vi"
          ? "Bé là siêu nhân toán học rồi!"
          : "와아! 3단계 숫자 박사님이 되었어요!";
      }
      setTimeout(() => {
        $("rewardModal").classList.remove("hidden");
        launchConfetti(110);
        // 🎉 별 5개 보상 모달 열릴 때 신나는 동요·만화 주제곡 댄스 타임 자동 시작!
        if (window.KidsMusicBox) {
          const prefer = ch.series === "pinkfong" ? "babyshark" : ch.series === "teenieping" ? "hachuping" : null;
          window.KidsMusicBox.startPartyDance(prefer);
          updateSongUi();
        }
        speakStickerGift();
      }, 1050);
    } else {
      setTimeout(() => {
        if (state.solved) nextQuestion();
      }, 1900);
    }
  }

  function runVisualDemo() {
    const q = state.q;
    if (!q) return;
    // Lv.3에서 누르면 잠깐 캐릭터 그림 힌트를 열어줌!
    if (state.stage === 3 && !state.lv3HintOpen) {
      state.lv3HintOpen = true;
      renderQuestion();
      return;
    }
    if (q.type === "compare") {
      speakPromptForMode("compare");
      return;
    }
    const tokens = Array.from($("visualStage").querySelectorAll(".item-token:not(.removed)"));
    state.countedSet = new Set();
    tokens.forEach((tk) => {
      tk.classList.remove("counted");
      tk.innerHTML = q.char.svg;
    });
    tokens.forEach((tk, idx) => {
      setTimeout(() => {
        if (state.q !== q) return;
        const n = idx + 1;
        state.countedSet.add(idx);
        tk.classList.add("counted");
        tk.innerHTML = `${q.char.svg}<span class="count-badge">${n}</span>`;
        playCountPop(n);
        speakCountNum(n);
      }, idx * 700);
    });
  }

  function openStickerBook() {
    const grid = $("stickerGrid");
    grid.innerHTML = "";
    CHARS.forEach((ch, idx) => {
      const unlocked = idx < state.unlockedStickers;
      const cell = document.createElement("div");
      cell.className = `sticker-cell ${unlocked ? "" : "locked"}`;
      const name = state.lang === "vi" ? ch.vi : ch.ko;
      cell.innerHTML = `<div class="sc-art">${unlocked ? ch.svg : "❓"}</div><small>${unlocked ? name : "???"}</small>`;
      grid.appendChild(cell);
    });
    $("stickerBookModal").classList.remove("hidden");
  }

  function bindEvents() {
    document.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.dataset.lang;
        saveProgress();
        applyLabels();
        renderQuestion();
      });
    });

    document.querySelectorAll(".stage-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stage = Number(btn.dataset.stage);
        saveProgress();
        applyLabels();
        nextQuestion();
      });
    });

    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        saveProgress();
        applyLabels();
        nextQuestion();
      });
    });

    $("btnReplayPrompt").addEventListener("click", () => {
      if (state.q) speakPromptForMode(state.q.type);
    });
    $("btnDemoAnim").addEventListener("click", runVisualDemo);
    $("btnSkipQ").addEventListener("click", nextQuestion);

    // 🎀 시리즈 순환 필터 (전체 32 → 티니핑 18 → 핑크퐁 9)
    const seriesBtn = $("btnSeriesCycle");
    if (seriesBtn) {
      seriesBtn.addEventListener("click", () => {
        const order = ["all", "teenieping", "pinkfong"];
        state.series = order[(order.indexOf(state.series) + 1) % order.length];
        firstQuestionLaunch = true;
        saveProgress();
        applyLabels();
        nextQuestion();
      });
    }

    // 🎵 배경 동요 & 만화 주제곡 컨트롤
    const musicBtn = $("btnMusicToggle");
    if (musicBtn) {
      musicBtn.addEventListener("click", () => {
        if (!window.KidsMusicBox) return;
        if (!state.bgmOn) {
          state.bgmOn = true;
          window.KidsMusicBox.start();
        } else {
          state.bgmOn = false;
          window.KidsMusicBox.stop();
        }
        updateSongUi();
      });
    }
    const nextSongBtn = $("btnNextSong");
    if (nextSongBtn) {
      nextSongBtn.addEventListener("click", () => {
        if (!window.KidsMusicBox) return;
        state.bgmOn = true;
        window.KidsMusicBox.nextSong();
        updateSongUi();
      });
    }
    const stopSongBtn = $("btnStopSong");
    if (stopSongBtn) {
      stopSongBtn.addEventListener("click", () => {
        if (!window.KidsMusicBox) return;
        state.bgmOn = false;
        window.KidsMusicBox.stop();
        updateSongUi();
      });
    }
    const rewardSongBtn = $("btnRewardNextSong");
    if (rewardSongBtn) {
      rewardSongBtn.addEventListener("click", () => {
        if (!window.KidsMusicBox) return;
        window.KidsMusicBox.startPartyDance(null);
        updateSongUi();
      });
    }

    $("btnCloseReward").addEventListener("click", () => {
      $("rewardModal").classList.add("hidden");
      if (window.KidsMusicBox) window.KidsMusicBox.endPartyDance(state.bgmOn);
      updateSongUi();
      nextQuestion();
    });
    $("btnLevelUpNext").addEventListener("click", () => {
      if (state.stage < 3) state.stage += 1;
      saveProgress();
      $("rewardModal").classList.add("hidden");
      if (window.KidsMusicBox) window.KidsMusicBox.endPartyDance(state.bgmOn);
      applyLabels();
      nextQuestion();
    });
    $("btnOpenStickers").addEventListener("click", openStickerBook);
    $("btnCloseStickerBook").addEventListener("click", () => {
      $("stickerBookModal").classList.add("hidden");
    });
  }

  function init() {
    loadProgress();
    if ($("brandCharIcon") && CHARS[0]) $("brandCharIcon").innerHTML = CHARS[0].svg;
    applyLabels();
    bindEvents();
    nextQuestion();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
