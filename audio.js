let audioCtx = null;
let masterGain = null;
const activeVoices = new Set();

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

function midiToFreq(midiNote) {
  return 440 * Math.pow(2, (midiNote - 69) / 12);
}

async function stopAllChords() {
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

function playMidiChord(midiNotes, durationSec = 4) {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  const peakGain = Math.min(0.18, 0.5 / Math.max(1, midiNotes.length));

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