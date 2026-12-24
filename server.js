const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const multer = require("multer");
const { rateLimit } = require("express-rate-limit");
const { allDemons } = require("./script");

const ROOT = __dirname;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, "private-data"));
const VIDEO_DIR = path.join(DATA_DIR, "videos");
const DATABASE_FILE = path.join(DATA_DIR, "submissions.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const CHALLENGES_FILE = path.join(DATA_DIR, "auth-challenges.json");
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const AUTH_SECRET = process.env.AUTH_SECRET || "";
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";
const MAX_VIDEO_MB = Number(process.env.MAX_VIDEO_MB || 100);
const MAX_VIDEO_BYTES = MAX_VIDEO_MB * 1024 * 1024;
const STATIC_FILES = [
  "index.html",
  "marea.html",
  "ranking.html",
  "retos.html",
  "ruleta.html",
  "cadena.html",
  "cadena.js",
  "marea.js",
  "ranking.js",
  "script.js",
  "style.css"
];
const VIDEO_FORMATS = new Map([
  [".mp4", "video/mp4"],
  [".webm", "video/webm"],
  [".mov", "video/quicktime"]
]);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT debe ser un puerto válido entre 1 y 65535.");
}
if (!Number.isInteger(MAX_VIDEO_MB) || MAX_VIDEO_MB < 1 || MAX_VIDEO_MB > 500) {
  throw new Error("MAX_VIDEO_MB debe estar entre 1 y 500.");
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ADMIN_EMAIL)) {
  throw new Error("Configura ADMIN_EMAIL con un correo válido.");
}
if (ADMIN_PASSWORD.length < 12 || ADMIN_PASSWORD.length > 128) {
  throw new Error("Configura ADMIN_PASSWORD con entre 12 y 128 caracteres.");
}
if (AUTH_SECRET.length < 32) {
  throw new Error("Configura AUTH_SECRET con al menos 32 caracteres aleatorios.");
}

fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
fs.mkdirSync(VIDEO_DIR, { recursive: true, mode: 0o700 });
if (process.platform !== "win32") fs.chmodSync(DATA_DIR, 0o700);
if (process.platform !== "win32") fs.chmodSync(VIDEO_DIR, 0o700);

function readSubmissions() {
  if (!fs.existsSync(DATABASE_FILE)) return [];
  const parsed = JSON.parse(fs.readFileSync(DATABASE_FILE, "utf8"));
  if (!Array.isArray(parsed)) throw new Error("El archivo de envíos debe contener una lista.");
  return parsed;
}

function writeSubmissions(records) {
  const temporaryFile = `${DATABASE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(records, null, 2), { mode: 0o600 });
  fs.renameSync(temporaryFile, DATABASE_FILE);
}

function readJsonArray(file, description) {
  if (!fs.existsSync(file)) return [];
  const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(parsed)) throw new Error(`${description} debe contener una lista.`);
  return parsed;
}

function writeJsonArray(file, records) {
  const temporaryFile = `${file}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(records, null, 2), { mode: 0o600 });
  fs.renameSync(temporaryFile, file);
}

function readChallenges() {
  return readJsonArray(CHALLENGES_FILE, "El archivo de códigos de acceso");
}

function writeChallenges(challenges) {
  writeJsonArray(CHALLENGES_FILE, challenges);
}

function encryptPrivateValue(value) {
  const iv = crypto.randomBytes(12);
  const key = crypto.createHash("sha256").update(AUTH_SECRET).digest();
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString("base64url")).join(".");
}

function decryptPrivateValue(value) {
  const [encodedIv, encodedTag, encodedData] = value.split(".");
  const key = crypto.createHash("sha256").update(AUTH_SECRET).digest();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(encodedIv, "base64url"));
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedData, "base64url")),
    decipher.final()
  ]).toString("utf8");
}

function readUsers() {
  return readJsonArray(USERS_FILE, "El archivo de cuentas");
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("base64url");
  const hash = crypto.scryptSync(password, salt, 64).toString("base64url");
  return `${salt}.${hash}`;
}

function verifyPassword(password, encodedHash) {
  const [salt, storedHash] = String(encodedHash).split(".");
  if (!salt || !storedHash) return false;
  const suppliedHash = crypto.scryptSync(password, salt, 64);
  const expectedHash = Buffer.from(storedHash, "base64url");
  return suppliedHash.length === expectedHash.length &&
    crypto.timingSafeEqual(suppliedHash, expectedHash);
}

