import { PitchDetector } from "https://esm.sh/pitchy";

const OCTAVE_MULTIPLIERS = [1 / 16, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4, 8];
const CLARITY_THRESHOLD = 0.67;
const SILENCE_TIMEOUT_MS = 2000;
const NO_INPUT_TIMEOUT_MS = 8000;
const LOWER_TOLERANCE = 23 / 24;
const UPPER_TOLERANCE = 25 / 24;
const A_HZ = 440;
const A_MIDI = 69;

let micStream = null;
let micAudioCtx = null;
let analyserNode = null;
let rafId = null;
let silenceTimerId = null;
let noInputTimerId = null;
let isRecording = false;
let startRequested = false;
let hasSung = false;
let recordedFreqs = [];
let onAutoStopCallback = null;

export function midiToFreq(midiNote) {
  return A_HZ * Math.pow(2, (midiNote - 69) / 12);
}

// Snaps to roughly the closest semitone
export function freqToMidi(frequency) {
  if (frequency == 0) {
    return null;
  }
  var normalisedFrequency = frequency;
  if (normalisedFrequency < A_HZ) {
    while (normalisedFrequency < A_HZ) {
        normalisedFrequency *= 2;
    }
  }
  if (normalisedFrequency / 2 > A_HZ) {
    while (normalisedFrequency / 2 > A_HZ) {
        normalisedFrequency /= 2;
    }
  }
  const semitone = A_HZ / 12;
  const semitonesUpFromA = Math.round((normalisedFrequency - A_HZ) / semitone);
  return A_MIDI + semitonesUpFromA;
}

export function isPitchRecording() {
  return isRecording;
}

export function computeMeanFrequency(frequencies) {
  if (!Array.isArray(frequencies) || frequencies.length === 0) {
    return null;
  }
  const sum = frequencies.reduce((acc, hz) => acc + hz, 0);
  return sum / frequencies.length;
}

export function computeMedianFrequency(frequencies) {
    if (!Array.isArray(frequencies) || frequencies.length === 0) {
      return null;
    }
    frequencies.sort((a, b) => a - b);
    return frequencies[Math.floor(frequencies.length / 2)];
}

/**
 * Checks whether `sampleFreq` falls within [11/12 * target, 13/12 * target]
 * for any octave displacement of `targetFreq`.
 */
export function matchesTargetFrequency(sampleFreq, targetFreq) {
  if (!sampleFreq || sampleFreq <= 0 || !targetFreq || targetFreq <= 0) {
    return { matched: false, matchedOctaveMultiplier: null, matchedTargetHz: null };
  }

  for (const mult of OCTAVE_MULTIPLIERS) {
    const octaveTarget = targetFreq * mult;
    const minHz = LOWER_TOLERANCE * octaveTarget;
    const maxHz = UPPER_TOLERANCE * octaveTarget;

    if (sampleFreq >= minHz && sampleFreq <= maxHz) {
      return {
        matched: true,
        matchedOctaveMultiplier: mult,
        matchedTargetHz: octaveTarget,
      };
    }
  }

  return { matched: false, matchedOctaveMultiplier: null, matchedTargetHz: null };
}

/**
 * Evaluates recorded Hz samples against one or more target MIDI notes.
 */
export function evaluateSungFrequencies(frequencies, targetMidiNote) {
  
  const medianHz = computeMedianFrequency(frequencies);
  if (!medianHz) {
    return {
      matched: false,
      medianHz: null,
      matchedMidiNote: null,
      matchedOctaveMultiplier: null,
    };
  }
  const targetHz = midiToFreq(targetMidiNote);
  const result = matchesTargetFrequency(medianHz, targetHz);
  if (result.matched) {
    return {
      matched: true,
      medianHz,
      matchedMidiNote: targetMidiNote,
      matchedOctaveMultiplier: result.matchedOctaveMultiplier,
    };
  }

  return {
    matched: false,
    medianHz,
    matchedMidiNote: freqToMidi(medianHz),
    matchedOctaveMultiplier: null,
  };
}

