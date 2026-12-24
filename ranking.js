const RANKING_API = window.location.protocol === "file:"
  ? "http://127.0.0.1:3000/api"
  : window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
    ? window.location.port === "3000"
      ? "/api"
      : `${window.location.protocol}//${window.location.hostname}:3000/api`
    : "/api";
const RANKING_LIMIT = 150;
let activeChallengeId = "";

const rankingElements = {
  status: document.getElementById("ranking-status"),
  list: document.getElementById("ranking-list"),
  playerCount: document.getElementById("ranking-player-count"),
  levelCount: document.getElementById("ranking-level-count"),
  authStartForm: document.getElementById("auth-start-form"),
  authMode: document.getElementById("auth-mode"),
  authRegisterFields: document.getElementById("auth-register-fields"),
  authGdUsername: document.getElementById("auth-gd-username"),
  authMethod: document.getElementById("auth-method"),
  authContact: document.getElementById("auth-contact"),
  authContactLabel: document.getElementById("auth-contact-label"),
  authPassword: document.getElementById("auth-password"),
  authVerifyForm: document.getElementById("auth-verify-form"),
  authSession: document.getElementById("auth-session"),
  authSessionProfile: document.getElementById("auth-session-profile"),
  authStatus: document.getElementById("auth-status"),
  proofForm: document.getElementById("proof-form"),
  proofLevel: document.getElementById("proof-level"),
  proofStatus: document.getElementById("proof-status"),
  proofSubmit: document.getElementById("proof-submit"),
  adminPanel: document.getElementById("admin-panel"),
  adminLogin: document.getElementById("admin-login"),
  adminEmail: document.getElementById("admin-email"),
  adminPassword: document.getElementById("admin-password"),
  adminStatus: document.getElementById("admin-status"),
  adminList: document.getElementById("admin-pending-list"),
  adminLogout: document.getElementById("admin-logout")
};

function showRankingMessage(element, message, state = "") {
  element.textContent = message;
  element.dataset.state = state;
}

async function requestApi(path, options = {}) {
  let response;
  try {
    response = await fetch(`${RANKING_API}${path}`, {
      ...options,
      credentials: "include"
    });
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    throw new Error(`No se pudo conectar con la API en ${RANKING_API}. Abre el sitio desde http://127.0.0.1:3000/ranking.html o inicia el servidor con npm start.`);
  }
  const result = await readApiResponse(response);
  if (!response.ok) throw new Error(result.error || `El servidor respondió ${response.status}.`);
  return result;
}

async function readApiResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    if (response.status === 413) throw new Error("El servidor rechazó el video por superar el límite de tamaño.");
    throw new Error("No se encontró la API. Inicia o despliega el sitio con el servidor Node; Live Server y GitHub Pages no guardan videos.");
  }
  return response.json();
}

function getUploadErrorMessage(error) {
  if (error instanceof TypeError) {
    return "No se pudo conectar con el servidor. Usa npm start o despliega el backend Node antes de subir videos.";
  }
  return error.message;
}

function updateAuthFields() {
  const isRegistration = rankingElements.authMode.value === "register";
  const isEmail = rankingElements.authMethod.value === "email";
  rankingElements.authRegisterFields.hidden = !isRegistration;
  rankingElements.authGdUsername.required = true;
  rankingElements.authMethod.required = isRegistration;
  rankingElements.authContact.required = isRegistration;
  rankingElements.authContact.type = isEmail ? "email" : "tel";
  rankingElements.authContact.autocomplete = isEmail ? "email" : "tel";
  rankingElements.authContact.inputMode = isEmail ? "email" : "tel";
  rankingElements.authContact.placeholder = isEmail ? "nombre@ejemplo.com" : "+34123456789";
  rankingElements.authContactLabel.textContent = isEmail ? "Correo electrónico" : "Teléfono con código internacional";
  rankingElements.authPassword.autocomplete = isRegistration ? "new-password" : "current-password";
  document.getElementById("auth-request-submit").textContent = isRegistration ? "ENVIAR CÓDIGO" : "INICIAR SESIÓN";
}

function showAuthenticatedProfile(profile) {
  rankingElements.authStartForm.hidden = true;
  rankingElements.authVerifyForm.hidden = true;
  rankingElements.authSession.hidden = false;
  rankingElements.proofForm.hidden = false;
  rankingElements.authSessionProfile.textContent = `Sesión iniciada como ${profile.gdUsername}`;
  showRankingMessage(rankingElements.authStatus, "Sesión iniciada. Ya puedes enviar pruebas.", "success");
}

