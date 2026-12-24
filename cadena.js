const CHAIN_RELEASE_AT = Date.parse("2027-01-01T00:01:00-06:00");
const CHAIN_STORAGE_KEY = "demon-chain-progress-v1";
const CHAIN_START = "BuTiTi II";

function chainLetters(name) {
  return String(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

function firstChainLetter(name) {
  return chainLetters(name).charAt(0);
}

function lastChainLetter(name) {
  const letters = chainLetters(name);
  return letters.charAt(letters.length - 1);
}

function penultimateChainLetter(name) {
  const letters = chainLetters(name);
  return letters.charAt(letters.length - 2);
}

function requiredChainLetter(state) {
  return state.letterOverride || lastChainLetter(state.currentDemon);
}

function createChainState() {
  return {
    currentDemon: CHAIN_START,
    hardestDemon: CHAIN_START,
    links: [],
    score: 0,
    jokerUsed: false,
    letterOverride: "",
    finished: false
  };
}

function addChainLink(state, name, { verified, newHardest }) {
  const demon = String(name).trim();
  if (state.finished) return { error: "Esta cadena ya terminó. Reinicia para comenzar otra." };
  if (!demon || !firstChainLetter(demon)) return { error: "Escribe un nombre de demon válido." };

  const duplicate = [CHAIN_START, ...state.links.map(link => link.name)]
    .some(existing => chainLetters(existing) === chainLetters(demon));
  if (duplicate) return { error: "Ese demon ya apareció en la cadena: no se puede repetir ni farmear." };
  const requiredLetter = requiredChainLetter(state);
  if (firstChainLetter(demon) !== requiredLetter) {
    return { error: `El siguiente demon debe empezar con ${requiredLetter}.` };
  }
  if (!verified) return { error: "Confirma que verificaste el demon y su tier en GDDL/AREDL." };

  const points = newHardest ? 3 : 1;
  const link = { name: demon, points, newHardest: Boolean(newHardest) };
  return {
    state: {
      ...state,
      currentDemon: demon,
      hardestDemon: newHardest ? demon : state.hardestDemon,
      links: [...state.links, link],
      score: state.score + points,
      letterOverride: ""
    }
  };
}

function spendChainJoker(state, confirmedStuck) {
  if (state.finished) return { error: "Esta cadena ya terminó. Reinicia para comenzar otra." };
  if (state.jokerUsed) return { error: "El comodín de esta cadena ya se gastó." };
  if (!confirmedStuck) return { error: "Confirma que no encontraste un demon apto con la letra actual." };

  const fallbackLetter = penultimateChainLetter(state.currentDemon);
  if (!fallbackLetter) return { error: "Este nombre no tiene una penúltima letra para usar." };
  if (fallbackLetter === requiredChainLetter(state)) {
    return { error: `La penúltima letra también es ${fallbackLetter}; el comodín no cambiaría la cadena.` };
  }

  return {
    state: {
      ...state,
      jokerUsed: true,
      letterOverride: fallbackLetter
    }
  };
}

function formatChainCountdown(milliseconds) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return `${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(remainingSeconds).padStart(2, "0")}s`;
}

function initChainPage() {
  const countdowns = document.querySelectorAll("[data-chain-countdown]");
  const releaseStatus = document.getElementById("chain-release-status");
  const controls = document.getElementById("chain-controls");
  const entryForm = document.getElementById("chain-entry-form");
  const releaseLinks = document.querySelectorAll("[data-chain-release-link]");
  const spoilerStatus = document.getElementById("chain-spoiler-status");
  if (!countdowns.length) return;

  if (!controls || !entryForm) {
    const updateCountdown = () => {
      const remaining = CHAIN_RELEASE_AT - Date.now();
      const open = remaining <= 0;
      countdowns.forEach(element => {
        element.textContent = open ? "RETO DISPONIBLE" : formatChainCountdown(remaining);
      });
      releaseLinks.forEach(link => { link.hidden = !open; });
      if (spoilerStatus) {
        spoilerStatus.textContent = open ? "RETO DESBLOQUEADO" : "SE REVELA EN / 1 ENERO · 00:01 UTC−6";
      }
    };
    updateCountdown();
    window.setInterval(updateCountdown, 1000);
    return;
  }

  const count = document.getElementById("chain-count");
  const score = document.getElementById("chain-score");
  const current = document.getElementById("chain-current");
  const required = document.getElementById("chain-required-letter");
  const sequence = document.getElementById("chain-sequence");
  const message = document.getElementById("chain-message");
  const jokerButton = document.getElementById("chain-use-joker");
  const jokerConfirm = document.getElementById("chain-stuck-confirm");
  const liveContent = document.getElementById("chain-live-content");
  const prelaunch = document.getElementById("chain-prelaunch");
  let state = createChainState();

  try {
    const savedState = localStorage.getItem(CHAIN_STORAGE_KEY);
    if (savedState) {
      const parsed = JSON.parse(savedState);
      if (parsed && typeof parsed.currentDemon === "string" && Array.isArray(parsed.links) &&
          Number.isInteger(parsed.score) && typeof parsed.jokerUsed === "boolean") {
        state = { ...createChainState(), ...parsed };
      } else {
        throw new Error("El progreso guardado no tiene el formato esperado.");
      }
    }
  } catch (error) {
    message.textContent = `No se pudo cargar el progreso guardado: ${error.message}`;
    message.dataset.state = "error";
  }

  function saveState() {
    try {
      localStorage.setItem(CHAIN_STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      message.textContent = `No se pudo guardar el progreso en este navegador: ${error.message}`;
      message.dataset.state = "error";
      return false;
    }
  }

  function renderSequence() {
    sequence.replaceChildren();
    const anchor = document.createElement("li");
    anchor.className = "chain-sequence-start";
    anchor.textContent = `${CHAIN_START} · PUNTO DE PARTIDA`;
    sequence.appendChild(anchor);

    state.links.forEach((link, index) => {
      const item = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = `${String(index + 1).padStart(2, "0")} · ${link.name}`;
      const points = document.createElement("span");
      points.textContent = `+${link.points} ${link.points === 1 ? "punto" : "puntos"}${link.newHardest ? " · NUEVO HARDEST" : ""}`;
      item.append(title, points);
      sequence.appendChild(item);
    });
  }

  function render() {
    count.textContent = String(state.links.length);
    score.textContent = String(state.score);
    current.textContent = state.currentDemon;
    required.textContent = requiredChainLetter(state);
    renderSequence();
    jokerButton.disabled = state.jokerUsed || state.finished || Date.now() < CHAIN_RELEASE_AT;
    jokerButton.textContent = state.jokerUsed ? "COMODÍN GASTADO" : "USAR COMODÍN · PENÚLTIMA LETRA";
  }

  function updateCountdown() {
    const remaining = CHAIN_RELEASE_AT - Date.now();
    const open = remaining <= 0;
    countdowns.forEach(element => {
      element.textContent = open ? "RETO ABIERTO" : formatChainCountdown(remaining);
    });
    if (liveContent) liveContent.hidden = !open;
    if (prelaunch) prelaunch.hidden = open;
    controls.disabled = !open || state.finished;
    if (open && releaseStatus) {
      releaseStatus.textContent = "La cadena está abierta. ¡Que empiece el primer eslabón!";
      if (!state.finished && message.dataset.state !== "error") {
        message.textContent = "Completa un demon, verifica su tier y registra el eslabón.";
      }
    } else if (releaseStatus) {
      releaseStatus.textContent = "La cadena todavía no se ha abierto.";
    }
  }

  entryForm.addEventListener("submit", event => {
    event.preventDefault();
    const formData = new FormData(entryForm);
    const result = addChainLink(state, formData.get("demonName"), {
      verified: formData.get("verified") === "on",
      newHardest: formData.get("newHardest") === "on"
    });
    if (result.error) {
      message.textContent = result.error;
      message.dataset.state = "error";
      return;
    }

    state = result.state;
    const saved = saveState();
    entryForm.reset();
    jokerConfirm.checked = false;
    if (saved) {
      message.textContent = `Eslabón añadido: ${state.currentDemon}. La siguiente letra es ${requiredChainLetter(state)}.`;
      message.dataset.state = "success";
    }
    render();
  });

  jokerButton.addEventListener("click", () => {
    const result = spendChainJoker(state, jokerConfirm.checked);
    if (result.error) {
      message.textContent = result.error;
      message.dataset.state = "error";
      return;
    }

    state = result.state;
    jokerConfirm.checked = false;
    const saved = saveState();
    if (saved) {
      message.textContent = `Comodín usado. Ahora necesitas un demon que empiece con ${requiredChainLetter(state)}.`;
      message.dataset.state = "success";
    }
    render();
  });

  document.getElementById("chain-end").addEventListener("click", () => {
    if (!window.confirm("¿Terminar esta cadena? El progreso quedará guardado.")) return;
    state = { ...state, finished: true };
    if (saveState()) {
      message.textContent = `Cadena terminada: ${state.links.length} eslabones y ${state.score} puntos.`;
      message.dataset.state = "success";
    }
    render();
    updateCountdown();
  });

  document.getElementById("chain-reset").addEventListener("click", () => {
    if (!window.confirm("¿Reiniciar la cadena y borrar su progreso guardado?")) return;
    state = createChainState();
    if (saveState()) {
      message.textContent = Date.now() >= CHAIN_RELEASE_AT
        ? "Cadena reiniciada. Empiezas otra vez desde BuTiTi II."
        : "La partida se desbloqueará en la cuenta regresiva.";
      message.dataset.state = "";
    }
    render();
    updateCountdown();
  });

  let sealClicks = 0;
  document.getElementById("chain-secret-trigger").addEventListener("click", () => {
    sealClicks += 1;
    if (sealClicks >= 7) document.getElementById("chain-secret").hidden = false;
  });

  render();
  updateCountdown();
  window.setInterval(updateCountdown, 1000);
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initChainPage);
}

if (typeof module !== "undefined") {
  module.exports = {
    addChainLink,
    createChainState,
    firstChainLetter,
    formatChainCountdown,
    lastChainLetter,
    penultimateChainLetter,
    requiredChainLetter,
    spendChainJoker
  };
}