function clearTimers() {
  if (silenceTimerId !== null) {
    clearTimeout(silenceTimerId);
    silenceTimerId = null;
  }
  if (noInputTimerId !== null) {
    clearTimeout(noInputTimerId);
    noInputTimerId = null;
  }
}

function cleanupAudioNodes() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  clearTimers();

  if (micStream) {
    for (const track of micStream.getTracks()) {
      track.stop();
    }
    micStream = null;
  }
  analyserNode = null;
}


function finishRecording(triggerCallback) {
  const wasActive = isRecording || Boolean(micStream);
  isRecording = false;
  cleanupAudioNodes();

  if (!wasActive) {
    onAutoStopCallback = null;
    return null;
  }

  const result = {
    frequencies: [...recordedFreqs],
    medianHz: computeMedianFrequency(recordedFreqs),
  };

  const cb = onAutoStopCallback;
  onAutoStopCallback = null;

  if (triggerCallback && typeof cb === "function") {
    cb(result);
  }

  return result;
}


function getMicAudioContext() {
  if (!micAudioCtx || micAudioCtx.state === "closed") {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    micAudioCtx = new AudioContextClass();
  }
  return micAudioCtx;
}


/**
 * Stops recording manually and returns { frequencies, medianHz } (or null if nothing was active).
 */
export function stopPitchRecording() {
  startRequested = false;
  return finishRecording(false);
}

/**
 * Starts microphone capture and pitch tracking via pitchy.
 * Calls `onAutoStop({ frequencies, medianHz })` if cut off automatically by timer.
 */
export async function startPitchRecording(onAutoStop = null) {
  if (isRecording) {
    stopPitchRecording();
  }

  startRequested = true;
  recordedFreqs = [];
  hasSung = false;
  onAutoStopCallback = onAutoStop;

  let stream;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    // If user released the button while permission/stream was opening, abort cleanly
    if (!startRequested) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    micStream = stream;
    micAudioCtx = getMicAudioContext();
    if (micAudioCtx.state === "suspended") {
      await micAudioCtx.resume();
    }

    if (!startRequested) {
      cleanupAudioNodes();
      return;
    }

    const source = micAudioCtx.createMediaStreamSource(micStream);
    analyserNode = micAudioCtx.createAnalyser();
    analyserNode.fftSize = 2048;

    // Deliberately NOT connected to destination to avoid speaker feedback
    source.connect(analyserNode);
  } catch (err) {
    startRequested = false;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    cleanupAudioNodes();
    throw err;
  }

  const detector = PitchDetector.forFloat32Array(analyserNode.fftSize);
  const inputBuffer = new Float32Array(analyserNode.fftSize);
  isRecording = true;

  noInputTimerId = setTimeout(() => {
    if (isRecording && !hasSung) {
      finishRecording(true);
    }
  }, NO_INPUT_TIMEOUT_MS);

  const tick = () => {
    if (!isRecording || !analyserNode || !micAudioCtx) {
      return;
    }

    analyserNode.getFloatTimeDomainData(inputBuffer);
    const [pitchHz, clarity] = detector.findPitch(inputBuffer, micAudioCtx.sampleRate);
    // console.log(pitchHz, " Hz, ", clarity * 100, " %");
    const isClearVoice =
      clarity >= CLARITY_THRESHOLD &&
      Number.isFinite(pitchHz) &&
      pitchHz >= 60 &&
      pitchHz <= 1600;

    if (isClearVoice) {
      hasSung = true;
      recordedFreqs.push(pitchHz);

      if (silenceTimerId !== null) {
        clearTimeout(silenceTimerId);
        silenceTimerId = null;
      }
    } else if (hasSung && silenceTimerId === null) {
      silenceTimerId = setTimeout(() => {
        if (isRecording) {
          finishRecording(true);
        }
      }, SILENCE_TIMEOUT_MS);
    }

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);
}
