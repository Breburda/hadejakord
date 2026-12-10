import { playMidiChord, stopAllChords, initPiano, getPreferPiano, togglePreferPiano } from "./audio.js";

const PitchClass = Object.freeze({
  C: 0,
  CIS: 1,
  D: 2,
  DIS: 3,
  E: 4,
  F: 5,
  FIS: 6,
  G: 7,
  GIS: 8,
  A: 9,
  B: 10,
  H: 11,
});

export const PITCH_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "H"];

// Using major ("") and minor ("m") voicings from your earlier table
const CHORD_VOICINGS = {
    '': [[0, 4, 7], [-24, -17, -8], [0, 7, 16], [4, 7, 12], [7, 12, 16], [-5, 0, 4], [-24, -12, -5, 0, 4, 7], [-12, -5, 0, 7, 12, 16], [4, 12, 19]],
    'm': [[0, 3, 7], [-24, -17, -9], [0, 7, 15], [3, 7, 12], [7, 12, 15], [-5, 0, 3], [-24, -12, -5, 0, 3, 7], [-12, -5, 0, 7, 12, 15], [3, 12, 19]],
    'm-5': [[0, 3, 6], [-24, -18, -9], [0, 6, 15], [3, 6, 12], [6, 12, 15], [-6, 0, 3], [-24, -12, -6, 0, 3, 6], [-12, -6, 0, 6, 12, 15], [3, 12, 18]],
    'maj7': [[0, 4, 7, 11], [7, 11, 12, 16], [19, 23, 24, 28], [-24, -12, -5, -1, 4, 7], [-12, -5, 4, 11], [0, 11, 16, 19]],
    '7': [[0, 4, 7, 10], [7, 10, 12, 16], [19, 22, 24, 28], [-24, -12, -5, -2, 4, 7], [-12, -5, 4, 10], [0, 10, 16, 19]],
    'm7': [[0, 3, 7, 10], [7, 10, 12, 15], [19, 22, 24, 27], [-24, -12, -5, -2, 3, 7], [-12, -5, 3, 10], [0, 10, 15, 19]],
    'm6': [[0, 3, 7, 9], [7, 9, 12, 15], [19, 21, 24, 27], [-24, -12, -5, 3, 7, 9, 15], [-12, -5, 3, 9], [0, 9, 15, 19]],
    'dim7': [[0, 3, 6, 9], [-12, -3, 6, 15], [0, 9, 18, 27], [-24, -12, -6, 3, 6, 9, 15], [-12, -6, 3, 9], [0, 9, 15, 18]],
    'mmaj7': [[0, 3, 7, 11], [7, 11, 12, 15], [19, 23, 24, 27], [-24, -12, -5, -1, 3, 7], [-12, -5, 3, 11], [0, 11, 15, 19]],
    'aug': [[0, 4, 8], [-24, -16, -8], [0, 8, 16], [-12, -4, 4], [8, 16, 24], [12, 16, 20]],
    'augmaj7': [[0, 4, 8, 11], [8, 11, 12, 16], [20, 23, 24, 28], [-24, -12, -4, -1, 4, 8], [-12, -4, 4, 11], [0, 11, 16, 20]],
    '7-5': [[0, 4, 6, 10], [6, 10, 12, 16], [18, 22, 24, 28], [-24, -12, -6, -2, 4, 6], [-12, -6, 4, 10], [0, 10, 16, 18]],
    'add9': [[0, 4, 7, 14], [7, 12, 14, 16], [19, 24, 26, 28], [-24, -12, -5, 2, 4, 7], [-12, -5, 4, 14], [0, 14, 16, 19]],
    // 'maj9': [[0, 4, 7, 11, 14], [7, 11, 12, 14, 16], [19, 23, 24, 26, 28], [-24, -12, -5, -1, 2, 4, 7], [-12, -5, 4, 11, 14], [0, 11, 14, 16, 19]],
    'sus': [[0, 5, 7], [-24, -17, -7], [0, 7, 17], [-5, 0, 5], [-12, -5, 5], [0, 7, 17]],
    'maj7-5': [[0, 4, 6, 11], [6, 11, 12, 16], [18, 23, 24, 28], [-24, -12, -6, -1, 4, 6], [-12, -6, 4, 11], [0, 11, 16, 18]],

    'dyad_min_2': [
        [0, 1], [0, 11], [0, 13],
        [12, 13], [12, 23], [24, 25]
    ],
    'dyad_maj_2': [
        [0, 2], [0, 10], [0, 14],
        [12, 14], [12, 22], [24, 26]
    ],

    // Thirds (including sixths and tenths)
    'dyad_min_3': [
        [0, 3], [0, 9], [0, 15],
        [12, 15], [12, 21], [24, 27]
    ],
    'dyad_maj_3': [
        [0, 4], [0, 8], [0, 16],
        [12, 16], [12, 20], [24, 28]
    ],

    // Fifths (including fourths)
    'dyad_5': [
        [0, 7], [0, 5], [0, 19],
        [12, 19], [12, 17], [24, 31]
    ],

    // Tritone
    'dyad_b5': [
        [0, 6], [0, 6], [0, 18],
        [12, 18], [12, 18], [24, 30]
    ],

    'cluster_semitone_3': [
        [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 6], [0, 6, 7]
    ],

    'cluster_whole_tone_3': [
        [0, 2, 4], [0, 3, 5], [0, 4, 6], [0, 6, 7], [0, 5, 7], [0, 2, 6]
    ]
};

