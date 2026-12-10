import { Soundfont } from "https://esm.sh/smplr";

let audioCtx = null;
let masterGain = null;
let piano = null;
let pianoLoadPromise = null;
let pianoReady = false;
let preferPiano = true;
const activeVoices = new Set();
const durationSecs = 4;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(1, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

export function togglePreferPiano() {
  preferPiano = !preferPiano;
}

export function getPreferPiano() {
  return preferPiano;
}

export function initPiano() {
  if (pianoLoadPromise) {
    return pianoLoadPromise;
  }

  const ctx = getAudioContext();
  piano = new Soundfont(ctx, {
    instrument: "acoustic_grand_piano",
  });

  pianoLoadPromise = piano.load
    .then(() => {
      pianoReady = true;
      console.log("Piano soundfont ready.");
    })
    .catch((err) => {
      pianoLoadPromise = null;
      console.warn("Piano soundfont unavailable, using native synth:", err);
    });

  return pianoLoadPromise;
}

function midiToFreq(midiNote) {
  return 440 * Math.pow(2, (midiNote - 69) / 12);
}

export async function stopAllChords() {
  // Stop soundfont notes if active
  if (piano && pianoReady) {
    piano.stop();
  }

  if (!audioCtx || activeVoices.size === 0) {
    return;
  }

  const now = audioCtx.currentTime;
  const fadeOutSec = 0.1; // Short ramp to avoid clicks

  for (const voice of activeVoices) {
    try {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
      voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeOutSec);
      voice.osc.stop(now + fadeOutSec + 0.01);
    } catch {
      // Ignore if already stopped
    }

    await new Promise(r => setTimeout(r, fadeOutSec * 1000));

    activeVoices.delete(voice);
  }
}

function playSynthChord(midiNotes, durationSec = durationSecs) {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  const peakGain = Math.min(0.1, 0.2 / Math.max(1, midiNotes.length));

  for (const note of midiNotes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(midiToFreq(note), now);

    // Quick attack and gentle release to avoid clicking
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(masterGain);

    const voice = { osc, gain };
    activeVoices.add(voice);

    osc.onended = () => {
      activeVoices.delete(voice);
    };

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }
}

export async function playMidiChord(midiNotes, durationSec = durationSecs) {
  const ctx = getAudioContext();

  if (preferPiano && !pianoReady) {
    // Wait up to 1.5s for piano on first play; otherwise fall back to synth
    await Promise.race([
      initPiano(),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  }

  // In audio.js (or called before playing):
  if (audioCtx && audioCtx.state === "suspended") {
    await audioCtx.resume();
  }
  if (preferPiano && piano && pianoReady) {
    const now = ctx.currentTime;
    for (const note of midiNotes) {
      piano.start({
        note,
        time: now,
        duration: durationSec,
        velocity: 90,
      });
    }
    return;
  }

  // Trigger background load on first user gesture and play synth immediately
  initPiano();
  playSynthChord(midiNotes, durationSec);
}