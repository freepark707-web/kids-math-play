// 🎵 Kids Music Box — 동요 & 만화 주제곡 신디사이저 (v3.0)
// 100% zero-lag Web Audio API cheerful xylophone + bouncy bass!
// Auto-ducks softly whenever the teacher's voice MP3 speaks!
(() => {
  "use strict";

  const NOTE_HZ = {
    R: 0,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50,
  };

  // [note, beats] — cheerful, unmistakable kids songs & cartoon themes!
  const SONGS = [
    {
      id: "babyshark",
      ko: "🦈 아기상어 송",
      vi: "🦈 Cá mập con",
      bpm: 128,
      notes: [
        ["D4", 1], ["E4", 1], ["G4", 0.5], ["G4", 0.5], ["G4", 0.5], ["G4", 0.25], ["G4", 0.5], ["G4", 0.25], ["G4", 0.5],
        ["D4", 0.5], ["E4", 0.5], ["G4", 0.5], ["G4", 0.5], ["G4", 0.5], ["G4", 0.25], ["G4", 0.5], ["G4", 0.25], ["G4", 0.5],
        ["D4", 0.5], ["E4", 0.5], ["G4", 0.5], ["G4", 0.5], ["G4", 0.5], ["G4", 0.25], ["G4", 0.5], ["G4", 0.25], ["G4", 0.5],
        ["G4", 0.5], ["G4", 0.5], ["F4", 1.5], ["R", 0.5],
      ],
    },
    {
      id: "hachuping",
      ko: "🎀 하츄핑 반짝송",
      vi: "🎀 Nhạc Hachuping",
      bpm: 136,
      notes: [
        ["C5", 0.5], ["E5", 0.5], ["G5", 0.5], ["A5", 0.5], ["G5", 0.5], ["E5", 0.5], ["C5", 1],
        ["D5", 0.5], ["F5", 0.5], ["A5", 0.5], ["G5", 0.5], ["E5", 1], ["R", 0.5], ["G4", 0.5],
        ["C5", 0.5], ["C5", 0.5], ["E5", 0.5], ["G5", 0.5], ["A5", 0.5], ["G5", 0.5], ["E5", 0.5], ["D5", 0.5],
        ["C5", 0.5], ["E5", 0.5], ["D5", 0.5], ["G5", 0.5], ["C6", 1.5], ["R", 0.5],
      ],
    },
    {
      id: "threebears",
      ko: "🐻 곰 세 마리",
      vi: "🐻 Ba chú gấu",
      bpm: 124,
      notes: [
        ["C5", 0.5], ["C5", 0.25], ["C5", 0.25], ["C5", 0.5], ["C5", 0.5],
        ["E5", 0.5], ["G5", 0.25], ["G5", 0.25], ["E5", 0.5], ["C5", 0.5],
        ["G5", 0.25], ["G5", 0.25], ["E5", 0.5], ["G5", 0.25], ["G5", 0.25], ["E5", 0.5],
        ["C5", 0.5], ["C5", 0.5], ["C5", 1],
        ["G5", 0.5], ["G5", 0.5], ["E5", 0.5], ["C5", 0.5],
        ["G5", 0.5], ["G5", 0.5], ["G5", 1],
        ["G5", 0.5], ["G5", 0.5], ["E5", 0.5], ["C5", 0.5],
        ["G5", 0.25], ["G5", 0.25], ["G5", 0.5], ["G5", 1],
        ["G5", 0.5], ["G5", 0.5], ["E5", 0.5], ["C5", 0.5],
        ["G5", 0.25], ["G5", 0.25], ["G5", 0.25], ["A5", 0.25], ["G5", 1],
        ["C6", 0.5], ["G5", 0.5], ["C6", 0.5], ["G5", 0.5],
        ["E5", 0.5], ["D5", 0.5], ["C5", 1],
      ],
    },
    {
      id: "twinkle",
      ko: "⭐ 반짝반짝 작은별",
      vi: "⭐ Ngôi sao nhỏ",
      bpm: 118,
      notes: [
        ["C5", 0.5], ["C5", 0.5], ["G5", 0.5], ["G5", 0.5], ["A5", 0.5], ["A5", 0.5], ["G5", 1],
        ["F5", 0.5], ["F5", 0.5], ["E5", 0.5], ["E5", 0.5], ["D5", 0.5], ["D5", 0.5], ["C5", 1],
        ["G5", 0.5], ["G5", 0.5], ["F5", 0.5], ["F5", 0.5], ["E5", 0.5], ["E5", 0.5], ["D5", 1],
        ["G5", 0.5], ["G5", 0.5], ["F5", 0.5], ["F5", 0.5], ["E5", 0.5], ["E5", 0.5], ["D5", 1],
        ["C5", 0.5], ["C5", 0.5], ["G5", 0.5], ["G5", 0.5], ["A5", 0.5], ["A5", 0.5], ["G5", 1],
        ["F5", 0.5], ["F5", 0.5], ["E5", 0.5], ["E5", 0.5], ["D5", 0.5], ["D5", 0.5], ["C5", 1],
      ],
    },
    {
      id: "motconvit",
      ko: "🦆 꽥꽥 아기오리 (베트남 동요)",
      vi: "🦆 Một con vịt",
      bpm: 122,
      notes: [
        ["C5", 0.5], ["C5", 0.5], ["E5", 0.5], ["G5", 0.5], ["A5", 0.5], ["G5", 0.5], ["E5", 1],
        ["D5", 0.5], ["D5", 0.5], ["F5", 0.5], ["E5", 0.5], ["D5", 0.5], ["E5", 0.5], ["C5", 1],
        ["G5", 0.5], ["G5", 0.5], ["A5", 0.5], ["G5", 0.5], ["E5", 0.5], ["D5", 0.5], ["C5", 1],
        ["D5", 0.5], ["E5", 0.5], ["G5", 0.5], ["E5", 0.5], ["D5", 0.5], ["C5", 1.5],
      ],
    },
    {
      id: "wheelsbus",
      ko: "🚌 부릉부릉 율동송",
      vi: "🚌 Xe buýt vui nhộn",
      bpm: 126,
      notes: [
        ["C5", 0.5], ["F5", 0.5], ["F5", 0.25], ["F5", 0.25], ["F5", 0.5], ["A5", 0.5], ["C6", 0.5], ["A5", 0.5], ["F5", 1],
        ["G5", 0.5], ["E5", 0.5], ["C5", 1], ["C6", 0.5], ["A5", 0.5], ["F5", 1],
        ["C5", 0.5], ["F5", 0.5], ["F5", 0.25], ["F5", 0.25], ["F5", 0.5], ["A5", 0.5], ["C6", 0.5], ["A5", 0.5], ["F5", 1],
        ["G5", 0.5], ["C5", 0.5], ["F5", 1.5], ["R", 0.5],
      ],
    },
  ];

  let ctx = null;
  let masterGain = null;
  let bgmPlaying = false;
  let songIdx = 0;
  let noteIdx = 0;
  let timerId = null;
  let isDucked = false;
  let isPartyBoost = false;

  function ensureAudio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.22;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function updateMasterVol() {
    if (!masterGain || !ctx) return;
    // 성우 목소리 재생 중에는 자동 덕킹(0.06), 댄스 타임은 0.34, 일반 배경은 0.17!
    const target = isDucked ? 0.055 : isPartyBoost ? 0.34 : 0.17;
    try {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    } catch (_) {
      masterGain.gain.value = target;
    }
  }

  function playBellNote(freq, durSec) {
    const c = ensureAudio();
    if (!c || !masterGain || !freq) return;
    const now = c.currentTime;

    // Bright kids xylophone/marimba main tone
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.55, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.12, durSec * 0.92));
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + durSec + 0.03);

    // Sparkling music-box harmonic (+1 octave soft chime)
    const harm = c.createOscillator();
    const hg = c.createGain();
    harm.type = "sine";
    harm.frequency.setValueAtTime(freq * 2, now);
    hg.gain.setValueAtTime(0.001, now);
    hg.gain.exponentialRampToValueAtTime(0.16, now + 0.01);
    hg.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.18, durSec * 0.65));
    harm.connect(hg);
    hg.connect(masterGain);
    harm.start(now);
    harm.stop(now + durSec + 0.02);

    // Gentle bouncy bass pulse on strong beats
    if (noteIdx % 2 === 0) {
      const bass = c.createOscillator();
      const bg = c.createGain();
      bass.type = "sine";
      bass.frequency.setValueAtTime(freq / 2, now);
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
      bg.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.22, durSec));
      bass.connect(bg);
      bg.connect(masterGain);
      bass.start(now);
      bass.stop(now + durSec + 0.02);
    }
  }

  function scheduleNext() {
    if (!bgmPlaying) return;
    const song = SONGS[songIdx % SONGS.length];
    const [noteName, beats] = song.notes[noteIdx % song.notes.length];
    const secPerBeat = 60 / song.bpm;
    const dur = beats * secPerBeat;

    const hz = NOTE_HZ[noteName] || 0;
    if (hz > 0) playBellNote(hz, dur);

    noteIdx += 1;
    if (noteIdx >= song.notes.length) {
      noteIdx = 0;
      // 한 곡 끝나면 다음 신나는 동요로 자연스럽게 이어짐!
      songIdx = (songIdx + 1) % SONGS.length;
      if (typeof window.onKidsSongChange === "function") {
        window.onKidsSongChange(SONGS[songIdx]);
      }
    }

    timerId = window.setTimeout(scheduleNext, Math.max(80, Math.round(dur * 1000)));
  }

  window.KidsMusicBox = {
    songs: SONGS,
    isPlaying: () => bgmPlaying,
    currentSong: () => SONGS[songIdx % SONGS.length],
    unlock() {
      // iOS Safari / Android Chrome 자동재생 잠금 해제 (사용자 탭 안에서 무음으로 AudioContext 깨우기)
      const c = ensureAudio();
      if (!c) return;
      try {
        if (c.state === "suspended") c.resume().catch(() => {});
        const buf = c.createBuffer(1, 1, 22050);
        const src = c.createBufferSource();
        src.buffer = buf;
        src.connect(c.destination);
        src.start(0);
      } catch (_) {}
    },
    start(idx = null) {
      ensureAudio();
      if (typeof idx === "number") {
        songIdx = ((idx % SONGS.length) + SONGS.length) % SONGS.length;
        noteIdx = 0;
      }
      if (bgmPlaying) {
        if (timerId) clearTimeout(timerId);
      }
      bgmPlaying = true;
      updateMasterVol();
      scheduleNext();
      return SONGS[songIdx];
    },
    stop() {
      bgmPlaying = false;
      isPartyBoost = false;
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
    },
    nextSong() {
      songIdx = (songIdx + 1) % SONGS.length;
      noteIdx = 0;
      return this.start(songIdx);
    },
    setDucking(duck) {
      isDucked = Boolean(duck);
      updateMasterVol();
    },
    startPartyDance(preferId = null) {
      isPartyBoost = true;
      if (preferId) {
        const found = SONGS.findIndex((s) => s.id === preferId);
        if (found >= 0) songIdx = found;
      } else {
        songIdx = (songIdx + 1) % SONGS.length;
      }
      noteIdx = 0;
      return this.start(songIdx);
    },
    endPartyDance(keepBgm) {
      isPartyBoost = false;
      if (keepBgm) {
        updateMasterVol();
      } else {
        this.stop();
      }
    },
  };
})();