export const MIDI_C = 60;
const OCTAVE_SEMITONES = 12;

const ALLOWED_NOTE_COUNTS = [2, 3, 4];

const SINGLE_NOTE_OCTAVES = [0, 1, 2, 2];

export function midiToName(midiNote) {
    return PITCH_NAMES[(midiNote - MIDI_C) % OCTAVE_SEMITONES];
}

export function getDistinctNoteCounts() {
  return [...ALLOWED_NOTE_COUNTS];
}

function randomInt(maxExclusive) {
  return Math.floor(Math.random() * maxExclusive);
}

function randomItem(items) {
  return items[randomInt(items.length)];
}

function buildChord(rootValue, chordType, voicingIndex, transposeRandomly = false) {
  const intervals = CHORD_VOICINGS[chordType][voicingIndex];
  const midiNotes = intervals.map((offset) => 60 + rootValue + offset);

  const octaveOffset = randomItem([-1, 0, 0, 1]);
  return {
    rootValue,
    rootName: PITCH_NAMES[rootValue],
    chordType,
    voicingIndex,
    midiNotes: midiNotes.map((note) => note + octaveOffset * OCTAVE_SEMITONES * (transposeRandomly ? 1 : 0)),
    noteCount: midiNotes.length,
  };
}

function getVoicingPoolForMode(mode) {
  if (mode === "chord") {
    const pool = [];
    for (const chordType of ["", "m"]) {
      const voicings = CHORD_VOICINGS[chordType] ?? [];
      voicings.forEach((_, voicingIndex) => {
        pool.push({ chordType, voicingIndex });
      });
    }
    return pool;
  }

  if (mode === "chord-pitch") {
    /*const pool = [];
    for (const chordType of ["", "m"]) {
      for (const offset of [-1, 0, 1]) {
        pool.push((CHORD_VOICINGS[chordType][0]).map((note) => note + OCTAVE_SEMITONES * offset));
      }
    }
    return pool;*/
    const pool = [];
    for (const chordType of ["", "m"]) {
      const voicings = CHORD_VOICINGS[chordType] ?? [];
      pool.push({ chordType, 0 });
    }
  }

  // For "count" mode: collect all voicings whose note count is in ALLOWED_NOTE_COUNTS
  const byCount = new Map(ALLOWED_NOTE_COUNTS.map((count) => [count, []]));

  for (const [chordType, voicings] of Object.entries(CHORD_VOICINGS)) {
    voicings.forEach((intervals, voicingIndex) => {
      const count = intervals.length;
      if (byCount.has(count)) {
        byCount.get(count).push({ chordType, voicingIndex });
      }
    });
  }

  return byCount;
}

export function generateRandomChord(mode) {
  const rootValue = randomItem(Object.values(PitchClass));

  if (mode === "chord") {
    const pool = getVoicingPoolForMode("chord");
    const { chordType, voicingIndex } = randomItem(pool);
    return buildChord(rootValue, chordType, voicingIndex);
  }

  if (mode === "count") {
    const byCount = getVoicingPoolForMode("count");
    const activeCounts = ALLOWED_NOTE_COUNTS.filter((c) => byCount.get(c).length > 0);
    const targetCount = randomItem(activeCounts);
    const { chordType, voicingIndex } = randomItem(byCount.get(targetCount));
    return buildChord(rootValue, chordType, voicingIndex);
  }

  if (mode === "pitch") {
    const note = MIDI_C + rootValue + OCTAVE_SEMITONES * randomItem(SINGLE_NOTE_OCTAVES);
    return {
        rootValue: rootValue,
        rootName: PITCH_NAMES[rootValue],
        chordType: null,
        voicingIndex: null,
        midiNotes: [note],
        noteCount: 1
    };
  }

  if (mode === "chord-pitch") {
    const pool = getVoicingPoolForMode("chordPitch");
    const { chordType, voicingIndex } = randomItem(pool);
    return buildChord(rootValue, chordType, 0, true);
  }
}