function showLoggedOut() {
  activeChallengeId = "";
  rankingElements.authStartForm.hidden = false;
  rankingElements.authVerifyForm.hidden = true;
  rankingElements.authSession.hidden = true;
  rankingElements.proofForm.hidden = true;
  rankingElements.authStartForm.reset();
  rankingElements.authVerifyForm.reset();
  updateAuthFields();
  showRankingMessage(rankingElements.authStatus, "Inicia sesión para enviar una prueba.");
}

async function loadAuthState() {
  try {
    const result = await requestApi("/auth/me");
    if (result.authenticated) showAuthenticatedProfile(result.profile);
    else showLoggedOut();
  } catch (error) {
    showRankingMessage(rankingElements.authStatus, `No se pudo revisar la sesión: ${error.message}`, "error");
  }
}

async function submitPasswordAuth(event) {
  event.preventDefault();
  if (!rankingElements.authStartForm.reportValidity()) return;

  const formData = new FormData(rankingElements.authStartForm);
  const mode = formData.get("mode");
  const payload = {
    gdUsername: formData.get("gdUsername"),
    password: formData.get("password")
  };
  if (mode === "register") {
    payload.mode = mode;
    payload.method = formData.get("method");
    payload.contact = formData.get("contact");
  }

  const button = document.getElementById("auth-request-submit");
  button.disabled = true;
  showRankingMessage(rankingElements.authStatus, mode === "register" ? "Enviando código de verificación…" : "Iniciando sesión…");
  try {
    const result = await requestApi(mode === "register" ? "/auth/challenge" : "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (mode === "register") {
      activeChallengeId = result.challengeId;
      rankingElements.authStartForm.hidden = true;
      rankingElements.authVerifyForm.hidden = false;
      rankingElements.authStartForm.reset();
      const message = result.developmentCode
        ? `${result.message} Código local: ${result.developmentCode}.`
        : result.message;
      showRankingMessage(rankingElements.authStatus, message, "success");
    } else {
      showAuthenticatedProfile(result.profile);
      rankingElements.authStartForm.reset();
    }
  } catch (error) {
    showRankingMessage(rankingElements.authStatus, `${mode === "register" ? "No se pudo enviar el código" : "No se pudo iniciar sesión"}: ${error.message}`, "error");
  } finally {
    button.disabled = false;
  }
}

async function verifyRegistrationCode(event) {
  event.preventDefault();
  if (!activeChallengeId || !rankingElements.authVerifyForm.reportValidity()) return;
  const code = new FormData(rankingElements.authVerifyForm).get("code");
  const button = document.getElementById("auth-verify-submit");
  button.disabled = true;
  showRankingMessage(rankingElements.authStatus, "Verificando el código…");
  try {
    const result = await requestApi("/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId: activeChallengeId, code })
    });
    activeChallengeId = "";
    showAuthenticatedProfile(result.profile);
  } catch (error) {
    showRankingMessage(rankingElements.authStatus, `No se pudo verificar el código: ${error.message}`, "error");
  } finally {
    button.disabled = false;
  }
}

async function logoutPlayer() {
  try {
    const response = await fetch(`${RANKING_API}/auth/logout`, {
      method: "POST",
      credentials: "include"
    });
    if (!response.ok) throw new Error(`El servidor respondió ${response.status}.`);
    showLoggedOut();
  } catch (error) {
    showRankingMessage(rankingElements.authStatus, `No se pudo cerrar sesión: ${error.message}`, "error");
  }
}

function setupProofLevelOptions() {
  allDemons.forEach(demon => {
    const option = document.createElement("option");
    option.value = String(demon.rank);
    option.textContent = `#${demon.rank} · ${demon.name}`;
    rankingElements.proofLevel.appendChild(option);
  });
}

function playerKey(record) {
  if (record.accountId) return `account:${record.accountId}`;
  return `name:${record.playerName.trim().toLocaleLowerCase()}`;
}

function buildLeaderboard(records) {
  const players = new Map();

  records.forEach(record => {
    const key = playerKey(record);
    let player = players.get(key);
    if (!player) {
      player = {
        key,
        name: record.gdUsername || record.playerName,
        points: 0,
        levels: new Map()
      };
      players.set(key, player);
    }

    const levelKey = String(record.levelId || record.levelRank);
    const existing = player.levels.get(levelKey);
    if (!existing) {
      player.levels.set(levelKey, record);
      player.points += record.points;
    }
  });

  return Array.from(players.values())
    .sort((left, right) =>
      right.points - left.points ||
      right.levels.size - left.levels.size ||
      left.name.localeCompare(right.name)
    )
    .slice(0, RANKING_LIMIT);
}

