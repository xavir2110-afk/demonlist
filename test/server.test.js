const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, before, test } = require("node:test");

const dataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "demon-list-test-"));
const adminEmail = "admin@example.com";
const adminPassword = "test-admin-password-secure";
const authSecret = "test-auth-secret-with-at-least-32-characters";
const nativeFetch = global.fetch;
let lastVerificationCode = "";
process.env.ADMIN_EMAIL = adminEmail;
process.env.ADMIN_PASSWORD = adminPassword;
process.env.AUTH_SECRET = authSecret;
process.env.DATA_DIR = dataDirectory;
process.env.RESEND_API_KEY = "test-resend-key";
process.env.EMAIL_FROM = "Demon List <test@example.com>";
process.env.TWILIO_ACCOUNT_SID = "test-twilio-sid";
process.env.TWILIO_AUTH_TOKEN = "test-twilio-token";
process.env.TWILIO_FROM_NUMBER = "+15551234567";

global.fetch = async (input, options) => {
  if (String(input) === "https://api.resend.com/emails") {
    const email = JSON.parse(options.body);
    lastVerificationCode = email.text.match(/\b\d{6}\b/)[0];
    return new Response(JSON.stringify({ id: "test-email-id" }), { status: 200 });
  }
  if (String(input).includes("api.twilio.com/")) {
    const message = new URLSearchParams(options.body).get("Body");
    lastVerificationCode = message.match(/\b\d{6}\b/)[0];
    return new Response(JSON.stringify({ sid: "test-message-id" }), { status: 201 });
  }
  return nativeFetch(input, options);
};

const { app } = require("../server");
const mp4Fixture = Buffer.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  global.fetch = nativeFetch;
  fs.rmSync(dataDirectory, { recursive: true, force: true });
});

function createSubmission(playerName, levelRank, attempts = 4, gdProfileId = "123456") {
  const form = new FormData();
  form.set("playerName", playerName);
  form.set("levelRank", String(levelRank));
  form.set("attempts", String(attempts));
  form.set("percent", "100");
  form.set("proofRules", "accepted");
  form.set("proofFile", new Blob([mp4Fixture], { type: "video/mp4" }), "proof.mp4");
  return form;
}

async function registerPlayer(contact, gdUsername, method = "email") {
  const challengeResponse = await fetch(`${baseUrl}/api/auth/challenge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "register",
      method,
      contact,
      gdUsername,
      password: "test-password-123"
    })
  });
  assert.equal(challengeResponse.status, 202);
  const { challengeId } = await challengeResponse.json();
  assert.match(lastVerificationCode, /^\d{6}$/);
  const pendingChallenges = JSON.parse(fs.readFileSync(path.join(dataDirectory, "auth-challenges.json"), "utf8"));
  assert.notEqual(pendingChallenges[0].codeHash, lastVerificationCode);

  const verificationResponse = await fetch(`${baseUrl}/api/auth/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ challengeId, code: lastVerificationCode })
  });
  assert.equal(verificationResponse.status, 200);
  const result = await verificationResponse.json();
  assert.equal(result.profile.gdUsername, gdUsername);
  return verificationResponse.headers.get("set-cookie").split(";")[0];
}

