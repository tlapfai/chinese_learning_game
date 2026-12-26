import type { VoiceLang } from '../types/game';

export type SfxKind = 'correct' | 'bonk' | 'coin' | 'magic' | 'win' | 'alarm';

let audioCtx: AudioContext | null = null;
let mobileUnlocked = false;
let activeWaitTimer: ReturnType<typeof setTimeout> | null = null;
let activeSafetyTimer: ReturnType<typeof setTimeout> | null = null;
let activeSpeechId = 0;
let activeVoiceLang: VoiceLang = 'yue-HK';

export function setVoiceLang(lang: VoiceLang): void {
  activeVoiceLang = lang === 'zh-TW' ? 'zh-TW' : 'yue-HK';
}

export function getVoiceLang(): VoiceLang {
  return activeVoiceLang;
}

/**
 * Lightly adapts Cantonese colloquial sentences for natural Taiwan Mandarin (國語)
 * playback while leaving single-character / short 2-char quiz targets untouched.
 */
function adaptTextForVoice(text: string, lang: VoiceLang): string {
  if (lang !== 'zh-TW' || text.length <= 2) return text;
  const replacements: [RegExp, string][] = [
    [/我哋/g, '我們'],
    [/你哋/g, '你們'],
    [/佢哋/g, '他們'],
    [/邊度/g, '哪裡'],
    [/幾多/g, '多少'],
    [/點解/g, '為什麼'],
    [/點樣/g, '怎麼'],
    [/呢個/g, '這個'],
    [/嗰個/g, '那個'],
    [/呢度/g, '這裡'],
    [/嗰度/g, '那裡'],
    [/唔該/g, '請問'],
    [/唔見咗/g, '不見了'],
    [/唔夠/g, '不夠'],
    [/唔好/g, '不要'],
    [/唔係/g, '不是'],
    [/有冇/g, '有沒有'],
    [/可唔可以/g, '可不可以'],
    [/好味/g, '好吃'],
    [/答啱/g, '答對'],
    [/揸車/g, '開車'],
    [/架車/g, '這台車'],
    [/落車/g, '下車'],
    [/快啲/g, '快點'],
    [/慢慢嚟/g, '慢慢來'],
    [/補充返啲/g, '補充一些'],
    [/返去/g, '回去'],
    [/嘅/g, '的'],
    [/喺/g, '在'],
    [/咗/g, '了'],
    [/佢/g, '他'],
    [/畀/g, '給'],
    [/睇/g, '看'],
    [/嚟/g, '來'],
    [/攞/g, '拿'],
    [/揀/g, '選'],
    [/搵/g, '找'],
    [/撳/g, '按'],
    [/唔/g, '不'],
  ];
  let out = text;
  for (const [re, sub] of replacements) {
    out = out.replace(re, sub);
  }
  return out;
}

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Unlocks Web Audio and primes SpeechSynthesis on the first user gesture
 * (essential for iPad Safari / iOS audio policies).
 */
export function unlockAudioForMobile(): void {
  if (mobileUnlocked) return;
  mobileUnlocked = true;
  const ctx = getAudioContext();
  if (ctx) {
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore unlock errors
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.getVoices();
      const primer = new SpeechSynthesisUtterance('');
      primer.volume = 0;
      primer.lang = activeVoiceLang === 'zh-TW' ? 'zh-TW' : 'zh-HK';
      window.speechSynthesis.speak(primer);
    } catch {
      // ignore primer errors
    }
  }
}

function playTone(
  freq: number,
  dur: number,
  soundOn: boolean,
  type: OscillatorType = 'sine',
  vol = 0.14,
  delay = 0
): void {
  if (!soundOn) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch {
    // ignore Web Audio errors
  }
}

export function playSFX(kind: SfxKind, soundOn: boolean): void {
  if (!soundOn) return;
  if (kind === 'correct') {
    playTone(523, 0.11, true, 'triangle', 0.16, 0);
    playTone(659, 0.14, true, 'triangle', 0.16, 0.08);
    playTone(784, 0.2, true, 'triangle', 0.16, 0.16);
  } else if (kind === 'bonk') {
    playTone(210, 0.14, true, 'sawtooth', 0.11, 0);
    playTone(155, 0.18, true, 'sawtooth', 0.11, 0.1);
  } else if (kind === 'coin') {
    playTone(987, 0.09, true, 'sine', 0.14, 0);
    playTone(1318, 0.18, true, 'sine', 0.14, 0.08);
  } else if (kind === 'magic') {
    [440, 554, 659, 880].forEach((f, i) => playTone(f, 0.15, true, 'triangle', 0.13, i * 0.06));
  } else if (kind === 'win') {
    [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.22, true, 'triangle', 0.16, i * 0.09));
  } else if (kind === 'alarm') {
    playTone(320, 0.16, true, 'square', 0.1, 0);
    playTone(240, 0.22, true, 'square', 0.1, 0.16);
  }
}

export function playHorn(horn: 'classic' | 'melody' | 'bell', soundOn: boolean): void {
  if (!soundOn) return;
  if (horn === 'classic') {
    playTone(370, 0.15, true, 'sawtooth', 0.11, 0);
    playTone(466, 0.15, true, 'sawtooth', 0.09, 0);
    playTone(370, 0.2, true, 'sawtooth', 0.11, 0.19);
    playTone(466, 0.2, true, 'sawtooth', 0.09, 0.19);
  } else if (horn === 'melody') {
    const notes = [523, 659, 784, 659, 880];
    notes.forEach((f, i) => playTone(f, 0.12, true, 'triangle', 0.15, i * 0.09));
  } else {
    // bell (car-sized bicycle / ice cream bell!)
    playTone(1320, 0.1, true, 'sine', 0.16, 0);
    playTone(1760, 0.16, true, 'sine', 0.14, 0.08);
    playTone(1320, 0.1, true, 'sine', 0.16, 0.2);
    playTone(1760, 0.18, true, 'sine', 0.14, 0.28);
  }
}

