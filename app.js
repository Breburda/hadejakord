import { playMidiChord, stopAllChords, initPiano, getPreferPiano, togglePreferPiano } from "./audio.js";
import { getDistinctNoteCounts, generateRandomChord, midiToName } from "./chords.js";
import { startPitchRecording, isPitchRecording, stopPitchRecording, evaluateSungFrequencies, freqToMidi } from "./pitch.js";

let darkMode = false;
let currentMode = null; // "chord", "count", "pitch"
let currentChord = null;
let roundAnswered = false;
let score = 0;
let totalRounds = 0;
let singRoot = true;

const darkModeToggle = document.getElementById("dark-mode-toggle");
const soundfontToggle = document.getElementById("soundfont-toggle");
const modeScreen = document.getElementById("mode-screen");
const gameScreen = document.getElementById("game-screen");
const modeChordBtn = document.getElementById("mode-chord-btn");
const modeCountBtn = document.getElementById("mode-count-btn");
const modePitchBtn = document.getElementById("mode-pitch-btn");
const modeChordPitchBtn = document.getElementById("mode-chord-pitch-btn");
const mainControls = document.getElementById("main-controls");

const modeLabel = document.getElementById("mode-label");
const scoreDisplay = document.getElementById("score-display");
const replayBtn = document.getElementById("replay-btn");
const nextBtn = document.getElementById("next-btn");
const changeModeBtn = document.getElementById("change-mode-btn");
const answerControls = document.getElementById("answer-controls");
const feedbackEl = document.getElementById("feedback");
const question = document.getElementById("question");



function renderChordAnswerButtons() {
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

function renderMicrophoneButton() {
  answerControls.innerHTML = "";

  const mic = document.createElement("button");
  mic.type = "button";
  mic.textContent = "🎤";

  const beginHold = async (e) => {
    e.preventDefault(); // Prevents text selection / context menu on long-press
    if (!currentChord || roundAnswered || isPitchRecording()) {
      return;
    }

    await stopAllChords();
    mic.textContent = "🔴";
    feedbackEl.textContent = "Nahrávám"
    mic.classList.add("recording");

    try {
      await startPitchRecording((result) => {
        mic.textContent = "🎤";
        mic.classList.remove("recording");
        handleRecordingComplete(result);
      });
    } catch (err) {
      mic.textContent = "🎤";
      mic.classList.remove("recording");
      feedbackEl.textContent = "Mikrofon se nepodařilo zapnout.";
      console.warn("Microphone error:", err);
    }
  };

  const endHold = () => {
    // Also cancels early if user released while getUserMedia was still starting
    const result = stopPitchRecording();
    mic.textContent = "🎤";
    mic.classList.remove("recording");
    if (result) {
      handleRecordingComplete(result);
    }
  };

  mic.classList.add("recording");
  mic.addEventListener("pointerdown", beginHold);
  window.addEventListener("pointerup", endHold);
  window.addEventListener("pointercancel", endHold);

  answerControls.appendChild(mic);
}


function renderPitchHintButton() {
  const pitchHintButton = document.createElement("button");
  pitchHintButton.textContent = "Nápověda";
  pitchHintButton.addEventListener("click", () => playHint());
  
  mainControls.appendChild(pitchHintButton);
}

function playHint() {
  const correctNote = currentChord.midiNotes[singRoot ? 0 : 2];
  playMidiChord([correctNote]);
}


function handleRecordingComplete(result) {
  if (!currentChord || roundAnswered) {
    return;
  }

  const freqs = result?.frequencies ?? [];
  const outcome = evaluateSungFrequencies(freqs, currentChord.midiNotes[singRoot ? 0 : 2]);

  // No clear pitch samples were captured (e.g., user released immediately or didn't sing)
  if (!outcome.medianHz) {
    feedbackEl.textContent = "Neslyším. Nahrej znova, prosím.";
    return;
  }

  if (outcome.matched) {
    score += 1;
  }
  const sungNoteName =
    outcome.matchedMidiNote !== null
      ? midiToName(outcome.matchedMidiNote)
      : midiToName(currentChord.rootValue);
  const actualNoteName = midiToName(currentChord.midiNotes[singRoot ? 0 : 2]);

  const answerLabel = `Nahráno: ${sungNoteName}. Ve skutečnosti: ${actualNoteName}`;
  handleGuess(outcome.matched, answerLabel);
}

async function revealChordAnswer() {
  let correctButton = null;
  if (currentMode === "count") {
    correctButton = answerControls.querySelector(`[data-count="${currentChord.noteCount}"]`);
  } else {
    correctButton = answerControls.querySelector(`[data-value="${currentChord.chordType}"]`);
  }
  if (correctButton) {
    correctButton.classList.add("correct-answer");
  }
  await new Promise((r) => setTimeout(r, 1000));
}

async function startNewChordRound() {
  if (totalRounds > 0 && !roundAnswered) {
    await revealChordAnswer();
  }
  answerControls.querySelectorAll("button").forEach((button) => {
    button.classList.remove("wrong-answer", "correct-answer");
  });
  currentChord = generateRandomChord(currentMode);
  roundAnswered = false;
  replayBtn.disabled = false;
  feedbackEl.textContent = "Poslouchej a vyber odpověď.";

  playMidiChord(currentChord.midiNotes);
}


async function startNewPitchRound() {
  currentChord = generateRandomChord(currentMode);
  roundAnswered = false;
  replayBtn.disabled = false;
  feedbackEl.textContent = "Poslouchej a přezpívej tón.";

  playMidiChord(currentChord.midiNotes);
}


async function startNewChordPitchRound() {
  currentChord = generateRandomChord(currentMode);
  singRoot = Math.random() < 0.5;
  roundAnswered = false;
  replayBtn.disabled = false;
  question.textContent = `Který je ${singRoot ? "NEJNIŽSÍ" : "NEJVYŠŠÍ"} tón?`;
  feedbackEl.textContent = `Poslouchej a přezpívej daný tón.`;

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
    if (wrongBtn) {
      wrongBtn.classList.add("wrong-answer");
    }
  }
  revealChordAnswer();

  const answerLabel = `Zvoleno: ${guess === "" ? "Dur" : "Moll"}. Ve skutečnosti: ${currentChord.rootName}${currentChord.chordType === "" ? "-dur" : "-moll"}`;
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
    if (wrongBtn) {
      wrongBtn.classList.add("wrong-answer");
    }
  }
  revealChordAnswer();

  const answerLabel = `Zvoleno: ${guess} tóny. Ve skutečnosti: ${currentChord.noteCount} tóny`;
  handleGuess(isCorrect, answerLabel);
}