test("keeps submissions private until approved and removes rejected proofs", async () => {
  const initialRanking = await fetch(`${baseUrl}/api/rankings`);
  assert.deepEqual(await initialRanking.json(), []);

  const unauthorizedAdmin = await fetch(`${baseUrl}/api/admin/submissions`);
  assert.equal(unauthorizedAdmin.status, 401);

  const unauthorizedSubmission = await fetch(`${baseUrl}/api/submissions`, {
    method: "POST",
    body: createSubmission("Spoofed Player", 1)
  });
  assert.equal(unauthorizedSubmission.status, 401);
  assert.deepEqual(fs.readdirSync(path.join(dataDirectory, "videos")), []);

  const playerCookie = await registerPlayer("player@example.com", "Player One");
  const privateUsersFile = fs.readFileSync(path.join(dataDirectory, "users.json"), "utf8");
  assert.doesNotMatch(privateUsersFile, /player@example\.com/);

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gdUsername: "Player One", password: "test-password-123" })
  });
  assert.equal(loginResponse.status, 200);
  assert.equal((await loginResponse.json()).profile.gdUsername, "Player One");

  const invalidPercentForm = createSubmission("Invalid Percent", 3);
  invalidPercentForm.set("percent", "99");
  const invalidPercent = await fetch(`${baseUrl}/api/submissions`, {
    method: "POST",
    headers: { Cookie: playerCookie },
    body: invalidPercentForm
  });
  assert.equal(invalidPercent.status, 400);

  const invalidVideoForm = createSubmission("Invalid Video", 3);
  invalidVideoForm.set("proofFile", new Blob(["not a video"], { type: "video/mp4" }), "proof.mp4");
  const invalidVideo = await fetch(`${baseUrl}/api/submissions`, {
    method: "POST",
    headers: { Cookie: playerCookie },
    body: invalidVideoForm
  });
  const invalidVideoResult = await invalidVideo.json();
  assert.equal(invalidVideo.status, 415, JSON.stringify(invalidVideoResult));
  assert.deepEqual(fs.readdirSync(path.join(dataDirectory, "videos")), []);

  const uploadResponse = await fetch(`${baseUrl}/api/submissions`, {
    method: "POST",
    headers: { Cookie: playerCookie },
    body: createSubmission("Impostor Name", 1, 120, "999999")
  });
  assert.equal(uploadResponse.status, 201);
  const firstSubmission = await uploadResponse.json();

  const hiddenRanking = await fetch(`${baseUrl}/api/rankings`);
  assert.deepEqual(await hiddenRanking.json(), []);
  const pendingPublicProof = await fetch(`${baseUrl}/api/proofs/${firstSubmission.id}`);
  assert.equal(pendingPublicProof.status, 404);
  const pendingPrivateVideo = await fetch(
    `${baseUrl}/api/admin/submissions/${firstSubmission.id}/video`
  );
  assert.equal(pendingPrivateVideo.status, 401);

  const rejectedAdminLogin = await fetch(`${baseUrl}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminEmail, password: "incorrect-password" })
  });
  assert.equal(rejectedAdminLogin.status, 401);
  const adminLogin = await fetch(`${baseUrl}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminEmail.toUpperCase(), password: adminPassword })
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers.get("set-cookie").split(";")[0];
  const adminHeaders = { Cookie: adminCookie };
  const adminSession = await fetch(`${baseUrl}/api/admin/me`, { headers: adminHeaders });
  assert.deepEqual(await adminSession.json(), { authenticated: true });
  const pendingResponse = await fetch(`${baseUrl}/api/admin/submissions`, { headers: adminHeaders });
  assert.equal(pendingResponse.status, 200);
  const pending = await pendingResponse.json();
  assert.equal(pending.length, 1);
  assert.equal(pending[0].playerName, "Player One");
  assert.equal(pending[0].attempts, 120);

  const pendingVideo = await fetch(
    `${baseUrl}/api/admin/submissions/${firstSubmission.id}/video`,
    { headers: adminHeaders }
  );
  assert.equal(pendingVideo.status, 200);
  assert.deepEqual(Buffer.from(await pendingVideo.arrayBuffer()), mp4Fixture);

  const approveResponse = await fetch(`${baseUrl}/api/admin/submissions/${firstSubmission.id}/review`, {
    method: "POST",
    headers: { ...adminHeaders, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "approve" })
  });
  assert.equal(approveResponse.status, 200);

  const approvedRanking = await fetch(`${baseUrl}/api/rankings`);
  const approvedRecords = await approvedRanking.json();
  assert.equal(approvedRecords.length, 1);
  assert.equal(approvedRecords[0].playerName, "Player One");
  assert.equal(approvedRecords[0].gdUsername, "Player One");
  assert.ok(approvedRecords[0].accountId);
  assert.equal(approvedRecords[0].points, 250);
  assert.equal(approvedRecords[0].levelId, 37259527);
  assert.doesNotMatch(JSON.stringify(approvedRecords), /player@example\.com/);

  const publicVideo = await fetch(`${baseUrl}${approvedRecords[0].proofUrl}`);
  assert.equal(publicVideo.status, 200);
  assert.deepEqual(Buffer.from(await publicVideo.arrayBuffer()), mp4Fixture);

  const secondPlayerCookie = await registerPlayer("+34123456789", "Player Two", "phone");
  const rejectUpload = await fetch(`${baseUrl}/api/submissions`, {
    method: "POST",
    headers: { Cookie: secondPlayerCookie },
    body: createSubmission("Player Two", 2)
  });
  assert.equal(rejectUpload.status, 201);
  const secondSubmission = await rejectUpload.json();
  const rejectedRecord = pendingDirectoryRecord(secondSubmission.id);

  const rejectResponse = await fetch(`${baseUrl}/api/admin/submissions/${secondSubmission.id}/review`, {
    method: "POST",
    headers: { ...adminHeaders, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "reject" })
  });
  assert.equal(rejectResponse.status, 200);
  assert.equal(fs.existsSync(rejectedRecord), false);

  const afterReject = await fetch(`${baseUrl}/api/rankings`);
  assert.equal((await afterReject.json()).length, 1);
  const rejectedVideo = await fetch(`${baseUrl}/api/proofs/${secondSubmission.id}`);
  assert.equal(rejectedVideo.status, 404);

  const adminLogout = await fetch(`${baseUrl}/api/admin/logout`, {
    method: "POST",
    headers: adminHeaders
  });
  assert.equal(adminLogout.status, 204);
  assert.match(adminLogout.headers.get("set-cookie"), /Max-Age=0/);
  const loggedOutAdmin = await fetch(`${baseUrl}/api/admin/submissions`);
  assert.equal(loggedOutAdmin.status, 401);
});

function pendingDirectoryRecord(id) {
  const records = JSON.parse(fs.readFileSync(path.join(dataDirectory, "submissions.json"), "utf8"));
  const record = records.find(item => item.id === id);
  return path.join(dataDirectory, "videos", record.videoFile);
}