export function clearAudioTimers(): void {
  activeSpeechId++;
  if (activeWaitTimer) {
    clearTimeout(activeWaitTimer);
    activeWaitTimer = null;
  }
  if (activeSafetyTimer) {
    clearTimeout(activeSafetyTimer);
    activeSafetyTimer = null;
  }
}

export function stopSpeech(): void {
  clearAudioTimers();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function pickVoiceForLang(lang: VoiceLang): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  if (lang === 'zh-TW') {
    return (
      voices.find((v) => /zh[-_]TW/i.test(v.lang)) ||
      voices.find((v) => /taiwan|meijia|hsiaochen|yating|zhiwei|國語/i.test(v.name)) ||
      voices.find((v) => /cmn|zh[-_]CN|zh[-_]Hans/i.test(v.lang)) ||
      voices.find((v) => /zh/i.test(v.lang)) ||
      null
    );
  }
  return (
    voices.find((v) => /zh[-_]HK/i.test(v.lang)) ||
    voices.find((v) => /yue/i.test(v.lang)) ||
    voices.find((v) => /cantonese|sinji|廣東話|粵/i.test(v.name)) ||
    voices.find((v) => /zh[-_]TW/i.test(v.lang)) ||
    voices.find((v) => /zh/i.test(v.lang)) ||
    null
  );
}

/**
 * Speaks text in the currently selected language (Hong Kong Cantonese or Taiwan Mandarin)
 * with an anti-freeze fallback timeout so Chrome and iPad Safari never hang.
 */
export function speakCantonese(
  text: string,
  soundOn: boolean,
  onEnd?: () => void
): () => void {
  const speechId = ++activeSpeechId;
  let finished = false;
  let safetyTimer: ReturnType<typeof setTimeout> | null = null;

  const done = () => {
    if (finished) return;
    finished = true;
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    if (speechId === activeSpeechId && onEnd) {
      onEnd();
    }
  };

  if (!soundOn || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) {
      safetyTimer = setTimeout(done, 80);
    }
    return () => {
      finished = true;
      if (safetyTimer) clearTimeout(safetyTimer);
    };
  }

  try {
    window.speechSynthesis.cancel();
    const lang = activeVoiceLang;
    const spoken = adaptTextForVoice(text, lang);
    const utterance = new SpeechSynthesisUtterance(spoken);
    const voice = pickVoiceForLang(lang);
    if (voice) utterance.voice = voice;
    utterance.lang = lang === 'zh-TW' ? 'zh-TW' : 'zh-HK';
    utterance.rate = 0.94;

    const estimatedFallbackMs = Math.min(7000, Math.max(2400, spoken.length * 240 + 1800));
    safetyTimer = setTimeout(done, estimatedFallbackMs);
    activeSafetyTimer = safetyTimer;

    utterance.onend = done;
    utterance.onerror = done;

    window.speechSynthesis.speak(utterance);
  } catch {
    done();
  }

  return () => {
    finished = true;
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
  };
}

/**
 * Reusable "Speak Answer in selected voice language, Then Wait Exactly 2 Seconds" controller.
 * Includes anti-freeze fallback if speechSynthesis never fires onend.
 */
export function speakThenWait2s(
  text: string,
  soundOn: boolean,
  onReady: () => void,
  waitMs = 2000
): () => void {
  clearAudioTimers();
  const runId = ++activeSpeechId;
  let completed = false;

  const finish = () => {
    if (completed || runId !== activeSpeechId) return;
    completed = true;
    if (activeWaitTimer) {
      clearTimeout(activeWaitTimer);
      activeWaitTimer = null;
    }
    if (activeSafetyTimer) {
      clearTimeout(activeSafetyTimer);
      activeSafetyTimer = null;
    }
    onReady();
  };

  const startPostSpeechDelay = () => {
    if (completed || runId !== activeSpeechId) return;
    if (activeSafetyTimer) {
      clearTimeout(activeSafetyTimer);
      activeSafetyTimer = null;
    }
    activeWaitTimer = setTimeout(finish, waitMs);
  };

  if (!soundOn || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    activeWaitTimer = setTimeout(finish, waitMs);
    return () => {
      completed = true;
      clearAudioTimers();
    };
  }

  try {
    window.speechSynthesis.cancel();
    const lang = activeVoiceLang;
    const spoken = adaptTextForVoice(text, lang);
    const utterance = new SpeechSynthesisUtterance(spoken);
    const voice = pickVoiceForLang(lang);
    if (voice) utterance.voice = voice;
    utterance.lang = lang === 'zh-TW' ? 'zh-TW' : 'zh-HK';
    utterance.rate = 0.94;

    const speechFallbackMs = Math.min(6200, Math.max(2000, spoken.length * 230 + 1500));
    activeSafetyTimer = setTimeout(startPostSpeechDelay, speechFallbackMs);

    utterance.onend = startPostSpeechDelay;
    utterance.onerror = startPostSpeechDelay;

    window.speechSynthesis.speak(utterance);
  } catch {
    startPostSpeechDelay();
  }

  return () => {
    completed = true;
    clearAudioTimers();
  };
}
