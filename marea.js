const TIDE_TARGETS = [20, 40, 60, 80, 100];
const TIDE_STORAGE_KEY = "gd_tide_challenge_progress_v2";
const TIDE_DIFFICULTIES = {
  easy: { label: "Easy Demon", attempts: 15 },
  medium: { label: "Medium Demon", attempts: 12 },
  hard: { label: "Hard Demon", attempts: 8 },
  insane: { label: "Insane Demon", attempts: 5 },
  extreme: { label: "Extreme Demon", attempts: 1 }
};

function createInitialTideState() {
  return {
    difficulty: "",
    stage: 0,
    activeRank: null,
    attemptsUsed: 0,
    bestPercent: 0,
    attemptLog: [],
    history: [],
    status: "setup"
  };
}

let tideState = JSON.parse(localStorage.getItem(TIDE_STORAGE_KEY) || "null") || createInitialTideState();
let tideDialogAction = null;

const tideElements = {
  goal: document.getElementById("tide-goal"),
  status: document.getElementById("tide-status"),
  stages: document.getElementById("tide-stages"),
  difficulty: document.getElementById("tide-difficulty"),
  difficultyInfo: document.getElementById("tide-difficulty-info"),
  levelCard: document.getElementById("tide-level-card"),
  levelImage: document.getElementById("tide-level-image"),
  levelRank: document.getElementById("tide-level-rank"),
  levelName: document.getElementById("tide-level-name"),
  levelAuthor: document.getElementById("tide-level-author"),
  levelDifficulty: document.getElementById("tide-level-difficulty"),
  levelId: document.getElementById("tide-level-id"),
  progressForm: document.getElementById("tide-progress-form"),
  attemptStatus: document.getElementById("tide-attempt-status"),
  percent: document.getElementById("tide-percent"),
  drawButton: document.getElementById("tide-draw"),
  historyBody: document.getElementById("tide-history-body"),
  rulesScreen: document.getElementById("tide-rules-screen"),
  rulesContinue: document.getElementById("tide-rules-continue"),
  openRulesButton: document.getElementById("tide-open-rules"),
  dialog: document.getElementById("tide-dialog"),
  dialogTitle: document.getElementById("tide-dialog-title"),
  dialogMessage: document.getElementById("tide-dialog-message"),
  dialogCancel: document.getElementById("tide-dialog-cancel"),
  dialogConfirm: document.getElementById("tide-dialog-confirm")
};

function saveTideState() {
  localStorage.setItem(TIDE_STORAGE_KEY, JSON.stringify(tideState));
}

function getActiveLevel() {
  return allDemons.find(demon => demon.rank === tideState.activeRank) || null;
}

function getAttemptLimit() {
  return TIDE_DIFFICULTIES[tideState.difficulty]?.attempts || 0;
}

function formatAttempts(count) {
  return `${count} ${count === 1 ? "intento" : "intentos"}`;
}

function setupDifficultyOptions() {
  Array.from(tideElements.difficulty.options).forEach(option => {
    if (!option.value) return;
    const config = TIDE_DIFFICULTIES[option.value];
    option.textContent = `${config.label} · ${formatAttempts(config.attempts)}`;
    option.disabled = false;
  });
}

function renderTideStages() {
  tideElements.stages.innerHTML = "";

  TIDE_TARGETS.forEach((target, index) => {
    const item = document.createElement("li");
    const stateClass = index < tideState.stage
      ? "complete"
      : index === tideState.stage && tideState.status !== "failed" && tideState.status !== "complete"
        ? "current"
        : "";
    item.className = `tide-stage ${stateClass}`.trim();
    item.innerHTML = `<span class="tide-stage-number">${index + 1}</span><span>${target}%</span>`;
    tideElements.stages.appendChild(item);
  });
}