function signSessionPayload(payload) {
  return crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
}

function signedCookiePayload(request, cookieName) {
  const cookie = (request.get("cookie") || "")
    .split(";")
    .map(value => value.trim())
    .find(value => value.startsWith(`${cookieName}=`));
  if (!cookie) return null;

  let token;
  try {
    token = decodeURIComponent(cookie.slice(cookieName.length + 1));
  } catch {
    return null;
  }
  const separator = token.lastIndexOf(".");
  if (separator < 1) return null;
  const payload = token.slice(0, separator);
  const suppliedSignature = Buffer.from(token.slice(separator + 1), "base64url");
  const expectedSignature = Buffer.from(signSessionPayload(payload), "base64url");
  if (suppliedSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(suppliedSignature, expectedSignature)) return null;

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function createSessionCookie(userId) {
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ userId, expiresAt })).toString("base64url");
  const signature = signSessionPayload(payload);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `demon_session=${payload}.${signature}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secure}`;
}

function createAdminSessionCookie() {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ role: "admin", expiresAt })).toString("base64url");
  const signature = signSessionPayload(payload);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `demon_admin_session=${payload}.${signature}; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800${secure}`;
}

function clearSessionCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `demon_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

function clearAdminSessionCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `demon_admin_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

function authenticatedUser(request) {
  const session = signedCookiePayload(request, "demon_session");
  if (!session) return null;
  if (typeof session.userId !== "string" || session.expiresAt <= Date.now()) return null;
  return readUsers().find(user => user.id === session.userId) || null;
}

function authenticatedAdmin(request) {
  const session = signedCookiePayload(request, "demon_admin_session");
  return session?.role === "admin" && session.expiresAt > Date.now();
}

function authOnly(request, response, next) {
  try {
    const user = authenticatedUser(request);
    if (!user) throw new HttpError(401, "Inicia sesión para enviar una prueba.");
    request.account = user;
    next();
  } catch (error) {
    next(error);
  }
}

function validateContact(method, value) {
  const contact = value.trim();
  if (method === "email") {
    const normalized = contact.toLowerCase();
    if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      throw new HttpError(400, "Escribe un correo electrónico válido.");
    }
    return normalized;
  }
  if (method === "phone") {
    const normalized = contact.replace(/[()\s-]/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
      throw new HttpError(400, "Escribe el teléfono con código internacional, por ejemplo +34123456789.");
    }
    return normalized;
  }
  throw new HttpError(400, "Elige correo o teléfono como método de acceso.");
}

function findUserByContact(users, method, contact) {
  return users.find(user =>
    user.contactMethod === method &&
    decryptPrivateValue(user.encryptedContact) === contact
  );
}

function publicProfile(user) {
  return { gdUsername: user.gdUsername };
}

async function deliverVerificationCode(method, contact, code) {
  let url;
  let headers;
  let body;

  if (method === "email") {
    const apiKey = process.env.RESEND_API_KEY || "";
    const sender = process.env.EMAIL_FROM || "";
    if (!apiKey || !sender) {
      if (process.env.ALLOW_DEV_AUTH === "true" && process.env.NODE_ENV !== "production") {
        console.log(`Código de desarrollo para ${contact}: ${code}`);
        return { developmentCode: code };
      }
      throw new HttpError(503, "Falta configurar Resend (RESEND_API_KEY y EMAIL_FROM) para enviar códigos por correo.");
    }
    url = "https://api.resend.com/emails";
    headers = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "User-Agent": "personal-demon-list/1.0"
    };
    body = JSON.stringify({
      from: sender,
      to: [contact],
      subject: "Tu código de acceso a Demon List",
      text: `Tu código de verificación es ${code}. Caduca en 10 minutos. Si no lo solicitaste, ignora este mensaje.`
    });
  } else {
    const accountSid = process.env.TWILIO_ACCOUNT_SID || "";
    const authToken = process.env.TWILIO_AUTH_TOKEN || "";
    const sender = process.env.TWILIO_FROM_NUMBER || "";
    if (!accountSid || !authToken || !sender) {
      if (process.env.ALLOW_DEV_AUTH === "true" && process.env.NODE_ENV !== "production") {
        console.log(`Código de desarrollo para ${contact}: ${code}`);
        return { developmentCode: code };
      }
      throw new HttpError(503, "Falta configurar Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN y TWILIO_FROM_NUMBER) para enviar SMS.");
    }
    url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;
    headers = {
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded"
    };
    body = new URLSearchParams({
      To: contact,
      From: sender,
      Body: `Tu código de acceso a Demon List es ${code}. Caduca en 10 minutos.`
    }).toString();
  }

  let response;
  try {
    response = await fetch(url, { method: "POST", headers, body });
  } catch {
    throw new HttpError(502, "El proveedor de verificación no está disponible. Inténtalo más tarde.");
  }
  if (!response.ok) {
    console.error(`El proveedor de verificación rechazó el envío (${method}, HTTP ${response.status}).`);
    throw new HttpError(502, "No se pudo enviar el código. Comprueba la configuración del proveedor.");
  }
  return {};
}

