(() => {
  "use strict";

  const STORAGE_KEY = "kids_math_play_v1";

  const NUM_KO = ["영", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
  const NUM_VI = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];

  const THEMES = [
    { icon: "🍓", ko: "딸기", vi: "dâu tây", mascot: "🐰" },
    { icon: "🍩", ko: "도넛", vi: "bánh rán", mascot: "🐻" },
    { icon: "🍎", ko: "사과", vi: "táo", mascot: "🦊" },
    { icon: "🧁", ko: "컵케이크", vi: "bánh kem", mascot: "🐱" },
    { icon: "🌟", ko: "별", vi: "ngôi sao", mascot: "🦄" },
    { icon: "🐥", ko: "병아리", vi: "gà con", mascot: "🐣" },
    { icon: "🦋", ko: "나비", vi: "bướm", mascot: "🧚" },
    { icon: "🎈", ko: "풍선", vi: "bóng bay", mascot: "🐶" },
    { icon: "🦖", ko: "아기공룡", vi: "khủng long", mascot: "🦕" },
    { icon: "🍬", ko: "사탕", vi: "kẹo ngọt", mascot: "🐼" },
  ];

  const STICKERS = [
    { icon: "🦄", ko: "유니콘", vi: "Kỳ lân" },
    { icon: "👑", ko: "공주왕관", vi: "Vương miện" },
    { icon: "🦕", ko: "아기공룡", vi: "Khủng long" },
    { icon: "🎂", ko: "생일케이크", vi: "Bánh sinh nhật" },
    { icon: "🦋", ko: "반짝나비", vi: "Bướm xinh" },
    { icon: "🌈", ko: "무지개", vi: "Cầu vồng" },
    { icon: "🐱", ko: "야옹이", vi: "Mèo con" },
    { icon: "🧜‍♀️", ko: "인어공주", vi: "Nàng tiên cá" },
    { icon: "🚀", ko: "우주로켓", vi: "Tên lửa" },
    { icon: "🎀", ko: "핑크리본", vi: "Nơ hồng" },
    { icon: "🍦", ko: "아이스크림", vi: "Kem ngon" },
    { icon: "🏆", ko: "숫자왕", vi: "Vua số học" },
  ];

  const state = {
    lang: "ko", // ko | vi | both
    maxNum: 5,  // 5 (5살 입문) | 10 (확장)
    mode: "count", // count | add | sub | compare
    stars: 0,
    unlockedStickers: 0,
    q: null,
    solved: false,
    countedSet: new Set(),
    subAnimDone: false,
  };

  const $ = (id) => document.getElementById(id);

  // ── Web Audio API 실로폰 & 팡파르 효과음 (0원, 오프라인 즉시 재생) ──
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

  // ── 한·베 음성 읽기 (SpeechSynthesis) ──
  function pickVoice(langPrefix) {
    if (!("speechSynthesis" in window)) return null;
    const vs = window.speechSynthesis.getVoices() || [];
    const exact = vs.find((v) => v.lang && v.lang.toLowerCase().startsWith(langPrefix.toLowerCase()));
    return exact || null;
  }

  function speakText(koText, viText) {
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const queue = [];
      if ((state.lang === "ko" || state.lang === "both") && koText) {
        const u = new SpeechSynthesisUtterance(koText);
        u.lang = "ko-KR";
        u.rate = 0.92;
        u.pitch = 1.15;
        const v = pickVoice("ko");
        if (v) u.voice = v;
        queue.push(u);
      }
      if ((state.lang === "vi" || state.lang === "both") && viText) {
        const u2 = new SpeechSynthesisUtterance(viText);
        u2.lang = "vi-VN";
        u2.rate = 0.9;
        u2.pitch = 1.1;
        const v2 = pickVoice("vi");
        if (v2) u2.voice = v2;
        queue.push(u2);
      }
      queue.forEach((u) => window.speechSynthesis.speak(u));
    } catch (_) {}
  }

  // ── 폭죽 컨페티 애니메이션 ──
  function launchConfetti(count = 70) {
    const cvs = $("confettiCanvas");
    if (!cvs) return;
    cvs.width = window.innerWidth;
    cvs.height = window.innerHeight;
    const ctx = cvs.getContext("2d");
    const colors = ["#ff5d9e", "#fbbf24", "#34d399", "#38bdf8", "#a78bfa", "#fb7185"];
    const parts = Array.from({ length: count }, () => ({
      x: cvs.width * (0.2 + Math.random() * 0.6),
      y: cvs.height * 0.35,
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
        maxNum: state.maxNum,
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
        if ([5, 10].includes(d.maxNum)) state.maxNum = d.maxNum;
        state.stars = Number(d.stars) || 0;
        state.unlockedStickers = Number(d.unlockedStickers) || 0;
      }
    } catch (_) {}
  }

  // ── UI 다국어 라벨 ──
  function applyLabels() {
    const isVi = state.lang === "vi";
    const isBoth = state.lang === "both";
    $("appTitle").textContent = isVi ? "Học Số Vui Nhộn" : isBoth ? "반짝 숫자놀이 · Học Số" : "반짝반짝 숫자 놀이";
    $("appSub").textContent = isVi ? "Nhìn hình chạm nhẹ · Bé 5 tuổi học toán" : isBoth ? "5살 그림 숫자놀이 · Bé 5 tuổi" : "그림 보고 톡톡 · 5살 숫자 공부";
    $("lblTabCount").textContent = isVi ? "Đếm số" : "하나둘셋";
    $("lblTabAdd").textContent = isVi ? "Phép cộng" : "더하기";
    $("lblTabSub").textContent = isVi ? "Phép trừ" : "빼기";
    $("lblTabCompare").textContent = isVi ? "Bên nào nhiều?" : "누가 많아?";
    $("giftGoalBadge").textContent = isVi ? "🎁 Quà!" : "🎁 선물!";
    $("btnDemoAnim").textContent = isVi ? "✨ Xem lại hình" : "✨ 그림으로 다시 보기";
    $("btnSkipQ").textContent = isVi ? "⏭️ Câu khác" : "⏭️ 다른 문제";
    $("sbTitle").textContent = isVi ? "🎁 Bộ sưu tập Sticker của bé" : "🎁 내가 모은 반짝 스티커";
    $("sbSub").textContent = isVi ? "Đủ 5 ngôi sao bé sẽ mở được 1 sticker mới!" : "별 5개를 모을 때마다 새 스티커가 열려요!";
    $("btnCloseReward").textContent = isVi ? "💖 Chơi tiếp nào!" : "💖 계속 놀기!";

    document.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.lang === state.lang));
    document.querySelectorAll(".lvl-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.max) === state.maxNum));
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === state.mode));

    updateStarsUi();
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

  // ── 문제 생성기 (5살 눈높이 최적화) ──
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickTheme() {
    return THEMES[Math.floor(Math.random() * THEMES.length)];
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
    while (set.size < 3) set.add(randInt(1, 5));
    return Array.from(set).sort(() => Math.random() - 0.5);
  }

  function nextQuestion() {
    state.solved = false;
    state.countedSet = new Set();
    state.subAnimDone = false;
    const theme = pickTheme();
    const maxN = state.maxNum;

    if (state.mode === "count") {
      const ans = randInt(1, maxN);
      state.q = {
        type: "count",
        theme,
        answer: ans,
        choices: makeChoices(ans, maxN),
        koPrompt: `${theme.ko}를 하나씩 톡톡 눌러서 세어보자! 모두 몇 개일까?`,
        viPrompt: `Chạm vào từng ${theme.vi} để đếm nhé! Có tất cả mấy cái?`,
      };
    } else if (state.mode === "add") {
      // 합이 maxN 이하가 되도록 자연스러운 유아 더하기
      const total = randInt(2, maxN);
      const a = randInt(1, total - 1);
      const b = total - a;
      state.q = {
        type: "add",
        theme,
        a,
        b,
        answer: total,
        choices: makeChoices(total, maxN),
        koPrompt: `${theme.ko} ${a}개랑 ${b}개가 만나면 모두 몇 개일까?`,
        viPrompt: `${a} ${theme.vi} thêm ${b} ${theme.vi} là tất cả mấy cái nhỉ?`,
      };
    } else if (state.mode === "sub") {
      const a = randInt(2, maxN);
      const b = randInt(1, a - 1);
      const ans = a - b;
      state.q = {
        type: "sub",
        theme,
        a,
        b,
        answer: ans,
        choices: makeChoices(ans, maxN),
        koPrompt: `${theme.ko} ${a}개에서 ${b}개가 뿅 사라졌어! 몇 개 남았을까?`,
        viPrompt: `Có ${a} ${theme.vi}, bay mất ${b} cái rồi! Còn lại mấy cái?`,
      };
    } else {
      let a = randInt(1, maxN);
      let b = randInt(1, maxN);
      while (b === a) b = randInt(1, maxN);
      state.q = {
        type: "compare",
        theme,
        a,
        b,
        answer: a > b ? "A" : "B",
        koPrompt: `어느 접시에 ${theme.ko}가 더 많을까? 더 많은 접시를 톡! 눌러봐!`,
        viPrompt: `Đĩa nào có nhiều ${theme.vi} hơn nhỉ? Bấm vào đĩa nhiều hơn nhé!`,
      };
    }

    renderQuestion();
  }

  function renderPromptTexts() {
    const q = state.q;
    if (!q) return;
    $("mascotFace").textContent = q.theme.mascot;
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
    if (!q || q.type === "compare") {
      eq.style.display = "none";
      return;
    }
    eq.style.display = "flex";
    const ansText = solvedAnswer !== null ? String(solvedAnswer) : "?";
    const ansCls = solvedAnswer !== null ? "eq-chip eq-solved" : "eq-chip eq-q";

    if (q.type === "count") {
      const cnt = state.countedSet.size;
      eq.innerHTML = `
        <span class="eq-chip">${q.theme.icon}</span>
        <span class="eq-chip eq-op">=</span>
        <span class="${ansCls}" id="eqAnswerBox">${solvedAnswer !== null ? solvedAnswer : (cnt > 0 ? cnt : "?")}</span>
      `;
    } else if (q.type === "add") {
      eq.innerHTML = `
        <span class="eq-chip">${q.a}</span>
        <span class="eq-chip eq-op">+</span>
        <span class="eq-chip">${q.b}</span>
        <span class="eq-chip eq-op">=</span>
        <span class="${ansCls}" id="eqAnswerBox">${ansText}</span>
      `;
    } else if (q.type === "sub") {
      eq.innerHTML = `
        <span class="eq-chip">${q.a}</span>
        <span class="eq-chip eq-op">−</span>
        <span class="eq-chip">${q.b}</span>
        <span class="eq-chip eq-op">=</span>
        <span class="${ansCls}" id="eqAnswerBox">${ansText}</span>
      `;
    }
  }

  function renderQuestion() {
    const q = state.q;
    const stage = $("visualStage");
    const choices = $("choicesGrid");
    stage.innerHTML = "";
    choices.innerHTML = "";
    renderPromptTexts();
    renderEquation(null);

    if (q.type === "count") {
      const grid = document.createElement("div");
      grid.className = "count-grid";
      for (let i = 0; i < q.answer; i += 1) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "item-token";
        btn.style.animationDelay = `${i * 0.06}s`;
        btn.innerHTML = `<span>${q.theme.icon}</span>`;
        btn.addEventListener("click", () => {
          if (!state.countedSet.has(i)) {
            state.countedSet.add(i);
            const n = state.countedSet.size;
            btn.classList.add("counted");
            btn.innerHTML = `<span>${q.theme.icon}</span><span class="count-badge">${n}</span>`;
            playCountPop(n);
            speakText(NUM_KO[n], NUM_VI[n]);
            renderEquation(state.solved ? q.answer : null);
          }
        });
        grid.appendChild(btn);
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
          const idx = offset + i;
          const tk = document.createElement("button");
          tk.type = "button";
          tk.className = "item-token";
          tk.style.animationDelay = `${idx * 0.06}s`;
          tk.innerHTML = `<span>${q.theme.icon}</span>`;
          tk.addEventListener("click", () => {
            if (!state.countedSet.has(idx)) {
              state.countedSet.add(idx);
              const n = state.countedSet.size;
              tk.classList.add("counted");
              tk.innerHTML = `<span>${q.theme.icon}</span><span class="count-badge">${n}</span>`;
              playCountPop(n);
              speakText(NUM_KO[n], NUM_VI[n]);
            }
          });
          itemsDiv.appendChild(tk);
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
        ? `💨 ${q.b} ${q.theme.vi} bay đi mất rồi! Đếm phần còn lại nhé!`
        : `💨 ${q.theme.ko} ${q.b}개가 뿅! 날아갔어요! 남은 걸 톡톡 세어봐요!`;
      stage.appendChild(banner);

      const grid = document.createElement("div");
      grid.className = "count-grid";
      const tokens = [];
      for (let i = 0; i < q.a; i += 1) {
        const tk = document.createElement("button");
        tk.type = "button";
        tk.className = "item-token";
        tk.style.animationDelay = `${i * 0.05}s`;
        tk.innerHTML = `<span>${q.theme.icon}</span>`;
        const isRemoved = i >= q.answer;
        if (!isRemoved) {
          tk.addEventListener("click", () => {
            if (!state.countedSet.has(i)) {
              state.countedSet.add(i);
              const n = state.countedSet.size;
              tk.classList.add("counted");
              tk.innerHTML = `<span>${q.theme.icon}</span><span class="count-badge">${n}</span>`;
              playCountPop(n);
              speakText(NUM_KO[n], NUM_VI[n]);
            }
          });
        }
        grid.appendChild(tk);
        tokens.push({ tk, isRemoved });
      }
      stage.appendChild(grid);

      // 잠시 후 뒤쪽 b개가 뿅~ 사라지는 직관 애니메이션!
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
            delay += 260;
          }
        });
      }, 450);
    } else if (q.type === "compare") {
      choices.style.display = "none";
      const wrap = document.createElement("div");
      wrap.className = "compare-stage";

      const makePlate = (side, count, cls) => {
        const p = document.createElement("button");
        p.type = "button";
        p.className = `compare-plate ${cls}`;
        const items = document.createElement("div");
        items.className = "plate-items";
        items.innerHTML = Array.from({ length: count }, () => `<span>${q.theme.icon}</span>`).join("");
        const lbl = document.createElement("div");
        lbl.className = "plate-label";
        lbl.textContent = side === "A"
          ? (state.lang === "vi" ? "Đĩa Trái" : "왼쪽 접시")
          : (state.lang === "vi" ? "Đĩa Phải" : "오른쪽 접시");
        p.appendChild(items);
        p.appendChild(lbl);

        p.addEventListener("click", () => {
          if (state.solved) return;
          if (side === q.answer) {
            p.classList.add("correct-win");
            lbl.textContent = `🎉 ${count}!`;
            onAnswerCorrect(count);
          } else {
            p.classList.add("try-shake");
            playGentleTry();
            speakText("조금만 더 잘 볼까? 어느 쪽이 더 많을까?", "Nhìn kỹ thêm chút nhé! Bên nào nhiều hơn?");
            setTimeout(() => p.classList.remove("try-shake"), 420);
          }
        });
        return p;
      };

      wrap.appendChild(makePlate("A", q.a, "plate-a"));
      wrap.appendChild(makePlate("B", q.b, "plate-b"));
      stage.appendChild(wrap);
    }

    // 숫자 선택 버튼 렌더링 (count, add, sub)
    if (q.type !== "compare") {
      choices.style.display = "grid";
      q.choices.forEach((num) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        const dots = "●".repeat(Math.min(num, 10));
        const word = state.lang === "vi"
          ? NUM_VI[num]
          : state.lang === "both"
          ? `${NUM_KO[num]} · ${NUM_VI[num]}`
          : NUM_KO[num];
        btn.innerHTML = `
          <span class="choice-num">${num}</span>
          <span class="choice-dots">${dots}</span>
          <span class="choice-word">${word}</span>
        `;
        btn.addEventListener("click", () => handleChoiceClick(btn, num));
        choices.appendChild(btn);
      });
    }

    speakText(q.koPrompt, q.viPrompt);
  }

  function handleChoiceClick(btn, num) {
    if (state.solved) return;
    const q = state.q;
    if (num === q.answer) {
      btn.classList.add("is-correct");
      renderEquation(q.answer);
      onAnswerCorrect(q.answer);
    } else {
      btn.classList.add("is-wrong");
      playGentleTry();
      speakText("괜찮아! 위에 그림을 하나씩 눌러서 다시 세어보자!", "Không sao đâu! Chạm từng hình phía trên để đếm lại nhé!");
      setTimeout(() => btn.classList.remove("is-wrong"), 500);
    }
  }

  function onAnswerCorrect(ansNum) {
    state.solved = true;
    playSuccessFanfare();
    launchConfetti(65);

    const q = state.q;
    let koWin = `딩동댕! 정답은 ${NUM_KO[ansNum]}! 정말 잘했어요!`;
    let viWin = `Đúng rồi! Đáp án là ${NUM_VI[ansNum]}! Bé giỏi quá!`;
    if (q.type === "add") {
      koWin = `최고예요! ${q.a} 더하기 ${q.b}는 ${q.answer}!`;
      viWin = `Giỏi quá! ${NUM_VI[q.a]} cộng ${NUM_VI[q.b]} bằng ${NUM_VI[q.answer]}!`;
    } else if (q.type === "sub") {
      koWin = `와아! ${q.a} 빼기 ${q.b}는 ${q.answer}!`;
      viWin = `Tuyệt vời! ${NUM_VI[q.a]} trừ ${NUM_VI[q.b]} bằng ${NUM_VI[q.answer]}!`;
    } else if (q.type === "compare") {
      koWin = `정답! ${ansNum}개가 더 많아요! 최고!`;
      viWin = `Chính xác! ${ansNum} cái nhiều hơn! Giỏi quá!`;
    }
    speakText(koWin, viWin);

    state.stars += 1;
    const gotSticker = state.stars % 5 === 0;
    if (gotSticker && state.unlockedStickers < STICKERS.length) {
      state.unlockedStickers += 1;
    }
    saveProgress();
    updateStarsUi();

    if (gotSticker) {
      const idx = Math.min(STICKERS.length - 1, Math.max(0, state.unlockedStickers - 1));
      const st = STICKERS[idx];
      $("rewardStickerBig").textContent = st.icon;
      $("rewardTitle").textContent = state.lang === "vi"
        ? `Bé giỏi quá! Mở được sticker ${st.vi}!`
        : `최고예요! '${st.ko}' 스티커 선물!`;
      $("rewardSub").textContent = state.lang === "both"
        ? `Giỏi quá! Bé nhận được sticker ${st.vi}!`
        : state.lang === "vi"
        ? "Bé đã gom đủ 5 ngôi sao!"
        : "별 5개를 다 모았어요! 정말 멋져요!";
      setTimeout(() => {
        $("rewardModal").classList.remove("hidden");
        launchConfetti(100);
      }, 900);
    } else {
      setTimeout(() => {
        if (state.solved) nextQuestion();
      }, 1750);
    }
  }

  // 그림으로 자동 세어주기(데모 힌트 애니메이션!)
  function runVisualDemo() {
    const q = state.q;
    if (!q) return;
    if (q.type === "compare") {
      speakText(q.koPrompt, q.viPrompt);
      return;
    }
    const tokens = Array.from($("visualStage").querySelectorAll(".item-token:not(.removed)"));
    state.countedSet = new Set();
    tokens.forEach((tk) => {
      tk.classList.remove("counted");
      tk.innerHTML = `<span>${q.theme.icon}</span>`;
    });
    tokens.forEach((tk, idx) => {
      setTimeout(() => {
        if (state.q !== q) return;
        const n = idx + 1;
        state.countedSet.add(idx);
        tk.classList.add("counted");
        tk.innerHTML = `<span>${q.theme.icon}</span><span class="count-badge">${n}</span>`;
        playCountPop(n);
        speakText(NUM_KO[n], NUM_VI[n]);
      }, idx * 520);
    });
  }

  function openStickerBook() {
    const grid = $("stickerGrid");
    grid.innerHTML = "";
    STICKERS.forEach((st, idx) => {
      const unlocked = idx < state.unlockedStickers;
      const cell = document.createElement("div");
      cell.className = `sticker-cell ${unlocked ? "" : "locked"}`;
      const name = state.lang === "vi" ? st.vi : st.ko;
      cell.innerHTML = `<span>${unlocked ? st.icon : "❓"}</span><small>${unlocked ? name : "???"}</small>`;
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

    document.querySelectorAll(".lvl-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.maxNum = Number(btn.dataset.max);
        saveProgress();
        applyLabels();
        nextQuestion();
      });
    });

    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        applyLabels();
        nextQuestion();
      });
    });

    $("btnReplayPrompt").addEventListener("click", () => {
      if (state.q) speakText(state.q.koPrompt, state.q.viPrompt);
    });
    $("btnDemoAnim").addEventListener("click", runVisualDemo);
    $("btnSkipQ").addEventListener("click", nextQuestion);
    $("btnCloseReward").addEventListener("click", () => {
      $("rewardModal").classList.add("hidden");
      nextQuestion();
    });
    $("btnOpenStickers").addEventListener("click", openStickerBook);
    $("btnCloseStickerBook").addEventListener("click", () => {
      $("stickerBookModal").classList.add("hidden");
    });
  }

  function init() {
    loadProgress();
    applyLabels();
    bindEvents();
    nextQuestion();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