function renderTideHistory() {
  tideElements.historyBody.innerHTML = "";

  if (tideState.history.length === 0) {
    tideElements.historyBody.innerHTML = '<tr><td class="tide-empty" colspan="10">Tu bitácora está vacía. Elige una dificultad para iniciar.</td></tr>';
    return;
  }

  tideState.history.forEach(entry => {
    const row = document.createElement("tr");
    const resultClass = entry.passed ? "tide-pass" : "tide-fail";
    const resultText = entry.passed ? "SUPERADA" : "INTENTOS AGOTADOS";
    const levelDifficulty = entry.levelDifficulty ||
      allDemons.find(demon => demon.rank === entry.rank)?.difficulty ||
      "Sin verificar";
    row.innerHTML = `
      <td><strong>${entry.stage}</strong></td>
      <td>${levelDifficulty}</td>
      <td>${entry.challengeDifficulty || entry.difficulty}</td>
      <td><span class="tide-rank">#${entry.rank}</span> ${entry.name}</td>
      <td>${entry.gdId ? `#${entry.gdId}` : "Por verificar"}</td>
      <td>${entry.target}%</td>
      <td>${entry.bestPercent}%</td>
      <td>${entry.attempts}</td>
      <td>${entry.attemptLog.map(item => `#${item.attempt} ${item.percent}%`).join(" · ")}</td>
      <td class="${resultClass}">${resultText}</td>
    `;
    tideElements.historyBody.appendChild(row);
  });
}

function renderTideState() {
  const activeLevel = getActiveLevel();
  const isFinished = tideState.status === "complete";
  const isFailed = tideState.status === "failed";
  const isPlaying = tideState.status === "playing" && activeLevel;
  const target = TIDE_TARGETS[tideState.stage];
  const difficultyConfig = TIDE_DIFFICULTIES[tideState.difficulty];

  tideElements.difficulty.value = tideState.difficulty;
  tideElements.difficulty.disabled = tideState.status !== "setup";
  tideElements.goal.textContent = isFinished ? "¡100%!" : `${target || 100}%`;
  tideElements.goal.classList.toggle("tide-goal-complete", isFinished);

  if (isFinished) {
    tideElements.status.textContent = "¡Reto completado! Dominaste las cinco corrientes.";
  } else if (isFailed) {
    tideElements.status.textContent = `Se agotó ${formatAttempts(difficultyConfig.attempts)} de ${difficultyConfig.label}. Reinicia para volver a intentarlo.`;
  } else if (isPlaying) {
    tideElements.status.textContent = `Inmersión ${tideState.stage + 1} de 5 · alcanza al menos ${target}%.`;
  } else if (tideState.status === "setup" && !tideState.difficulty) {
    tideElements.status.textContent = "Selecciona la dificultad del reto; esta define tus intentos.";
  } else {
    tideElements.status.textContent = `Inmersión ${tideState.stage + 1} de 5 · alcanza al menos ${target}%.`;
  }

  if (difficultyConfig) {
    tideElements.difficultyInfo.textContent = `${difficultyConfig.label}: ${formatAttempts(difficultyConfig.attempts)} por nivel · sorteo entre todos los niveles.`;
  } else {
    tideElements.difficultyInfo.textContent = "La dificultad define los intentos; cualquier nivel de la lista puede salir.";
  }

  tideElements.levelCard.hidden = !isPlaying;
  tideElements.progressForm.hidden = !isPlaying;
  tideElements.drawButton.hidden = isPlaying || isFailed || isFinished;
  tideElements.drawButton.disabled = tideState.status === "setup" && !tideState.difficulty;
  tideElements.drawButton.textContent = tideState.status === "setup" ? "INICIAR RETO" : "BUCEAR AL SIGUIENTE NIVEL";
  tideElements.rulesContinue.textContent = tideState.status === "setup" && !tideState.difficulty
    ? "ENTENDIDO, ELEGIR DIFICULTAD"
    : tideState.status === "setup"
      ? "ENTENDIDO, EMPEZAR"
      : "VOLVER AL RETO";

  if (activeLevel) {
    tideElements.levelImage.src = activeLevel.image;
    tideElements.levelImage.alt = `Imagen de ${activeLevel.name}`;
    tideElements.levelRank.textContent = `NIVEL #${activeLevel.rank}`;
    tideElements.levelName.textContent = activeLevel.name;
    tideElements.levelAuthor.textContent = `Por ${activeLevel.author}`;
    tideElements.levelDifficulty.textContent = activeLevel.difficulty;
    tideElements.levelId.textContent = activeLevel.gdId ? `GD ID #${activeLevel.gdId}` : "ID sin verificar";
    tideElements.attemptStatus.textContent = `INTENTO ${tideState.attemptsUsed + 1} / ${getAttemptLimit()} · MEJOR ${tideState.bestPercent}% · META ${target}%`;
  }

  renderTideStages();
  renderTideHistory();
}

function drawTideLevel() {
  if (tideState.status === "setup") {
    tideState.difficulty = tideElements.difficulty.value;
    if (!tideState.difficulty) {
      showTideDialog("Elige la dificultad del reto", "Esta elección define cuántos intentos tendrás; no limita los niveles que pueden salir.", null);
      return;
    }
  }

  const usedRanks = new Set(tideState.history.map(entry => entry.rank));
  const unusedLevels = allDemons.filter(demon => !usedRanks.has(demon.rank));
  const availableDemons = unusedLevels.length ? unusedLevels : allDemons;

  if (availableDemons.length === 0) {
    showTideDialog("No hay niveles disponibles", "Agrega niveles a tu lista antes de iniciar el reto.", null);
    return;
  }

  const chosen = availableDemons[Math.floor(Math.random() * availableDemons.length)];
  tideState.activeRank = chosen.rank;
  tideState.attemptsUsed = 0;
  tideState.bestPercent = 0;
  tideState.attemptLog = [];
  tideState.status = "playing";
  saveTideState();
  renderTideState();
}

function submitTideProgress(event) {
  event.preventDefault();
  const rawValue = tideElements.percent.value.trim();
  const value = Number(rawValue);

  if (rawValue === "" || !Number.isFinite(value) || value < 0 || value > 100) {
    showTideDialog("Porcentaje inválido", "Ingresa un progreso entre 0% y 100% para registrar el intento.", null);
    return;
  }

  const level = getActiveLevel();
  if (!level) {
    showTideDialog("Nivel no disponible", "No se pudo encontrar el nivel activo. Reinicia el reto para continuar.", null);
    return;
  }

  const percent = Math.floor(value);
  const target = TIDE_TARGETS[tideState.stage];
  tideState.attemptsUsed += 1;
  tideState.bestPercent = Math.max(tideState.bestPercent, percent);
  tideState.attemptLog.push({ attempt: tideState.attemptsUsed, percent });

  const passed = tideState.bestPercent >= target;
  const exhausted = !passed && tideState.attemptsUsed >= getAttemptLimit();

  if (passed || exhausted) {
    tideState.history.unshift({
      stage: tideState.stage + 1,
      rank: level.rank,
      gdId: level.gdId,
      name: level.name,
      levelDifficulty: level.difficulty,
      challengeDifficulty: TIDE_DIFFICULTIES[tideState.difficulty].label,
      target,
      bestPercent: tideState.bestPercent,
      attempts: tideState.attemptsUsed,
      attemptLog: [...tideState.attemptLog],
      passed
    });
    tideState.activeRank = null;

    if (passed) {
      tideState.stage += 1;
      tideState.status = tideState.stage === TIDE_TARGETS.length ? "complete" : "ready";
      tideState.attemptsUsed = 0;
      tideState.bestPercent = 0;
      tideState.attemptLog = [];
    } else {
      tideState.status = "failed";
    }
  }

  tideElements.percent.value = "";
  saveTideState();
  renderTideState();
}

function showTideDialog(title, message, action, confirmText = "Aceptar", showCancel = false) {
  tideElements.dialogTitle.textContent = title;
  tideElements.dialogMessage.textContent = message;
  tideDialogAction = action;
  tideElements.dialogConfirm.textContent = action ? confirmText : "Entendido";
  tideElements.dialogConfirm.hidden = false;
  tideElements.dialogCancel.hidden = !showCancel;
  tideElements.dialog.setAttribute("aria-hidden", "false");
  tideElements.dialog.classList.add("active");
  (showCancel ? tideElements.dialogCancel : tideElements.dialogConfirm).focus();
}

function closeTideDialog() {
  tideElements.dialog.classList.remove("active");
  tideElements.dialog.setAttribute("aria-hidden", "true");
  tideDialogAction = null;
}

function openTideRules() {
  tideElements.rulesScreen.classList.add("active");
  tideElements.rulesScreen.setAttribute("aria-hidden", "false");
  document.body.classList.add("tide-rules-open");
  tideElements.rulesContinue.focus();
}

function closeTideRules() {
  tideElements.rulesScreen.classList.remove("active");
  tideElements.rulesScreen.setAttribute("aria-hidden", "true");
  document.body.classList.remove("tide-rules-open");
  tideElements.openRulesButton.focus();
}

function continueFromTideRules() {
  const shouldStart = tideState.status === "setup" && tideElements.difficulty.value;
  closeTideRules();
  if (shouldStart) drawTideLevel();
}

function handleTideRulesKeydown(event) {
  if (!tideElements.rulesScreen.classList.contains("active")) return;
  if (event.key === "Escape") {
    closeTideRules();
  } else if (event.key === "Tab") {
    event.preventDefault();
    tideElements.rulesContinue.focus();
  }
}

function confirmTideDialog() {
  const action = tideDialogAction;
  closeTideDialog();
  if (action) action();
}

function resetTideChallenge() {
  showTideDialog(
    "¿Reiniciar Marea Ascendente?",
    "Se borrará la bitácora de este reto y volverás a elegir la dificultad que define tus intentos.",
    () => {
      tideState = createInitialTideState();
      saveTideState();
      renderTideState();
    },
    "Reiniciar",
    true
  );
}

setupDifficultyOptions();
tideElements.difficulty.addEventListener("change", () => {
  if (tideState.status !== "setup") return;
  tideState.difficulty = tideElements.difficulty.value;
  saveTideState();
  renderTideState();
});
document.getElementById("tide-draw").addEventListener("click", drawTideLevel);
document.getElementById("tide-progress-form").addEventListener("submit", submitTideProgress);
document.getElementById("tide-reset").addEventListener("click", resetTideChallenge);
document.getElementById("tide-dialog-cancel").addEventListener("click", closeTideDialog);
document.getElementById("tide-dialog-confirm").addEventListener("click", confirmTideDialog);
tideElements.openRulesButton.addEventListener("click", openTideRules);
tideElements.rulesContinue.addEventListener("click", continueFromTideRules);
document.addEventListener("keydown", handleTideRulesKeydown);

renderTideState();
document.body.classList.add("tide-rules-open");
tideElements.rulesContinue.focus();