function createLeaderboardEntry(player, position) {
  const item = document.createElement("article");
  item.className = `ranking-player${position <= 3 ? ` ranking-player-top-${position}` : ""}`;

  const rank = document.createElement("span");
  rank.className = "ranking-position";
  rank.textContent = String(position).padStart(2, "0");

  const nameWrap = document.createElement("div");
  nameWrap.className = "ranking-player-name";
  const name = document.createElement("strong");
  name.textContent = player.name;
  const profile = document.createElement("small");
  profile.textContent = "Cuenta verificada";
  nameWrap.append(name, profile);

  const levels = document.createElement("span");
  levels.className = "ranking-player-levels";
  levels.textContent = `${player.levels.size} ${player.levels.size === 1 ? "nivel" : "niveles"}`;

  const points = document.createElement("strong");
  points.className = "ranking-player-points";
  points.textContent = `${player.points} PTS`;

  const proofs = document.createElement("div");
  proofs.className = "ranking-proof-links";
  Array.from(player.levels.values()).forEach(record => {
    const proof = document.createElement("a");
    proof.href = record.proofUrl;
    proof.target = "_blank";
    proof.rel = "noopener noreferrer";
    proof.title = `Ver prueba aprobada de ${record.levelName}`;
    proof.textContent = `${record.levelName} · +${record.points} PTS`;
    proofs.appendChild(proof);
  });

  item.append(rank, nameWrap, levels, points, proofs);
  return item;
}

async function loadLeaderboard() {
  showRankingMessage(rankingElements.status, "Conectando con el servidor…");
  try {
    const records = await requestApi("/rankings");
    const players = buildLeaderboard(records);
    rankingElements.list.replaceChildren();
    rankingElements.playerCount.textContent = String(players.length);
    rankingElements.levelCount.textContent = String(
      players.reduce((total, player) => total + player.levels.size, 0)
    );

    if (players.length === 0) {
      showRankingMessage(rankingElements.status, "Aún no hay victorias aprobadas. ¡Sé el primero!");
      return;
    }

    players.forEach((player, index) => {
      rankingElements.list.appendChild(createLeaderboardEntry(player, index + 1));
    });
    showRankingMessage(rankingElements.status, "Ranking actualizado · solo victorias aprobadas.", "success");
  } catch (error) {
    showRankingMessage(rankingElements.status, `No se pudo conectar al servidor: ${error.message}`, "error");
    rankingElements.playerCount.textContent = "—";
    rankingElements.levelCount.textContent = "—";
    rankingElements.list.replaceChildren();
  }
}

async function submitProof(event) {
  event.preventDefault();
  if (!rankingElements.proofForm.reportValidity()) return;

  const formData = new FormData(rankingElements.proofForm);
  formData.set("percent", "100");
  rankingElements.proofSubmit.disabled = true;
  showRankingMessage(rankingElements.proofStatus, "Subiendo video para revisión…");

  try {
    const response = await fetch(`${RANKING_API}/submissions`, {
      method: "POST",
      body: formData,
      credentials: "include"
    });
    const result = await readApiResponse(response);
    if (!response.ok) throw new Error(result.error || `El servidor respondió ${response.status}.`);
    rankingElements.proofForm.reset();
    showRankingMessage(rankingElements.proofStatus, "Prueba recibida. Aparecerá en el ranking cuando sea aprobada.", "success");
  } catch (error) {
    showRankingMessage(rankingElements.proofStatus, `No se pudo guardar el video: ${getUploadErrorMessage(error)}`, "error");
  } finally {
    rankingElements.proofSubmit.disabled = false;
  }
}

async function createPendingSubmission(record) {
  const card = document.createElement("article");
  card.className = "admin-submission";

  const details = document.createElement("div");
  details.className = "admin-submission-details";
  const title = document.createElement("h3");
  title.textContent = `${record.playerName} · ${record.levelName}`;
  const metadata = document.createElement("p");
  metadata.textContent = `Jugador ${record.gdUsername || record.playerName} · Nivel ${record.levelId ? `GD #${record.levelId}` : ""} · ${record.attempts} intentos · ${record.points} puntos`;
  const date = document.createElement("small");
  date.textContent = new Date(record.createdAt).toLocaleString();
  details.append(title, metadata, date);

  const video = document.createElement("video");
  video.className = "admin-proof-video";
  video.controls = true;
  video.preload = "metadata";
  let previewAvailable = false;
  try {
    const response = await fetch(`${RANKING_API}/admin/submissions/${encodeURIComponent(record.id)}/video`, {
      credentials: "include"
    });
    if (!response.ok) throw new Error("No se pudo cargar el video.");
    video.src = URL.createObjectURL(await response.blob());
    previewAvailable = true;
  } catch (error) {
    const videoError = document.createElement("p");
    videoError.className = "admin-video-error";
    videoError.textContent = error.message;
    video.replaceWith(videoError);
  }

  const actions = document.createElement("div");
  actions.className = "admin-review-actions";
  ["approve", "reject"].forEach(action => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = action === "approve" ? "admin-approve" : "admin-reject";
    button.textContent = action === "approve" ? "APROBAR" : "RECHAZAR";
    button.disabled = !previewAvailable;
    button.addEventListener("click", () => reviewSubmission(record.id, action, button));
    actions.appendChild(button);
  });

  card.append(details, video, actions);
  return card;
}

