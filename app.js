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

const PITCH_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "H"];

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

let darkMode = false;
let preferPiano = true;
let currentMode = null; // "chord" or "count"
let currentChord = null;
let roundAnswered = false;
let score = 0;
let totalRounds = 0;

const darkModeToggle = document.getElementById("dark-mode-toggle");
const soundfontToggle = document.getElementById("soundfont-toggle");
const modeScreen = document.getElementById("mode-screen");
const gameScreen = document.getElementById("game-screen");
const modeChordBtn = document.getElementById("mode-chord-btn");
const modeCountBtn = document.getElementById("mode-count-btn");

const modeLabel = document.getElementById("mode-label");
const scoreDisplay = document.getElementById("score-display");
const replayBtn = document.getElementById("replay-btn");
const nextBtn = document.getElementById("next-btn");
const changeModeBtn = document.getElementById("change-mode-btn");
const answerControls = document.getElementById("answer-controls");
const feedbackEl = document.getElementById("feedback");
const question = document.getElementById("question");

const ALLOWED_NOTE_COUNTS = [2, 3, 4];

function getDistinctNoteCounts() {
  return [...ALLOWED_NOTE_COUNTS];
}

function randomInt(maxExclusive) {
  return Math.floor(Math.random() * maxExclusive);
}

function randomItem(items) {
  return items[randomInt(items.length)];
}

function buildChord(rootValue, chordType, voicingIndex) {
  const intervals = CHORD_VOICINGS[chordType][voicingIndex];
  const midiNotes = intervals.map((offset) => 60 + rootValue + offset);

  return {
    rootValue,
    rootName: PITCH_NAMES[rootValue],
    chordType,
    voicingIndex,
    midiNotes,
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

function generateRandomChord(mode) {
  const rootValue = randomItem(Object.values(PitchClass));

  if (mode === "chord") {
    const pool = getVoicingPoolForMode("chord");
    const { chordType, voicingIndex } = randomItem(pool);
    return buildChord(rootValue, chordType, voicingIndex);
  }

  const byCount = getVoicingPoolForMode("count");
  const activeCounts = ALLOWED_NOTE_COUNTS.filter((c) => byCount.get(c).length > 0);
  const targetCount = randomItem(activeCounts);
  const { chordType, voicingIndex } = randomItem(byCount.get(targetCount));

  return buildChord(rootValue, chordType, voicingIndex);
}

function renderAnswerButtons() {
  answerControls.innerHTML = "";

  if (currentMode === "chord") {
    const options = [
      { label: "Dur   😊", value: "" },
      { label: "Moll   😞", value: "m" },
    ];
    for (const opt of options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = opt.label;
      btn.dataset.value = opt.value;
      btn.addEventListener("click", () => handleChordGuess(opt.value));
      answerControls.appendChild(btn);
    }
  } else if (currentMode === "count") {
    for (const count of getDistinctNoteCounts()) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `${count} tóny`;
      btn.dataset.count = count;
      btn.addEventListener("click", () => handleCountGuess(count));
      answerControls.appendChild(btn);
    }
  }
}


async function revealAnswer() {
    let correctButton = null;
    if (currentMode === "count") {
      correctButton = answerControls.querySelector(`[data-count="${currentChord.noteCount}"]`);
    } else {
      correctButton = answerControls.querySelector(`[data-value="${currentChord.chordType}"]`);
    }
    correctButton.classList.add("correct-answer");
    await new Promise(r => setTimeout(r, 1000));
}


async function startNewRound() {
  if (totalRounds > 0 && !roundAnswered) {
    await revealAnswer();
  }
  // await stopAllChords(); // Doesn't work very well so far.
  answerControls.querySelectorAll("button").forEach(button => {
    button.classList.remove("wrong-answer", "correct-answer");
  });
  currentChord = generateRandomChord(currentMode);
  roundAnswered = false;
  replayBtn.disabled = false;
  feedbackEl.textContent = "Poslouchej a vyber odpověď.";

  playMidiChord(currentChord.midiNotes);
}


function handleChordGuess(guess) {
  if (!currentChord || roundAnswered) {
    return;
  }
  const isCorrect = guess === currentChord.chordType;

  if (isCorrect) {
    score += 1;
  } else {
    const wrongBtn = answerControls.querySelector(`[data-value="${guess}"]`);
    wrongBtn.classList.add("wrong-answer");
  }
  revealAnswer();
  
  const answerLabel = `${currentChord.rootName}${currentChord.chordType === "" ? "-dur" : "-moll"}`;
  handleGuess(isCorrect, answerLabel);
}


function handleCountGuess(guess) {
  if (!currentChord || roundAnswered) {
    return;
  }

  const isCorrect = guess === currentChord.noteCount;

  if (isCorrect) {
    score += 1;
  } else {
    const wrongBtn = answerControls.querySelector(`[data-count="${guess}"]`);
    wrongBtn.classList.add("wrong-answer");
  }
  revealAnswer();
  
  const answerLabel = `${currentChord.noteCount} tóny`
  handleGuess(isCorrect, answerLabel);
}


function handleGuess(isCorrect, answerLabel) {
  roundAnswered = true;
  totalRounds += 1;

  feedbackEl.textContent = isCorrect
    ? `Správně! ${answerLabel}.`
    : `Bohužel ne. Ve skutečnosti ${answerLabel}.`;

  scoreDisplay.textContent = `Skóre: ${score} / ${totalRounds}`;
}

function enterMode(mode) {
  currentMode = mode;
  score = 0;
  totalRounds = 0;
  scoreDisplay.textContent = "Skóre: 0 / 0";

  if (mode === "chord") {
    modeLabel.textContent = "Mód: Hádání typu (dur vs. moll)"
    question.textContent = "Který typ akordu slyšíš?"
  } else {
    modeLabel.textContent = "Mód: Hádání počtu tónů v souzvuku"
    question.textContent = "Kolik tónů slyšíš?"
  }
  

  modeScreen.hidden = true;
  gameScreen.hidden = false;

  renderAnswerButtons();
  startNewRound();
}


function toggleDarkMode() {
  document.body.classList.toggle("dark-mode");
  darkMode = !darkMode;
  if (darkMode) {
    darkModeToggle.textContent = "☀️";
  } else {
    darkModeToggle.textContent = "🌙";
  }
}


function toggleSoundfont() {
    togglePreferPiano();
    if (getPreferPiano()) {
        soundfontToggle.textContent = "🎹";
    } else {
        soundfontToggle.textContent = "〰️";
    }
}


darkModeToggle.addEventListener("click", () => toggleDarkMode());
soundfontToggle.addEventListener("click", () => toggleSoundfont());
modeChordBtn.addEventListener("click", () => enterMode("chord"));
modeCountBtn.addEventListener("click", () => enterMode("count"));

replayBtn.addEventListener("click", () => {
  if (currentChord) {
    playMidiChord(currentChord.midiNotes);
  }
});

nextBtn.addEventListener("click", () => {
  if (!roundAnswered) {
    totalRounds += 1;
  }
  scoreDisplay.textContent = `Skóre: ${score} / ${totalRounds}`;
  startNewRound();
});

changeModeBtn.addEventListener("click", () => {
  currentMode = null;
  currentChord = null;
  replayBtn.disabled = true;
  feedbackEl.textContent = "";
  gameScreen.hidden = true;
  modeScreen.hidden = false;
});

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("Service Worker registration failed:", err);
    });
  });
}