function challengeCodeHash(challengeId, code) {
  return crypto.createHmac("sha256", AUTH_SECRET).update(`${challengeId}.${code}`).digest();
}

function authLimiterMessage(_request, response) {
  response.status(429).json({ error: "Demasiados intentos de acceso. Espera un rato antes de volver a intentarlo." });
}

function safeStringEqual(supplied, expected) {
  const suppliedBuffer = Buffer.from(supplied);
  const expectedBuffer = Buffer.from(expected);
  return suppliedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(suppliedBuffer, expectedBuffer);
}

function proofPathFor(record) {
  if (typeof record.videoFile !== "string" || path.basename(record.videoFile) !== record.videoFile) {
    throw new Error("La referencia del video almacenado no es válida.");
  }
  return path.join(VIDEO_DIR, record.videoFile);
}

function removeUploadedFile(file) {
  if (file?.path) fs.rmSync(file.path, { force: true });
}

function matchesVideoSignature(file) {
  const descriptor = fs.openSync(file.path, "r");
  try {
    const header = Buffer.alloc(12);
    const bytesRead = fs.readSync(descriptor, header, 0, header.length, 0);
    const extension = path.extname(file.originalname).toLowerCase();
    if (extension === ".webm") {
      return bytesRead >= 4 && header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    }
    return bytesRead >= 8 && header.toString("ascii", 4, 8) === "ftyp";
  } finally {
    fs.closeSync(descriptor);
  }
}

function validateSubmission(body, file, user) {
  const levelRank = typeof body.levelRank === "string" && /^\d+$/.test(body.levelRank)
    ? Number(body.levelRank)
    : NaN;
  const attempts = typeof body.attempts === "string" && /^\d+$/.test(body.attempts)
    ? Number(body.attempts)
    : NaN;
  const level = allDemons.find(demon => demon.rank === levelRank);

  if (!Number.isInteger(levelRank) || !level) {
    throw new HttpError(400, "Selecciona un nivel válido de la lista.");
  }
  if (!Number.isSafeInteger(attempts) || attempts < 1) {
    throw new HttpError(400, "Los intentos deben ser un número entero positivo.");
  }
  if (body.percent !== "100") {
    throw new HttpError(400, "Solo se aceptan pruebas de niveles completados al 100%.");
  }
  if (body.proofRules !== "accepted") {
    throw new HttpError(400, "Confirma que la prueba cumple los requisitos de grabación y verificación.");
  }
  if (!file) throw new HttpError(400, "Adjunta un video de prueba.");

  const extension = path.extname(file.originalname).toLowerCase();
  if (VIDEO_FORMATS.get(extension) !== file.mimetype || !matchesVideoSignature(file)) {
    throw new HttpError(415, "El archivo no coincide con un video MP4, WebM o MOV válido.");
  }
  if (process.platform !== "win32") fs.chmodSync(file.path, 0o600);

  return {
    playerName: user.gdUsername,
    gdUsername: user.gdUsername,
    gdProfileId: user.gdProfileId || "",
    accountId: user.id,
    levelRank,
    attempts,
    level
  };
}

function adminOnly(request, response, next) {
  if (!authenticatedAdmin(request)) {
    return response.status(401).json({ error: "Inicia sesión con la cuenta de administrador." });
  }
  next();
}

function publicSubmission(record) {
  return {
    accountId: record.accountId || "",
    playerName: record.gdUsername || record.playerName,
    gdUsername: record.gdUsername || record.playerName,
    levelRank: record.levelRank,
    levelName: record.levelName,
    levelId: record.levelId,
    points: record.points,
    attempts: record.attempts,
    createdAt: record.createdAt,
    proofUrl: `/api/proofs/${encodeURIComponent(record.id)}`
  };
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, VIDEO_DIR),
    filename: (_request, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      callback(null, `${crypto.randomUUID()}${extension}`);
    }
  }),
  limits: { fileSize: MAX_VIDEO_BYTES, files: 1, fields: 6, parts: 7 },
  fileFilter: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (VIDEO_FORMATS.get(extension) !== file.mimetype) {
      callback(new HttpError(415, "Formato no admitido. Sube un video MP4, WebM o MOV."));
      return;
    }
    callback(null, true);
  }
});