async function loadPendingSubmissions() {
  showRankingMessage(rankingElements.adminStatus, "Cargando pruebas pendientes…");
  try {
    const records = await requestApi("/admin/submissions");
    clearPendingCards();
    if (records.length === 0) {
      showRankingMessage(rankingElements.adminStatus, "No hay pruebas pendientes.");
      return;
    }
    const cards = await Promise.all(records.map(createPendingSubmission));
    cards.forEach(card => rankingElements.adminList.appendChild(card));
    showRankingMessage(rankingElements.adminStatus, `${records.length} prueba(s) esperan revisión.`, "success");
  } catch (error) {
    showRankingMessage(rankingElements.adminStatus, `No se pudieron cargar las pruebas: ${error.message}`, "error");
  }
}

function clearPendingCards() {
  rankingElements.adminList.querySelectorAll("video").forEach(video => {
    if (video.src.startsWith("blob:")) URL.revokeObjectURL(video.src);
  });
  rankingElements.adminList.replaceChildren();
}

async function reviewSubmission(id, action, button) {
  button.disabled = true;
  try {
    await requestApi(`/admin/submissions/${encodeURIComponent(id)}/review`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ action })
    });
    await loadPendingSubmissions();
    await loadLeaderboard();
  } catch (error) {
    button.disabled = false;
    showRankingMessage(rankingElements.adminStatus, `No se pudo revisar la prueba: ${error.message}`, "error");
  }
}

async function restoreAdminSession() {
  try {
    const result = await requestApi("/admin/me");
    if (!result.authenticated) return;
    rankingElements.adminLogin.hidden = true;
    rankingElements.adminLogout.hidden = false;
    await loadPendingSubmissions();
  } catch (error) {
    showRankingMessage(rankingElements.adminStatus, `No se pudo revisar la sesión de administración: ${error.message}`, "error");
  }
}

async function logoutAdmin() {
  try {
    await requestApi("/admin/logout", { method: "POST" });
    rankingElements.adminEmail.value = "";
    rankingElements.adminPassword.value = "";
    rankingElements.adminLogin.hidden = false;
    rankingElements.adminLogout.hidden = true;
    clearPendingCards();
    showRankingMessage(rankingElements.adminStatus, "Sesión cerrada.");
  } catch (error) {
    showRankingMessage(rankingElements.adminStatus, `No se pudo cerrar sesión: ${error.message}`, "error");
  }
}

setupProofLevelOptions();
updateAuthFields();
rankingElements.authMode.addEventListener("change", updateAuthFields);
rankingElements.authMethod.addEventListener("change", updateAuthFields);
rankingElements.authStartForm.addEventListener("submit", submitPasswordAuth);
rankingElements.authVerifyForm.addEventListener("submit", verifyRegistrationCode);
document.getElementById("auth-cancel").addEventListener("click", showLoggedOut);
document.getElementById("auth-logout").addEventListener("click", logoutPlayer);
rankingElements.proofForm.addEventListener("submit", submitProof);
document.getElementById("admin-toggle").addEventListener("click", () => {
  rankingElements.adminPanel.hidden = !rankingElements.adminPanel.hidden;
});
rankingElements.adminLogin.addEventListener("submit", async event => {
  event.preventDefault();
  if (!rankingElements.adminLogin.reportValidity()) return;
  const formData = new FormData(rankingElements.adminLogin);
  const button = rankingElements.adminLogin.querySelector("button[type='submit']");
  button.disabled = true;
  showRankingMessage(rankingElements.adminStatus, "Iniciando sesión de administración…");
  try {
    await requestApi("/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password")
      })
    });
    rankingElements.adminPassword.value = "";
    rankingElements.adminLogin.hidden = true;
    rankingElements.adminLogout.hidden = false;
    await loadPendingSubmissions();
  } catch (error) {
    showRankingMessage(rankingElements.adminStatus, `No se pudo iniciar sesión: ${error.message}`, "error");
  } finally {
    button.disabled = false;
  }
});
rankingElements.adminLogout.addEventListener("click", logoutAdmin);
loadAuthState();
loadLeaderboard();
restoreAdminSession();
