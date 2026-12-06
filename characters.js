// 32 All-Star Ultra-Cute Vector Characters for 5yo Kids Math Play (v3.0)
// Series 1: 캐치! 티니핑 18종 (하츄핑, 바로핑, 아자핑, 차차핑, 라라핑, 해핑, 조아핑, 방글핑, 믿어핑, 꾸래핑, 나나핑, 솔찌핑, 샤샤핑, 포실핑, 말랑핑, 빛나핑, 초롱핑, 빤짝핑)
// Series 2: 핑크퐁 · 상어가족 · 원더스타 · 베베핀 9종 (핑크퐁, 아기상어, 엄마상어, 아빠상어, 할머니상어, 할아버지상어, 호기, 제니, 베베핀)
// Series 3: 인기 친구들 5종 (쿠로미, 마이멜로디, 시나모롤, 키티, 꼬룡이)
(() => {
  "use strict";

  // Helper: High-detail Catch! Teenieping fairy generator with unique hair, colors, eyes & emblem!
  function makeTeenieping({
    id, ko, vi, bg, border, hair, hairStroke, eye, eyeDark, skin = "#fff2ec",
    emblem = "heart", hairStyle = "twinbun", neckColor = "#ff5d9e", glasses = false,
  }) {
    let hairBack = "";
    if (hairStyle === "twinbun") {
      hairBack = `
        <path d="M22 44 C10 26, 2 46, 14 60 C20 66, 28 60, 28 52 Z" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <path d="M98 44 C110 26, 118 46, 106 60 C100 66, 92 60, 92 52 Z" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <circle cx="24" cy="40" r="15" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <circle cx="96" cy="40" r="15" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <ellipse cx="29" cy="45" rx="5.5" ry="3.6" fill="#fff" stroke="${hairStroke}" stroke-width="1.6"/>
        <ellipse cx="91" cy="45" rx="5.5" ry="3.6" fill="#fff" stroke="${hairStroke}" stroke-width="1.6"/>`;
    } else if (hairStyle === "puff") {
      hairBack = `
        <circle cx="20" cy="48" r="18" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <circle cx="100" cy="48" r="18" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <circle cx="22" cy="70" r="13" fill="${hair}" stroke="${hairStroke}" stroke-width="2.4"/>
        <circle cx="98" cy="70" r="13" fill="${hair}" stroke="${hairStroke}" stroke-width="2.4"/>`;
    } else if (hairStyle === "spiky") {
      hairBack = `
        <polygon points="16,54 8,28 36,36" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <polygon points="104,54 112,28 84,36" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <polygon points="48,34 60,12 72,34" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>`;
    } else if (hairStyle === "bob") {
      hairBack = `
        <ellipse cx="26" cy="64" rx="14" ry="24" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <ellipse cx="94" cy="64" rx="14" ry="24" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>`;
    } else {
      hairBack = `
        <ellipse cx="20" cy="56" rx="14" ry="22" transform="rotate(14 20 56)" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>
        <ellipse cx="100" cy="56" rx="14" ry="22" transform="rotate(-14 100 56)" fill="${hair}" stroke="${hairStroke}" stroke-width="2.6"/>`;
    }

    const emblems = {
      heart: `<path d="M32 36 Q46 24 60 28 Q74 24 88 36" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>
              <path d="M60 11 C53 2, 41 11, 49 21 L60 31 L71 21 C79 11, 67 2, 60 11 Z" fill="#ff2e7a" stroke="#be123c" stroke-width="2.2"/>`,
      star: `<polygon points="60,6 65,17 77,18 68,26 70,37 60,31 50,37 52,26 43,18 55,17" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>`,
      clover: `<circle cx="54" cy="16" r="7" fill="#34d399" stroke="#047857" stroke-width="2"/>
               <circle cx="66" cy="16" r="7" fill="#34d399" stroke="#047857" stroke-width="2"/>
               <circle cx="60" cy="24" r="7" fill="#10b981" stroke="#047857" stroke-width="2"/>`,
      note: `<circle cx="53" cy="24" r="6" fill="#a855f7" stroke="#6b21a8" stroke-width="2"/>
             <path d="M58 24 L58 9 L72 13 L72 22" fill="none" stroke="#6b21a8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
             <circle cx="68" cy="23" r="5" fill="#c084fc" stroke="#6b21a8" stroke-width="2"/>`,
      bolt: `<polygon points="64,6 49,21 59,21 54,34 72,18 62,18" fill="#facc15" stroke="#b45309" stroke-width="2"/>`,
      book: `<rect x="44" y="10" width="32" height="20" rx="5" fill="#38bdf8" stroke="#0369a1" stroke-width="2.2"/>
             <line x1="60" y1="10" x2="60" y2="30" stroke="#fff" stroke-width="2.4"/>`,
      icecream: `<polygon points="52,25 68,25 60,8" fill="#fde047" stroke="#ca8a04" stroke-width="2.2"/>
                 <circle cx="60" cy="24" r="9" fill="#f472b6" stroke="#db2777" stroke-width="2"/>`,
      cloud: `<circle cx="60" cy="20" r="11" fill="#fff" stroke="${hairStroke}" stroke-width="2.2"/>
              <circle cx="49" cy="23" r="8" fill="#fff" stroke="${hairStroke}" stroke-width="2"/>
              <circle cx="71" cy="23" r="8" fill="#fff" stroke="${hairStroke}" stroke-width="2"/>`,
      snow: `<circle cx="60" cy="19" r="11" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
             <line x1="60" y1="10" x2="60" y2="28" stroke="#0284c7" stroke-width="2.4"/>
             <line x1="51" y1="19" x2="69" y2="19" stroke="#0284c7" stroke-width="2.4"/>`,
      gem: `<polygon points="60,8 73,19 60,31 47,19" fill="#38bdf8" stroke="#0369a1" stroke-width="2.2"/>
            <polygon points="60,12 67,19 60,26 53,19" fill="#bae6fd"/>`,
      bow: `<ellipse cx="48" cy="20" rx="11" ry="8" fill="#fb7185" stroke="#be123c" stroke-width="2"/>
            <ellipse cx="72" cy="20" rx="11" ry="8" fill="#fb7185" stroke="#be123c" stroke-width="2"/>
            <circle cx="60" cy="20" r="5.5" fill="#fde047" stroke="#ca8a04" stroke-width="1.8"/>`,
      sun: `<circle cx="60" cy="19" r="10" fill="#fb923c" stroke="#c2410c" stroke-width="2.2"/>
            <circle cx="60" cy="19" r="5.5" fill="#fef08a"/>`,
      umbrella: `<path d="M43 24 A17 15 0 0 1 77 24 Z" fill="#60a5fa" stroke="#1d4ed8" stroke-width="2.2"/>
                 <line x1="60" y1="24" x2="60" y2="33" stroke="#1d4ed8" stroke-width="2.5"/>`,
      candy: `<ellipse cx="60" cy="19" rx="11" ry="8" fill="#c084fc" stroke="#7e22ce" stroke-width="2.2"/>
              <polygon points="48,19 40,13 40,25" fill="#f0abfc" stroke="#7e22ce" stroke-width="1.8"/>
              <polygon points="72,19 80,13 80,25" fill="#f0abfc" stroke="#7e22ce" stroke-width="1.8"/>`,
    };

    const glassSvg = glasses
      ? `<circle cx="44" cy="70" r="13" fill="none" stroke="#1e293b" stroke-width="2.8"/>
         <circle cx="76" cy="70" r="13" fill="none" stroke="#1e293b" stroke-width="2.8"/>
         <line x1="57" y1="70" x2="63" y2="70" stroke="#1e293b" stroke-width="2.8"/>`
      : "";

    return {
      id,
      series: "teenieping",
      ko,
      vi,
      bg,
      border,
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        ${hairBack}
        ${emblems[emblem] || emblems.heart}
        <ellipse cx="60" cy="69" rx="36" ry="33" fill="${skin}" stroke="${border}" stroke-width="3"/>
        <path d="M24 63 C26 29, 94 29, 96 63 C87 46, 75 45, 69 54 C63 43, 57 43, 51 54 C45 45, 33 46, 24 63 Z" fill="${hair}" stroke="${hairStroke}" stroke-width="2.5"/>
        <ellipse cx="44" cy="70" rx="9" ry="10.5" fill="${eye}"/>
        <ellipse cx="44" cy="72" rx="6" ry="7" fill="${eyeDark}"/>
        <circle cx="40.8" cy="66" r="3.4" fill="#ffffff"/>
        <circle cx="47.2" cy="75" r="1.7" fill="#ffffff" opacity="0.8"/>
        <ellipse cx="76" cy="70" rx="9" ry="10.5" fill="${eye}"/>
        <ellipse cx="76" cy="72" rx="6" ry="7" fill="${eyeDark}"/>
        <circle cx="72.8" cy="66" r="3.4" fill="#ffffff"/>
        <circle cx="79.2" cy="75" r="1.7" fill="#ffffff" opacity="0.8"/>
        ${glassSvg}
        <ellipse cx="32" cy="80" rx="6.2" ry="3.8" fill="#fb7185" opacity="0.58"/>
        <ellipse cx="88" cy="80" rx="6.2" ry="3.8" fill="#fb7185" opacity="0.58"/>
        <path d="M53 83 Q60 91 67 83" fill="#fb7185" stroke="${hairStroke}" stroke-width="2.5" stroke-linecap="round"/>
        <polygon points="49,101 60,106 49,111" fill="${neckColor}" stroke="${hairStroke}" stroke-width="1.8"/>
        <polygon points="71,101 60,106 71,111" fill="${neckColor}" stroke="${hairStroke}" stroke-width="1.8"/>
        <circle cx="60" cy="106" r="4.2" fill="#fef08a" stroke="#ca8a04" stroke-width="1.5"/>
      </svg>`,
    };
  }

  // Helper: Shark Family generator (Baby, Mommy, Daddy, Grandma, Grandpa Shark!)
  function makeShark({ id, ko, vi, bg, border, body, stroke, eyelashes = false, brows = false, glasses = false, moustache = false, bow = false }) {
    const extra = [
      eyelashes ? `<path d="M35 49 L31 44 M40 47 L38 42 M85 49 L89 44 M80 47 L82 42" stroke="#831843" stroke-width="2.5" stroke-linecap="round"/>` : "",
      bow ? `<ellipse cx="74" cy="28" rx="9" ry="6" fill="#ff2e7a" stroke="#9f1239" stroke-width="2"/>
             <ellipse cx="88" cy="34" rx="9" ry="6" fill="#ff2e7a" stroke="#9f1239" stroke-width="2"/>
             <circle cx="81" cy="31" r="4.5" fill="#fde047" stroke="#9f1239" stroke-width="1.6"/>` : "",
      brows ? `<path d="M33 46 Q42 41 50 46" fill="none" stroke="#1e3a8a" stroke-width="4" stroke-linecap="round"/>
               <path d="M70 46 Q78 41 87 46" fill="none" stroke="#1e3a8a" stroke-width="4" stroke-linecap="round"/>` : "",
      glasses ? `<circle cx="42" cy="56" r="12" fill="rgba(255,255,255,0.22)" stroke="#334155" stroke-width="2.8"/>
                 <circle cx="78" cy="56" r="12" fill="rgba(255,255,255,0.22)" stroke="#334155" stroke-width="2.8"/>
                 <line x1="54" y1="56" x2="66" y2="56" stroke="#334155" stroke-width="2.8"/>` : "",
      moustache ? `<path d="M40 72 Q50 64 60 71 Q70 64 80 72 Q70 77 60 74 Q50 77 40 72 Z" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>` : "",
    ].join("");

    return {
      id,
      series: "pinkfong",
      ko,
      vi,
      bg,
      border,
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <path d="M58 10 C68 18, 72 30, 68 38 L50 38 C48 26, 52 16, 58 10 Z" fill="${body}" stroke="${stroke}" stroke-width="3"/>
        <path d="M18 66 C6 58, 6 78, 22 76 Z" fill="${body}" stroke="${stroke}" stroke-width="3"/>
        <path d="M102 66 C114 58, 114 78, 98 76 Z" fill="${body}" stroke="${stroke}" stroke-width="3"/>
        <ellipse cx="60" cy="68" rx="44" ry="38" fill="${body}" stroke="${stroke}" stroke-width="3.5"/>
        <ellipse cx="60" cy="82" rx="33" ry="22" fill="#ffffff"/>
        <circle cx="42" cy="56" r="8" fill="#1e293b"/><circle cx="40" cy="53" r="3" fill="#fff"/>
        <circle cx="78" cy="56" r="8" fill="#1e293b"/><circle cx="76" cy="53" r="3" fill="#fff"/>
        <ellipse cx="30" cy="68" rx="6.5" ry="4" fill="#fb7185" opacity="0.55"/>
        <ellipse cx="90" cy="68" rx="6.5" ry="4" fill="#fb7185" opacity="0.55"/>
        <path d="M44 74 Q60 91 76 74 Z" fill="#fb7185" stroke="#be123c" stroke-width="2.5"/>
        <polygon points="50,75 54,81 58,75" fill="#fff"/>
        <polygon points="62,75 66,81 70,75" fill="#fff"/>
        ${extra}
      </svg>`,
    };
  }

  window.KIDS_CHARS = [
    // =========================================================================
    // 🎀 SERIES 1: 캐치! 티니핑 올스타 (18종 — 하츄핑 1순위!)
    // =========================================================================
    makeTeenieping({ id: "hachuping", ko: "하츄핑", vi: "Hachuping", bg: "#fff0f6", border: "#ff5d9e", hair: "#ff7eb3", hairStroke: "#d81b60", eye: "#db2777", eyeDark: "#4c0519", emblem: "heart", hairStyle: "twinbun", neckColor: "#ff5d9e" }),
    makeTeenieping({ id: "baroping", ko: "바로핑", vi: "Baroping", bg: "#eff6ff", border: "#3b82f6", hair: "#60a5fa", hairStroke: "#1d4ed8", eye: "#2563eb", eyeDark: "#1e1b4b", emblem: "book", hairStyle: "bob", neckColor: "#3b82f6", glasses: true }),
    makeTeenieping({ id: "azaping", ko: "아자핑", vi: "Azaping", bg: "#fff7ed", border: "#f97316", hair: "#fb923c", hairStroke: "#c2410c", eye: "#ea580c", eyeDark: "#431407", emblem: "bolt", hairStyle: "spiky", neckColor: "#f97316" }),
    makeTeenieping({ id: "chachaping", ko: "차차핑", vi: "Chachaping", bg: "#ecfdf5", border: "#10b981", hair: "#34d399", hairStroke: "#047857", eye: "#059669", eyeDark: "#064e3b", emblem: "clover", hairStyle: "long", neckColor: "#10b981" }),
    makeTeenieping({ id: "lalaping", ko: "라라핑", vi: "Lalaping", bg: "#faf5ff", border: "#a855f7", hair: "#c084fc", hairStroke: "#7e22ce", eye: "#9333ea", eyeDark: "#3b0764", emblem: "note", hairStyle: "twinbun", neckColor: "#a855f7" }),
    makeTeenieping({ id: "happing", ko: "해핑", vi: "Happing", bg: "#fefce8", border: "#eab308", hair: "#fde047", hairStroke: "#a16207", eye: "#d97706", eyeDark: "#451a03", emblem: "star", hairStyle: "puff", neckColor: "#facc15" }),
    makeTeenieping({ id: "joaping", ko: "조아핑", vi: "Joaping", bg: "#f0fdfa", border: "#14b8a6", hair: "#5eead4", hairStroke: "#0f766e", eye: "#0d9488", eyeDark: "#134e4a", emblem: "bow", hairStyle: "long", neckColor: "#14b8a6" }),
    makeTeenieping({ id: "banggleping", ko: "방글핑", vi: "Banggleping", bg: "#fdf2f8", border: "#ec4899", hair: "#f472b6", hairStroke: "#be185d", eye: "#e11d48", eyeDark: "#4c0519", emblem: "bow", hairStyle: "puff", neckColor: "#fbbf24" }),
    makeTeenieping({ id: "mideoping", ko: "믿어핑", vi: "Mideoping", bg: "#e0f2fe", border: "#0ea5e9", hair: "#38bdf8", hairStroke: "#0369a1", eye: "#0284c7", eyeDark: "#0c4a6e", emblem: "umbrella", hairStyle: "bob", neckColor: "#38bdf8" }),
    makeTeenieping({ id: "kkuraeping", ko: "꾸래핑", vi: "Kkuraeping", bg: "#f0f9ff", border: "#7dd3fc", hair: "#bae6fd", hairStroke: "#0284c7", eye: "#0ea5e9", eyeDark: "#0f172a", emblem: "snow", hairStyle: "twinbun", neckColor: "#7dd3fc" }),
    makeTeenieping({ id: "nanaping", ko: "나나핑", vi: "Nanaping", bg: "#fffbeb", border: "#f59e0b", hair: "#fbbf24", hairStroke: "#b45309", eye: "#d97706", eyeDark: "#451a03", emblem: "sun", hairStyle: "twinbun", neckColor: "#f59e0b" }),
    makeTeenieping({ id: "soljjiping", ko: "솔찌핑", vi: "Soljjiping", bg: "#ecfeff", border: "#06b6d4", hair: "#67e8f9", hairStroke: "#0e7490", eye: "#0891b2", eyeDark: "#164e63", emblem: "cloud", hairStyle: "bob", neckColor: "#22d3ee" }),
    makeTeenieping({ id: "shashaping", ko: "샤샤핑", vi: "Shashaping", bg: "#e0f7fa", border: "#22d3ee", hair: "#38bdf8", hairStroke: "#0284c7", eye: "#0284c7", eyeDark: "#0f172a", emblem: "icecream", hairStyle: "twinbun", neckColor: "#f472b6" }),
    makeTeenieping({ id: "posilping", ko: "포실핑", vi: "Posilping", bg: "#fefce8", border: "#facc15", hair: "#fef08a", hairStroke: "#ca8a04", eye: "#d97706", eyeDark: "#451a03", emblem: "cloud", hairStyle: "puff", neckColor: "#fbbf24" }),
    makeTeenieping({ id: "mallangping", ko: "말랑핑", vi: "Mallangping", bg: "#f5f3ff", border: "#c084fc", hair: "#d8b4fe", hairStroke: "#7e22ce", eye: "#a855f7", eyeDark: "#3b0764", emblem: "candy", hairStyle: "puff", neckColor: "#c084fc" }),
    makeTeenieping({ id: "bitnaping", ko: "빛나핑", vi: "Bitnaping", bg: "#fef9c3", border: "#f59e0b", hair: "#fde047", hairStroke: "#b45309", eye: "#ea580c", eyeDark: "#451a03", emblem: "star", hairStyle: "long", neckColor: "#f59e0b" }),
    makeTeenieping({ id: "chorongping", ko: "초롱핑", vi: "Chorongping", bg: "#f7fee7", border: "#84cc16", hair: "#bef264", hairStroke: "#4d7c0f", eye: "#65a30d", eyeDark: "#1a2e05", emblem: "star", hairStyle: "twinbun", neckColor: "#84cc16" }),
    makeTeenieping({ id: "ppanjjakping", ko: "빤짝핑", vi: "Ppanjjakping", bg: "#fdf4ff", border: "#e879f9", hair: "#f0abfc", hairStroke: "#a21caf", eye: "#c026d3", eyeDark: "#4a044e", emblem: "gem", hairStyle: "twinbun", neckColor: "#e879f9" }),

    // =========================================================================
    // 🦈 SERIES 2: 핑크퐁 · 상어가족 · 원더스타 · 베베핀 올스타 (9종!)
    // =========================================================================
    {
      id: "pinkfong",
      series: "pinkfong",
      ko: "핑크퐁",
      vi: "Pinkfong",
      bg: "#fce7f3",
      border: "#f472b6",
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <polygon points="22,52 16,14 48,34" fill="#ec4899" stroke="#be185d" stroke-width="3"/>
        <polygon points="25,44 22,22 42,35" fill="#fbcfe8"/>
        <polygon points="98,52 104,14 72,34" fill="#ec4899" stroke="#be185d" stroke-width="3"/>
        <polygon points="95,44 98,22 78,35" fill="#fbcfe8"/>
        <polygon points="46,28 52,10 60,22 68,10 74,28" fill="#fbbf24" stroke="#b45309" stroke-width="2.5"/>
        <circle cx="60" cy="19" r="3" fill="#38bdf8"/>
        <ellipse cx="60" cy="68" rx="44" ry="38" fill="#f472b6" stroke="#be185d" stroke-width="3.5"/>
        <ellipse cx="60" cy="80" rx="34" ry="22" fill="#fff1f2"/>
        <circle cx="43" cy="60" r="8.5" fill="#1e1b4b"/><circle cx="40" cy="57" r="3.2" fill="#fff"/>
        <circle cx="77" cy="60" r="8.5" fill="#1e1b4b"/><circle cx="74" cy="57" r="3.2" fill="#fff"/>
        <ellipse cx="60" cy="70" rx="5" ry="3.5" fill="#1e1b4b"/>
        <path d="M50 78 Q60 88 70 78" fill="none" stroke="#be123c" stroke-width="3.5" stroke-linecap="round"/>
        <polygon points="60,97 63,103 70,104 65,108 66,115 60,111 54,115 55,108 50,104 57,103" fill="#fbbf24" stroke="#b45309" stroke-width="1.5"/>
      </svg>`,
    },
    makeShark({ id: "babyshark", ko: "아기상어", vi: "Cá mập con", bg: "#fef9c3", border: "#facc15", body: "#fde047", stroke: "#ca8a04" }),
    makeShark({ id: "mommyshark", ko: "엄마상어", vi: "Cá mập mẹ", bg: "#fce7f3", border: "#f472b6", body: "#f472b6", stroke: "#be185d", eyelashes: true, bow: true }),
    makeShark({ id: "daddyshark", ko: "아빠상어", vi: "Cá mập bố", bg: "#dbeafe", border: "#3b82f6", body: "#3b82f6", stroke: "#1d4ed8", brows: true }),
    makeShark({ id: "grandmashark", ko: "할머니상어", vi: "Cá mập bà", bg: "#ffedd5", border: "#fb923c", body: "#fb923c", stroke: "#c2410c", eyelashes: true, glasses: true }),
    makeShark({ id: "grandpashark", ko: "할아버지상어", vi: "Cá mập ông", bg: "#dcfce7", border: "#22c55e", body: "#4ade80", stroke: "#15803d", glasses: true, moustache: true }),
    {
      id: "hogi",
      series: "pinkfong",
      ko: "호기",
      vi: "Nhím Hogi",
      bg: "#ecfdf5",
      border: "#34d399",
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <!-- 초록 고슴도치 호기 (핑크퐁 원더스타) -->
        <polygon points="22,42 12,18 38,26" fill="#22c55e" stroke="#15803d" stroke-width="2.8"/>
        <polygon points="46,24 60,6 74,24" fill="#22c55e" stroke="#15803d" stroke-width="2.8"/>
        <polygon points="98,42 108,18 82,26" fill="#22c55e" stroke="#15803d" stroke-width="2.8"/>
        <circle cx="28" cy="48" r="10" fill="#86efac" stroke="#15803d" stroke-width="2.5"/>
        <circle cx="92" cy="48" r="10" fill="#86efac" stroke="#15803d" stroke-width="2.5"/>
        <ellipse cx="60" cy="68" rx="40" ry="35" fill="#4ade80" stroke="#15803d" stroke-width="3"/>
        <ellipse cx="60" cy="76" rx="31" ry="23" fill="#fef3c7"/>
        <circle cx="43" cy="64" r="11" fill="#ffffff" stroke="#1e293b" stroke-width="2.6"/>
        <circle cx="77" cy="64" r="11" fill="#ffffff" stroke="#1e293b" stroke-width="2.6"/>
        <line x1="54" y1="64" x2="66" y2="64" stroke="#1e293b" stroke-width="2.8"/>
        <circle cx="44" cy="64" r="5" fill="#1e293b"/><circle cx="42" cy="62" r="2" fill="#fff"/>
        <circle cx="76" cy="64" r="5" fill="#1e293b"/><circle cx="74" cy="62" r="2" fill="#fff"/>
        <ellipse cx="60" cy="75" rx="4.5" ry="3.2" fill="#92400e"/>
        <path d="M52 83 Q60 90 68 83" fill="none" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
    },
    {
      id: "jeni",
      series: "pinkfong",
      ko: "제니",
      vi: "Thỏ Jeni",
      bg: "#fefce8",
      border: "#facc15",
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <!-- 노랑 토끼 제니 (핑크퐁 원더스타) -->
        <ellipse cx="38" cy="28" rx="12" ry="24" transform="rotate(-12 38 28)" fill="#fde047" stroke="#ca8a04" stroke-width="3"/>
        <ellipse cx="38" cy="28" rx="6" ry="15" transform="rotate(-12 38 28)" fill="#fbcfe8"/>
        <ellipse cx="82" cy="28" rx="12" ry="24" transform="rotate(12 82 28)" fill="#fde047" stroke="#ca8a04" stroke-width="3"/>
        <ellipse cx="82" cy="28" rx="6" ry="15" transform="rotate(12 82 28)" fill="#fbcfe8"/>
        <ellipse cx="60" cy="72" rx="40" ry="34" fill="#fef08a" stroke="#ca8a04" stroke-width="3"/>
        <circle cx="44" cy="68" r="7.5" fill="#1e293b"/><circle cx="42" cy="65" r="2.8" fill="#fff"/>
        <circle cx="76" cy="68" r="7.5" fill="#1e293b"/><circle cx="74" cy="65" r="2.8" fill="#fff"/>
        <ellipse cx="32" cy="78" rx="6.5" ry="4" fill="#fb7185" opacity="0.6"/>
        <ellipse cx="88" cy="78" rx="6.5" ry="4" fill="#fb7185" opacity="0.6"/>
        <ellipse cx="60" cy="75" rx="4" ry="3" fill="#f472b6"/>
        <path d="M52 83 Q60 91 68 83" fill="none" stroke="#b45309" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
    },
    {
      id: "bebefinn",
      series: "pinkfong",
      ko: "베베핀",
      vi: "Bebefinn",
      bg: "#fff7ed",
      border: "#fb923c",
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <!-- 베베핀 (귀여운 주황 곱슬머리 아기!) -->
        <circle cx="48" cy="24" r="14" fill="#ea580c" stroke="#9a3412" stroke-width="2.6"/>
        <circle cx="64" cy="20" r="16" fill="#f97316" stroke="#9a3412" stroke-width="2.6"/>
        <circle cx="78" cy="28" r="12" fill="#ea580c" stroke="#9a3412" stroke-width="2.6"/>
        <circle cx="24" cy="68" r="9" fill="#ffedd5" stroke="#fb923c" stroke-width="2.6"/>
        <circle cx="96" cy="68" r="9" fill="#ffedd5" stroke="#fb923c" stroke-width="2.6"/>
        <ellipse cx="60" cy="68" rx="37" ry="35" fill="#fff1e6" stroke="#fb923c" stroke-width="3"/>
        <path d="M26 54 Q46 32 64 42 Q80 32 94 54 Q80 42 60 46 Q40 42 26 54 Z" fill="#f97316" stroke="#9a3412" stroke-width="2"/>
        <circle cx="45" cy="67" r="7.5" fill="#1e293b"/><circle cx="43" cy="64" r="2.8" fill="#fff"/>
        <circle cx="75" cy="67" r="7.5" fill="#1e293b"/><circle cx="73" cy="64" r="2.8" fill="#fff"/>
        <ellipse cx="34" cy="77" rx="6.5" ry="4" fill="#fb7185" opacity="0.65"/>
        <ellipse cx="86" cy="77" rx="6.5" ry="4" fill="#fb7185" opacity="0.65"/>
        <path d="M48 80 Q60 94 72 80 Z" fill="#fb7185" stroke="#be123c" stroke-width="2.4"/>
        <rect x="55" y="81" width="10" height="4.5" rx="2" fill="#fff"/>
      </svg>`,
    },

    // =========================================================================
    // 🌈 SERIES 3: 인기 친구들 (산리오 + 꼬룡이 5종!)
    // =========================================================================
    {
      id: "kuromi",
      series: "friends",
      ko: "쿠로미",
      vi: "Kuromi",
      bg: "#f3e8ff",
      border: "#a855f7",
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <path d="M36 44 L16 12 L48 26 Z" fill="#27272a" stroke="#18181b" stroke-width="3"/>
        <circle cx="16" cy="14" r="6" fill="#f472b6"/>
        <path d="M84 44 L104 12 L72 26 Z" fill="#27272a" stroke="#18181b" stroke-width="3"/>
        <circle cx="104" cy="14" r="6" fill="#f472b6"/>
        <ellipse cx="60" cy="68" rx="44" ry="38" fill="#27272a" stroke="#18181b" stroke-width="3.5"/>
        <ellipse cx="60" cy="76" rx="34" ry="26" fill="#ffffff"/>
        <circle cx="60" cy="40" r="9" fill="#f472b6"/>
        <circle cx="57" cy="39" r="2" fill="#27272a"/><circle cx="63" cy="39" r="2" fill="#27272a"/>
        <ellipse cx="44" cy="74" rx="6" ry="7.5" fill="#18181b"/><circle cx="42" cy="71" r="2.2" fill="#fff"/>
        <ellipse cx="76" cy="74" rx="6" ry="7.5" fill="#18181b"/><circle cx="74" cy="71" r="2.2" fill="#fff"/>
        <ellipse cx="60" cy="80" rx="4" ry="2.8" fill="#f472b6"/>
        <path d="M52 87 Q60 94 68 87" fill="none" stroke="#18181b" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
    },
    {
      id: "mymelody",
      series: "friends",
      ko: "마이멜로디",
      vi: "My Melody",
      bg: "#fdf2f8",
      border: "#f9a8d4",
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="38" cy="30" rx="14" ry="26" transform="rotate(-14 38 30)" fill="#f472b6" stroke="#db2777" stroke-width="3"/>
        <ellipse cx="82" cy="30" rx="14" ry="26" transform="rotate(14 82 30)" fill="#f472b6" stroke="#db2777" stroke-width="3"/>
        <ellipse cx="60" cy="72" rx="44" ry="36" fill="#f472b6" stroke="#db2777" stroke-width="3.5"/>
        <ellipse cx="60" cy="78" rx="33" ry="25" fill="#ffffff"/>
        <circle cx="84" cy="46" r="10" fill="#fef08a" stroke="#eab308" stroke-width="2.5"/>
        <circle cx="84" cy="46" r="4" fill="#f97316"/>
        <ellipse cx="44" cy="76" rx="5.5" ry="7" fill="#1e1b4b"/>
        <ellipse cx="76" cy="76" rx="5.5" ry="7" fill="#1e1b4b"/>
        <ellipse cx="60" cy="82" rx="4.5" ry="3" fill="#facc15"/>
        <path d="M53 88 Q60 94 67 88" fill="none" stroke="#db2777" stroke-width="2.8" stroke-linecap="round"/>
      </svg>`,
    },
    {
      id: "cinnamoroll",
      series: "friends",
      ko: "시나모롤",
      vi: "Cinnamoroll",
      bg: "#e0f2fe",
      border: "#38bdf8",
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="18" cy="68" rx="14" ry="28" transform="rotate(24 18 68)" fill="#ffffff" stroke="#7dd3fc" stroke-width="3.5"/>
        <ellipse cx="102" cy="68" rx="14" ry="28" transform="rotate(-24 102 68)" fill="#ffffff" stroke="#7dd3fc" stroke-width="3.5"/>
        <ellipse cx="60" cy="64" rx="38" ry="32" fill="#ffffff" stroke="#7dd3fc" stroke-width="3.5"/>
        <ellipse cx="44" cy="62" rx="5.5" ry="7" fill="#0284c7"/><circle cx="42" cy="59" r="2" fill="#fff"/>
        <ellipse cx="76" cy="62" rx="5.5" ry="7" fill="#0284c7"/><circle cx="74" cy="59" r="2" fill="#fff"/>
        <ellipse cx="34" cy="72" rx="7" ry="4.5" fill="#fda4af" opacity="0.7"/>
        <ellipse cx="86" cy="72" rx="7" ry="4.5" fill="#fda4af" opacity="0.7"/>
        <path d="M52 72 Q56 77 60 73 Q64 77 68 72" fill="none" stroke="#0369a1" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
    },
    {
      id: "hellokitty",
      series: "friends",
      ko: "헬로키티",
      vi: "Hello Kitty",
      bg: "#fef2f2",
      border: "#f87171",
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <polygon points="24,52 22,18 50,34" fill="#ffffff" stroke="#334155" stroke-width="3.5"/>
        <polygon points="96,52 98,18 70,34" fill="#ffffff" stroke="#334155" stroke-width="3.5"/>
        <ellipse cx="60" cy="68" rx="44" ry="36" fill="#ffffff" stroke="#334155" stroke-width="3.5"/>
        <ellipse cx="80" cy="36" rx="11" ry="8" transform="rotate(18 80 36)" fill="#ef4444" stroke="#991b1b" stroke-width="2.5"/>
        <ellipse cx="96" cy="44" rx="10" ry="7" transform="rotate(18 96 44)" fill="#ef4444" stroke="#991b1b" stroke-width="2.5"/>
        <circle cx="88" cy="40" r="6" fill="#ef4444" stroke="#991b1b" stroke-width="2.5"/>
        <ellipse cx="42" cy="70" rx="5" ry="6.5" fill="#1e293b"/>
        <ellipse cx="78" cy="70" rx="5" ry="6.5" fill="#1e293b"/>
        <ellipse cx="60" cy="77" rx="5.5" ry="4" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>
        <line x1="12" y1="64" x2="26" y2="66" stroke="#334155" stroke-width="3" stroke-linecap="round"/>
        <line x1="10" y1="74" x2="25" y2="74" stroke="#334155" stroke-width="3" stroke-linecap="round"/>
        <line x1="94" y1="66" x2="108" y2="64" stroke="#334155" stroke-width="3" stroke-linecap="round"/>
        <line x1="95" y1="74" x2="110" y2="74" stroke="#334155" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
    },
    {
      id: "kkoryong",
      series: "friends",
      ko: "꼬룡이",
      vi: "Khủng long xanh",
      bg: "#dbeafe",
      border: "#60a5fa",
      svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <polygon points="56,12 64,28 48,28" fill="#facc15" stroke="#ca8a04" stroke-width="2.5"/>
        <polygon points="40,20 48,32 34,34" fill="#facc15" stroke="#ca8a04" stroke-width="2.5"/>
        <polygon points="74,20 82,34 68,32" fill="#facc15" stroke="#ca8a04" stroke-width="2.5"/>
        <ellipse cx="60" cy="68" rx="44" ry="38" fill="#60a5fa" stroke="#2563eb" stroke-width="3.5"/>
        <ellipse cx="60" cy="84" rx="28" ry="18" fill="#fef9c3"/>
        <circle cx="43" cy="56" r="8.5" fill="#1e1b4b"/><circle cx="40" cy="53" r="3" fill="#fff"/>
        <circle cx="77" cy="56" r="8.5" fill="#1e1b4b"/><circle cx="74" cy="53" r="3" fill="#fff"/>
        <ellipse cx="32" cy="68" rx="7" ry="4.5" fill="#fda4af" opacity="0.7"/>
        <ellipse cx="88" cy="68" rx="7" ry="4.5" fill="#fda4af" opacity="0.7"/>
        <path d="M44 72 Q60 92 76 72 Z" fill="#fb7185" stroke="#be123c" stroke-width="2.8"/>
        <polygon points="50,73 53,79 56,73" fill="#fff"/>
        <polygon points="64,73 67,79 70,73" fill="#fff"/>
      </svg>`,
    },
  ];
})();