function handleGuess(isCorrect, answerLabel) {
  roundAnswered = true;
  totalRounds += 1;

  feedbackEl.textContent = isCorrect
    ? `Správně, nádhero! ${answerLabel}.`
    : `Bohužel ne. ${answerLabel}.`;

  scoreDisplay.textContent = `Skóre: ${score} / ${totalRounds}`;
}

function enterMode(mode) {
  currentMode = mode;
  score = 0;
  totalRounds = 0;
  scoreDisplay.textContent = "Skóre: 0 / 0";

  switch (currentMode) {
    case "chord":
      modeLabel.textContent = "Mód: Hádání typu (dur vs. moll)";
      question.textContent = "Který typ akordu slyšíš?";
      break;
    case "count":
      modeLabel.textContent = "Mód: Hádání počtu tónů v souzvuku";
      question.textContent = "Kolik tónů slyšíš?";
      break;
    case "pitch":
      modeLabel.textContent = "Mód: Přezpívání předehraného tónu";
      question.textContent = "Poslechni si tón, podrž mikrofon a zopakuj tón.";
      break;
    case "chord-pitch":
      modeLabel.textContent = "Mód: Přezpívání tónu z předehraného akordu";
      question.textContent = "Poslechni si akord, podrž mikrofon a zopakuj daný tón.";
    default:
      break;
  }

  modeScreen.hidden = true;
  gameScreen.hidden = false;
  switch (mode) {
    case "chord":
      /*Fallthrough*/
    case "count":
      renderChordAnswerButtons();
      startNewChordRound();
      break;
    case "pitch":
      renderMicrophoneButton();
      startNewPitchRound();
      break;
    case "chord-pitch":
      renderMicrophoneButton();
      renderPitchHintButton();
      startNewChordPitchRound();
      break;
    default:
      break;
  }
}

function toggleDarkMode() {
  document.body.classList.toggle("dark-mode");
  darkMode = !darkMode;
  darkModeToggle.textContent = darkMode ? "☀️" : "🌙";
}

function toggleSoundfont() {
  togglePreferPiano();
  soundfontToggle.textContent = getPreferPiano() ? "🎹" : "〰️";
}

darkModeToggle.addEventListener("click", () => toggleDarkMode());
soundfontToggle.addEventListener("click", () => toggleSoundfont());
modeChordBtn.addEventListener("click", () => enterMode("chord"));
modeCountBtn.addEventListener("click", () => enterMode("count"));
modePitchBtn.addEventListener("click", () => enterMode("pitch"));
modeChordPitchBtn.addEventListener("click", () => enterMode("chord-pitch"));


replayBtn.addEventListener("click", () => {
  if (currentChord) {
    playMidiChord(currentChord.midiNotes);
  }
});

nextBtn.addEventListener("click", () => {
  stopAllChords();
  if (!roundAnswered) {
    totalRounds += 1;
  }
  scoreDisplay.textContent = `Skóre: ${score} / ${totalRounds}`;
  if (currentMode === "pitch") {
    startNewPitchRound();
  } else if (currentMode === "chord-pitch") {
    startNewChordPitchRound();
  } else {
    startNewChordRound();
  }
});

changeModeBtn.addEventListener("click", () => {
  stopAllChords();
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