const app = express();
if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use((request, response, next) => {
  const origin = request.get("origin") || "";
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    response.set({
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Vary": "Origin"
    });
  }
  if (request.method === "OPTIONS") {
    response.sendStatus(204);
    return;
  }
  next();
});
app.use(express.json({ limit: "16kb" }));

const submissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Has enviado demasiadas pruebas. Inténtalo más tarde." }
});
const authChallengeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: authLimiterMessage
});
const authVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: authLimiterMessage
});
const adminAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: authLimiterMessage
});
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false
});

app.get("/api/health", (_request, response) => response.json({ status: "ok" }));

app.get("/api/auth/me", (request, response, next) => {
  try {
    const user = authenticatedUser(request);
    response.set("Cache-Control", "no-store").json(
      user ? { authenticated: true, profile: publicProfile(user) } : { authenticated: false }
    );
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/login", authChallengeLimiter, (request, response, next) => {
  try {
    const gdUsername = typeof request.body?.gdUsername === "string" ? request.body.gdUsername.trim() : "";
    const password = typeof request.body?.password === "string" ? request.body.password : "";
    const user = readUsers().find(item =>
      item.gdUsername.toLocaleLowerCase() === gdUsername.toLocaleLowerCase()
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new HttpError(401, "Usuario o contraseña incorrectos.");
    }

    response.set("Set-Cookie", createSessionCookie(user.id));
    response.json({ authenticated: true, profile: publicProfile(user) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/challenge", authChallengeLimiter, async (request, response, next) => {
  try {
    const { method, mode } = request.body || {};
    if (mode !== "register") throw new HttpError(400, "Elige crear cuenta.");
    const contact = validateContact(method, typeof request.body.contact === "string" ? request.body.contact : "");
    const gdUsername = typeof request.body.gdUsername === "string" ? request.body.gdUsername.trim() : "";
    const password = typeof request.body.password === "string" ? request.body.password : "";
    if (gdUsername.length < 1 || gdUsername.length > 32 || /[\u0000-\u001f\u007f]/.test(gdUsername)) {
      throw new HttpError(400, "El usuario GD debe tener entre 1 y 32 caracteres.");
    }
    if (password.length < 8 || password.length > 128) {
      throw new HttpError(400, "La contraseña debe tener entre 8 y 128 caracteres.");
    }
    const users = readUsers();
    if (users.some(user => user.gdUsername.toLocaleLowerCase() === gdUsername.toLocaleLowerCase())) {
      throw new HttpError(409, "Ya existe una cuenta con ese usuario de Geometry Dash.");
    }
    if (findUserByContact(users, method, contact)) {
      throw new HttpError(409, "Ya existe una cuenta con ese correo o teléfono.");
    }

    const now = Date.now();
    const challenges = readChallenges().filter(challenge => challenge.expiresAt > now);
    const recentChallenge = challenges.find(challenge =>
      challenge.contactMethod === method &&
      decryptPrivateValue(challenge.encryptedContact) === contact &&
      now - challenge.createdAt < 60_000
    );
    if (recentChallenge) throw new HttpError(429, "Espera un minuto antes de solicitar otro código.");

    const id = crypto.randomUUID();
    const code = String(crypto.randomInt(100000, 1000000));
    const challenge = {
      id,
      mode,
      contactMethod: method,
      encryptedContact: encryptPrivateValue(contact),
      gdUsername,
      passwordHash: hashPassword(password),
      codeHash: challengeCodeHash(id, code).toString("base64url"),
      attemptsRemaining: 5,
      createdAt: now,
      expiresAt: now + 10 * 60 * 1000
    };
    challenges.push(challenge);
    writeChallenges(challenges);

    let delivery;
    try {
      delivery = await deliverVerificationCode(method, contact, code);
    } catch (error) {
      writeChallenges(readChallenges().filter(item => item.id !== id));
      throw error;
    }

    response.status(202).json({
      challengeId: id,
      message: "Código enviado. Caduca en 10 minutos.",
      ...(delivery.developmentCode ? { developmentCode: delivery.developmentCode } : {})
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/verify", authVerifyLimiter, (request, response, next) => {
  try {
    const challengeId = typeof request.body?.challengeId === "string" ? request.body.challengeId : "";
    const code = typeof request.body?.code === "string" ? request.body.code.trim() : "";
    if (!/^[\da-f-]{36}$/i.test(challengeId) || !/^\d{6}$/.test(code)) {
      throw new HttpError(400, "Escribe el código de seis cifras que recibiste.");
    }

    const now = Date.now();
    const challenges = readChallenges();
    const challenge = challenges.find(item => item.id === challengeId);
    if (!challenge || challenge.expiresAt <= now) {
      writeChallenges(challenges.filter(item => item.expiresAt > now && item.id !== challengeId));
      throw new HttpError(410, "El código caducó. Solicita uno nuevo.");
    }
    if (challenge.mode !== "register" || typeof challenge.passwordHash !== "string") {
      writeChallenges(challenges.filter(item => item.id !== challengeId));
      throw new HttpError(410, "Este código pertenece a un registro anterior. Solicita uno nuevo.");
    }

    const suppliedHash = challengeCodeHash(challenge.id, code);
    const storedHash = Buffer.from(challenge.codeHash, "base64url");
    if (suppliedHash.length !== storedHash.length || !crypto.timingSafeEqual(suppliedHash, storedHash)) {
      challenge.attemptsRemaining -= 1;
      if (challenge.attemptsRemaining <= 0) {
        writeChallenges(challenges.filter(item => item.id !== challengeId));
        throw new HttpError(429, "Se agotaron los intentos para este código. Solicita otro.");
      }
      writeChallenges(challenges);
      throw new HttpError(400, `Código incorrecto. Quedan ${challenge.attemptsRemaining} intentos.`);
    }

    const users = readUsers();
    if (findUserByContact(users, challenge.contactMethod, decryptPrivateValue(challenge.encryptedContact)) ||
        users.some(item => item.gdUsername.toLocaleLowerCase() === challenge.gdUsername.toLocaleLowerCase())) {
      writeChallenges(challenges.filter(item => item.id !== challengeId));
      throw new HttpError(409, "Ya existe una cuenta con ese usuario, correo o teléfono.");
    }
    const user = {
      id: crypto.randomUUID(),
      contactMethod: challenge.contactMethod,
      encryptedContact: challenge.encryptedContact,
      gdUsername: challenge.gdUsername,
      passwordHash: challenge.passwordHash,
      createdAt: new Date().toISOString()
    };
    users.push(user);
    writeJsonArray(USERS_FILE, users);

    writeChallenges(challenges.filter(item => item.id !== challengeId));
    response.set("Set-Cookie", createSessionCookie(user.id));
    response.set("Cache-Control", "no-store").json({ authenticated: true, profile: publicProfile(user) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/logout", (_request, response) => {
  response.set("Set-Cookie", clearSessionCookie()).status(204).end();
});

app.get("/api/admin/me", (request, response) => {
  response.set("Cache-Control", "no-store").json({ authenticated: authenticatedAdmin(request) });
});

app.post("/api/admin/login", adminAuthLimiter, (request, response) => {
  const email = typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : "";
  const password = typeof request.body?.password === "string" ? request.body.password : "";
  const emailMatches = safeStringEqual(email, ADMIN_EMAIL);
  const passwordMatches = safeStringEqual(password, ADMIN_PASSWORD);
  response.set("Cache-Control", "no-store");
  if (!emailMatches || !passwordMatches) {
    return response.status(401).json({ error: "Correo o contraseña de administrador incorrectos." });
  }
  response.set("Set-Cookie", createAdminSessionCookie())
    .set("Cache-Control", "no-store")
    .json({ authenticated: true });
});

app.post("/api/admin/logout", (_request, response) => {
  response.set("Set-Cookie", clearAdminSessionCookie()).status(204).end();
});

app.get("/api/rankings", (_request, response, next) => {
  try {
    const approved = readSubmissions()
      .filter(record => record.status === "approved")
      .map(publicSubmission);
    response.set("Cache-Control", "no-store").json(approved);
  } catch (error) {
    next(error);
  }
});

app.post("/api/submissions", submissionLimiter, authOnly, upload.single("proofFile"), (request, response, next) => {
  try {
    const { playerName, gdUsername, gdProfileId, accountId, levelRank, attempts, level } =
      validateSubmission(request.body, request.file, request.account);
    const records = readSubmissions();
    const duplicate = records.some(record =>
      ["pending", "approved"].includes(record.status) &&
      record.levelRank === levelRank &&
      (record.accountId === accountId ||
        (!record.accountId && gdProfileId && record.gdProfileId === gdProfileId))
    );
    if (duplicate) throw new HttpError(409, "Ya existe una prueba pendiente o aprobada de este jugador para ese nivel.");

    const record = {
      id: crypto.randomUUID(),
      accountId,
      playerName,
      gdUsername,
      gdProfileId,
      levelRank,
      levelName: level.name,
      levelId: level.gdId,
      points: level.points,
      attempts,
      percent: 100,
      status: "pending",
      videoFile: request.file.filename,
      videoType: request.file.mimetype,
      createdAt: new Date().toISOString(),
      reviewedAt: null
    };
    records.push(record);
    writeSubmissions(records);
    response.status(201).json({ id: record.id, status: record.status });
  } catch (error) {
    removeUploadedFile(request.file);
    next(error);
  }
});

app.get("/api/proofs/:id", (request, response, next) => {
  try {
    const record = readSubmissions().find(item => item.id === request.params.id && item.status === "approved");
    if (!record) throw new HttpError(404, "No se encontró una prueba aprobada.");
    response.set({ "Cache-Control": "no-store", "Content-Type": record.videoType });
    response.sendFile(path.basename(proofPathFor(record)), {
      root: VIDEO_DIR,
      headers: { "Content-Disposition": "inline" }
    }, error => {
      if (error) next(error);
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/submissions", adminLimiter, adminOnly, (request, response, next) => {
  try {
    const pending = readSubmissions()
      .filter(record => record.status === "pending")
      .map(({ videoFile, videoType, ...record }) => record);
    response.set("Cache-Control", "no-store").json(pending);
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/submissions/:id/video", adminLimiter, adminOnly, (request, response, next) => {
  try {
    const record = readSubmissions().find(item => item.id === request.params.id && item.status === "pending");
    if (!record) throw new HttpError(404, "No se encontró un video pendiente.");
    response.set({ "Cache-Control": "no-store", "Content-Type": record.videoType });
    response.sendFile(path.basename(proofPathFor(record)), {
      root: VIDEO_DIR,
      headers: { "Content-Disposition": "inline" }
    }, error => {
      if (error) next(error);
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/submissions/:id/review", adminLimiter, adminOnly, (request, response, next) => {
  try {
    const action = request.body?.action;
    if (!["approve", "reject"].includes(action)) {
      throw new HttpError(400, "La acción debe ser approve o reject.");
    }
    const records = readSubmissions();
    const record = records.find(item => item.id === request.params.id && item.status === "pending");
    if (!record) throw new HttpError(404, "No se encontró una prueba pendiente con ese ID.");
    const rejectedVideoPath = action === "reject" ? proofPathFor(record) : null;
    record.status = action === "approve" ? "approved" : "rejected";
    record.reviewedAt = new Date().toISOString();
    if (action === "reject") record.videoFile = null;
    writeSubmissions(records);
    if (rejectedVideoPath) fs.rmSync(rejectedVideoPath, { force: true });
    response.json({ id: record.id, status: record.status });
  } catch (error) {
    next(error);
  }
});

app.get("/", (_request, response) => response.sendFile(path.join(ROOT, "index.html")));
STATIC_FILES.forEach(file => {
  app.get(`/${file}`, (_request, response) => response.sendFile(path.join(ROOT, file)));
});
app.use("/images", express.static(path.join(ROOT, "images"), {
  dotfiles: "deny",
  index: false,
  fallthrough: false,
  maxAge: "1d"
}));
app.use((_request, response) => response.status(404).json({ error: "No se encontró esa ruta." }));

app.use((error, request, response, _next) => {
  if (request.file) removeUploadedFile(request.file);
  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message = error.code === "LIMIT_FILE_SIZE"
      ? `El video supera el límite de ${MAX_VIDEO_MB} MB.`
      : "La solicitud incluye demasiados campos o archivos.";
    response.status(status).json({ error: message });
    return;
  }
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.message });
    return;
  }
  console.error("Error en el servidor:", error);
  if (response.headersSent) return;
  response.status(500).json({ error: "Error interno del servidor." });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`Demon List disponible en http://${HOST}:${PORT}`);
    console.log(`Los videos privados se guardan en ${VIDEO_DIR}`);
  });
}

module.exports = { app, validateSubmission };
