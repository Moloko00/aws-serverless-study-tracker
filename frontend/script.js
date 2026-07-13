const STORAGE_KEY = "study-tracker-sessions-v1";
const THEME_KEY = "study-tracker-theme";
const SUBJECT_COLOR_KEY = "study-tracker-subject-colors-v1";
const AUTH_KEY = "study-tracker-auth";
const DAILY_GOAL = 7;
const DEFAULT_SUBJECT_SUGGESTIONS = ["Mathematics", "Computer Science", "Cloud/DevOps"];
const PALETTE = ["#3b82f6", "#f97316", "#22c55e", "#e11d48", "#a855f7", "#eab308", "#14b8a6", "#f43f5e", "#6366f1", "#84cc16"];
const SVG_NS = "http://www.w3.org/2000/svg";

// ---- Fill these in with the outputs from `terraform apply` ----
const API_BASE = "https://o9g10b94s4.execute-api.af-south-1.amazonaws.com";
const USER_POOL_CLIENT_ID = "2lmcrm21j1i7mdvop0e2p1vt7u";
const COGNITO_REGION = "af-south-1"; // must match the region you deployed to
const COGNITO_ENDPOINT = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/`;

const elements = {
  form: document.getElementById("sessionForm"),
  formError: document.getElementById("formError"),
  tableBody: document.getElementById("sessionTableBody"),
  subjectFilter: document.getElementById("subjectFilter"),
  todayHours: document.getElementById("todayHours"),
  weekHours: document.getElementById("weekHours"),
  avgHours: document.getElementById("avgHours"),
  bestDay: document.getElementById("bestDay"),
  mostSubject: document.getElementById("mostSubject"),
  totalSessions: document.getElementById("totalSessions"),
  goalText: document.getElementById("goalText"),
  goalBar: document.getElementById("goalBar"),
  goalStatus: document.getElementById("goalStatus"),
  streak: document.getElementById("streak"),
  weeklySummary: document.getElementById("weeklySummary"),
  themeToggle: document.getElementById("themeToggle"),
  editModal: document.getElementById("editModal"),
  editCloseBtn: document.getElementById("editCloseBtn"),
  editCancelBtn: document.getElementById("editCancelBtn"),
  subjectOptions: document.getElementById("subjectOptions"),
  syncStatus: document.getElementById("syncStatus"),
  authOverlay: document.getElementById("authOverlay"),
  appRoot: document.getElementById("appRoot"),
  authTitle: document.getElementById("authTitle"),
  authSubtitle: document.getElementById("authSubtitle"),
  authEmail: document.getElementById("authEmail"),
  authPassword: document.getElementById("authPassword"),
  authError: document.getElementById("authError"),
  authSubmitBtn: document.getElementById("authSubmitBtn"),
  authToggleLink: document.getElementById("authToggleLink"),
  authUserEmail: document.getElementById("authUserEmail"),
  logoutBtn: document.getElementById("logoutBtn"),
};

let subjectColors = loadSubjectColors();
let sessions = loadSessions();

applyTheme(loadTheme());
render();

elements.form.addEventListener("submit", onSaveSession);
elements.subjectFilter.addEventListener("change", renderTable);
elements.themeToggle.addEventListener("click", toggleTheme);
elements.editCloseBtn.addEventListener("click", closeEditModal);
elements.editCancelBtn.addEventListener("click", closeEditModal);
elements.authSubmitBtn.addEventListener("click", onAuthSubmit);
elements.authToggleLink.addEventListener("click", (e) => {
  e.preventDefault();
  toggleAuthMode();
});
elements.authPassword.addEventListener("keydown", (e) => {
  if (e.key === "Enter") onAuthSubmit();
});
elements.logoutBtn.addEventListener("click", logout);

initAuth();

/* ---------------- Live Stopwatch ---------------- */
const TIMER_KEY = "study-tracker-live-timer-v1";

const liveEls = {
  status: document.getElementById("liveStatus"),
  display: document.getElementById("liveDisplay"),
  subject: document.getElementById("liveSubject"),
  topic: document.getElementById("liveTopic"),
  startBtn: document.getElementById("liveStartBtn"),
  pauseBtn: document.getElementById("livePauseBtn"),
  finishBtn: document.getElementById("liveFinishBtn"),
  discardBtn: document.getElementById("liveDiscardBtn"),
};

let liveTimer = {
  running: false,
  startTimestamp: null, // epoch ms of the current active run
  accumulatedMs: 0, // total active ms banked across pauses
  realStart: null, // ISO string of when Start was first pressed
  subject: null,
  topic: null,
  intervalId: null,
};

function loadLiveTimer() {
  try {
    const saved = JSON.parse(localStorage.getItem(TIMER_KEY) || "null");
    if (saved) liveTimer = { ...liveTimer, ...saved, intervalId: null };
  } catch {
    // ignore corrupt state
  }
}

function persistLiveTimer() {
  const { intervalId, ...toSave } = liveTimer;
  localStorage.setItem(TIMER_KEY, JSON.stringify(toSave));
}

function clearLiveTimerState() {
  liveTimer = {
    running: false,
    startTimestamp: null,
    accumulatedMs: 0,
    realStart: null,
    subject: null,
    topic: null,
    intervalId: null,
  };
  localStorage.removeItem(TIMER_KEY);
}

function formatElapsed(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function currentElapsedMs() {
  if (liveTimer.running && liveTimer.startTimestamp) {
    return liveTimer.accumulatedMs + (Date.now() - liveTimer.startTimestamp);
  }
  return liveTimer.accumulatedMs;
}

function updateLiveDisplay() {
  liveEls.display.textContent = formatElapsed(currentElapsedMs());
}

function refreshLiveButtons() {
  const started = liveTimer.accumulatedMs > 0 || liveTimer.running;
  liveEls.startBtn.textContent = started && !liveTimer.running ? "▶ Resume" : "▶ Start";
  liveEls.startBtn.disabled = liveTimer.running;
  liveEls.pauseBtn.disabled = !liveTimer.running;
  liveEls.finishBtn.disabled = !started;
  liveEls.discardBtn.disabled = !started;
  liveEls.subject.disabled = started;
  liveEls.topic.disabled = started;

  liveEls.status.classList.remove("live-recording");
  if (liveTimer.running) {
    liveEls.status.textContent = "● Recording";
    liveEls.status.classList.add("live-recording");
  } else if (started) {
    liveEls.status.textContent = "Paused";
  } else {
    liveEls.status.textContent = "Not started";
  }
}

function toHHMM(date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function startLive() {
  const subjectVal = liveEls.subject.value.trim();
  const topicVal = liveEls.topic.value.trim();
  if (!subjectVal) {
    liveEls.subject.focus();
    return;
  }
  if (!topicVal) {
    liveEls.topic.focus();
    return;
  }
  if (!liveTimer.realStart) {
    liveTimer.realStart = new Date().toISOString();
    liveTimer.subject = subjectVal;
    liveTimer.topic = topicVal;
  }
  liveTimer.running = true;
  liveTimer.startTimestamp = Date.now();
  clearInterval(liveTimer.intervalId);
  liveTimer.intervalId = setInterval(updateLiveDisplay, 1000);
  persistLiveTimer();
  refreshLiveButtons();
  updateLiveDisplay();
}

function pauseLive() {
  liveTimer.accumulatedMs = currentElapsedMs();
  liveTimer.running = false;
  liveTimer.startTimestamp = null;
  clearInterval(liveTimer.intervalId);
  persistLiveTimer();
  refreshLiveButtons();
  updateLiveDisplay();
}

function finishLive() {
  const elapsedMs = currentElapsedMs();
  clearInterval(liveTimer.intervalId);

  if (elapsedMs < 60000) {
    alert("That session is under a minute — keep going a little longer before saving.");
    liveTimer.accumulatedMs = elapsedMs;
    liveTimer.running = false;
    liveTimer.startTimestamp = null;
    persistLiveTimer();
    refreshLiveButtons();
    updateLiveDisplay();
    return;
  }

  const end = new Date();
  const start = liveTimer.realStart ? new Date(liveTimer.realStart) : new Date(end.getTime() - elapsedMs);
  const durationHours = Math.round((elapsedMs / 3600000) * 100) / 100;

  const payload = {
    id: crypto.randomUUID(),
    subject: liveTimer.subject || liveEls.subject.value,
    topic: liveTimer.topic || liveEls.topic.value.trim(),
    date: getDateOnly(start),
    startTime: toHHMM(start),
    endTime: toHHMM(end),
    notes: "Logged with live timer",
    durationHours,
  };

  sessions.push(payload);
  sessions.sort((a, b) => {
    const ad = `${a.date}T${a.startTime}`;
    const bd = `${b.date}T${b.startTime}`;
    return bd.localeCompare(ad);
  });
  saveSessions();
  render();
  pushToCloudDebounced();

  clearLiveTimerState();
  liveEls.topic.value = "";
  refreshLiveButtons();
  updateLiveDisplay();
}

function discardLive() {
  if (currentElapsedMs() > 0 && !confirm("Discard this session? It won't be saved.")) return;
  clearInterval(liveTimer.intervalId);
  clearLiveTimerState();
  liveEls.topic.value = "";
  refreshLiveButtons();
  updateLiveDisplay();
}

liveEls.startBtn.addEventListener("click", startLive);
liveEls.pauseBtn.addEventListener("click", pauseLive);
liveEls.finishBtn.addEventListener("click", finishLive);
liveEls.discardBtn.addEventListener("click", discardLive);

loadLiveTimer();
if (liveTimer.subject) liveEls.subject.value = liveTimer.subject;
if (liveTimer.topic) liveEls.topic.value = liveTimer.topic;
if (liveTimer.running) {
  liveTimer.intervalId = setInterval(updateLiveDisplay, 1000);
}
refreshLiveButtons();
updateLiveDisplay();

function loadSessions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveSessions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function loadSubjectColors() {
  try {
    return JSON.parse(localStorage.getItem(SUBJECT_COLOR_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveSubjectColors() {
  localStorage.setItem(SUBJECT_COLOR_KEY, JSON.stringify(subjectColors));
}

function colorForSubject(subject) {
  if (!subjectColors[subject]) {
    const used = new Set(Object.values(subjectColors));
    const next = PALETTE.find((c) => !used.has(c)) || PALETTE[Object.keys(subjectColors).length % PALETTE.length];
    subjectColors[subject] = next;
    saveSubjectColors();
    pushToCloudDebounced();
  }
  return subjectColors[subject];
}

function getAllSubjects() {
  return [...new Set(sessions.map((s) => s.subject))].filter(Boolean).sort();
}

function populateSubjectFilter() {
  const current = elements.subjectFilter.value || "All";
  const subjects = getAllSubjects();
  elements.subjectFilter.innerHTML =
    `<option value="All">All</option>` +
    subjects.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
  if ([...elements.subjectFilter.options].some((o) => o.value === current)) {
    elements.subjectFilter.value = current;
  }
}

function populateSubjectDatalist() {
  const subjects = new Set([...getAllSubjects(), ...DEFAULT_SUBJECT_SUGGESTIONS]);
  elements.subjectOptions.innerHTML = [...subjects]
    .sort()
    .map((s) => `<option value="${escapeHtml(s)}"></option>`)
    .join("");
}

function openEditModal() {
  elements.editModal.classList.remove("hidden");
}

function closeEditModal() {
  elements.editModal.classList.add("hidden");
  elements.form.reset();
  elements.form.editingId.value = "";
  elements.formError.textContent = "";
}

function loadTheme() {
  return localStorage.getItem(THEME_KEY) || "light";
}

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  elements.themeToggle.textContent = theme === "dark" ? "☀️ Light mode" : "🌙 Dark mode";
}

function toggleTheme() {
  const next = document.body.classList.contains("dark") ? "light" : "dark";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
  pushToCloudDebounced();
}

/* ---------------- Auth (Amazon Cognito) ---------------- */
let authMode = "login";
let syncPushTimer = null;

function apiConfigured() {
  return (
    typeof API_BASE === "string" &&
    API_BASE.startsWith("http") &&
    typeof USER_POOL_CLIENT_ID === "string" &&
    !USER_POOL_CLIENT_ID.startsWith("PASTE")
  );
}

function setSyncStatus(state) {
  const labels = {
    disabled: "⚪ Backend not set up",
    syncing: "🔄 Syncing…",
    synced: "🟢 Synced",
    offline: "🔴 Offline — saved on this device only",
  };
  elements.syncStatus.textContent = labels[state] || "";
}

async function cognitoRequest(target, payload) {
  const res = await fetch(COGNITO_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.1",
      "X-Amz-Target": `AWSCognitoIdentityProviderService.${target}`,
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(humanizeCognitoError(json));
  return json;
}

function humanizeCognitoError(json) {
  const type = (json.__type || "").split("#").pop();
  const map = {
    UsernameExistsException: "An account with that email already exists — try logging in instead.",
    NotAuthorizedException: "Incorrect email or password.",
    UserNotFoundException: "No account found with that email — try registering instead.",
    InvalidPasswordException: "Password must be at least 8 characters and include a number.",
    InvalidParameterException: "Please check your email and password and try again.",
  };
  return map[type] || json.message || "Something went wrong. Please try again.";
}

function saveAuth(authResult, email) {
  const existing = loadAuth();
  const auth = {
    idToken: authResult.IdToken,
    accessToken: authResult.AccessToken,
    refreshToken: authResult.RefreshToken || existing?.refreshToken || null,
    expiresAt: Date.now() + Math.max((authResult.ExpiresIn || 3600) - 60, 30) * 1000,
    email: email || existing?.email || "",
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  return auth;
}

function loadAuth() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY) || "null");
  } catch {
    return null;
  }
}

function clearAuth() {
  localStorage.removeItem(AUTH_KEY);
}

function toggleAuthMode() {
  authMode = authMode === "login" ? "register" : "login";
  elements.authError.textContent = "";
  if (authMode === "register") {
    elements.authTitle.textContent = "Create your account";
    elements.authSubtitle.textContent = "Set an email and password — you'll use these to log in on every device.";
    elements.authSubmitBtn.textContent = "Register";
    elements.authToggleLink.textContent = "Already have an account? Log in";
  } else {
    elements.authTitle.textContent = "Log in";
    elements.authSubtitle.textContent = "Log in to see your study progress on this device.";
    elements.authSubmitBtn.textContent = "Log in";
    elements.authToggleLink.textContent = "Need an account? Register";
  }
}

async function onAuthSubmit() {
  const email = elements.authEmail.value.trim();
  const password = elements.authPassword.value;
  elements.authError.textContent = "";

  if (!apiConfigured()) {
    elements.authError.textContent = "Backend isn't set up yet — set API_BASE and USER_POOL_CLIENT_ID in script.js.";
    return;
  }
  if (!email || !password) {
    elements.authError.textContent = "Please enter both an email and a password.";
    return;
  }

  elements.authSubmitBtn.disabled = true;
  try {
    if (authMode === "register") {
      await cognitoRequest("SignUp", {
        ClientId: USER_POOL_CLIENT_ID,
        Username: email,
        Password: password,
        UserAttributes: [{ Name: "email", Value: email }],
      });
    }
    const result = await cognitoRequest("InitiateAuth", {
      ClientId: USER_POOL_CLIENT_ID,
      AuthFlow: "USER_PASSWORD_AUTH",
      AuthParameters: { USERNAME: email, PASSWORD: password },
    });
    const auth = saveAuth(result.AuthenticationResult, email);
    await enterApp(auth);
  } catch (err) {
    elements.authError.textContent = err.message;
  } finally {
    elements.authSubmitBtn.disabled = false;
  }
}

async function refreshSession(auth) {
  const result = await cognitoRequest("InitiateAuth", {
    ClientId: USER_POOL_CLIENT_ID,
    AuthFlow: "REFRESH_TOKEN_AUTH",
    AuthParameters: { REFRESH_TOKEN: auth.refreshToken },
  });
  return saveAuth(result.AuthenticationResult, auth.email);
}

async function initAuth() {
  if (!apiConfigured()) {
    setSyncStatus("disabled");
    return; // login screen stays up; submitting will explain what's missing
  }
  let auth = loadAuth();
  if (auth && Date.now() < auth.expiresAt) {
    await enterApp(auth);
    return;
  }
  if (auth?.refreshToken) {
    try {
      auth = await refreshSession(auth);
      await enterApp(auth);
      return;
    } catch {
      clearAuth();
    }
  }
  // No valid session — the login screen just stays visible.
}

async function enterApp(auth) {
  elements.authOverlay.classList.add("hidden");
  elements.appRoot.classList.remove("hidden");
  elements.authUserEmail.textContent = auth.email || "";
  await pullFromCloud();
  render();
}

function logout() {
  clearAuth();
  sessions = [];
  subjectColors = {};
  saveSessions();
  saveSubjectColors();
  elements.appRoot.classList.add("hidden");
  elements.authOverlay.classList.remove("hidden");
  elements.authEmail.value = "";
  elements.authPassword.value = "";
  elements.authError.textContent = "";
  authMode = "register" /* toggled below back to login */;
  toggleAuthMode();
}

/* ---------------- Cloud Sync (authenticated) ---------------- */
async function authorizedFetch(path, options = {}) {
  let auth = loadAuth();
  if (!auth) throw new Error("Not logged in");
  if (Date.now() >= auth.expiresAt) {
    auth = await refreshSession(auth);
  }
  const doFetch = (token) =>
    fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` },
    });

  let res = await doFetch(auth.idToken);
  if (res.status === 401) {
    auth = await refreshSession(auth);
    res = await doFetch(auth.idToken);
  }
  return res;
}

async function pullFromCloud() {
  if (!apiConfigured()) return;
  setSyncStatus("syncing");
  try {
    const res = await authorizedFetch("/state");
    if (!res.ok) throw new Error("Bad response");
    const json = await res.json();
    if (json.data) {
      sessions = Array.isArray(json.data.sessions) ? json.data.sessions : [];
      subjectColors = json.data.subjectColors || {};
      if (json.data.theme) applyTheme(json.data.theme);
      saveSessions();
      saveSubjectColors();
    } else {
      await pushToCloud(); // brand-new account — seeds the cloud with whatever's local
    }
    setSyncStatus("synced");
  } catch (err) {
    console.error("Pull failed:", err);
    setSyncStatus("offline");
  }
}

function pushToCloudDebounced() {
  if (!apiConfigured() || !loadAuth()) return;
  clearTimeout(syncPushTimer);
  setSyncStatus("syncing");
  syncPushTimer = setTimeout(pushToCloud, 800);
}

async function pushToCloud() {
  if (!apiConfigured() || !loadAuth()) return;
  try {
    await authorizedFetch("/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessions,
        subjectColors,
        theme: document.body.classList.contains("dark") ? "dark" : "light",
      }),
    });
    setSyncStatus("synced");
  } catch (err) {
    console.error("Push failed:", err);
    setSyncStatus("offline");
  }
}

function onSaveSession(event) {
  event.preventDefault();
  elements.formError.textContent = "";

  const payload = {
    id: elements.form.editingId.value || crypto.randomUUID(),
    subject: elements.form.subject.value,
    topic: elements.form.topic.value.trim(),
    date: elements.form.date.value,
    startTime: elements.form.startTime.value,
    endTime: elements.form.endTime.value,
    notes: elements.form.notes.value.trim(),
  };

  const duration = getDurationHours(payload.startTime, payload.endTime);

  if (!payload.date || !payload.topic || !payload.startTime || !payload.endTime) {
    elements.formError.textContent = "Please complete all required fields.";
    return;
  }

  if (Number.isNaN(duration) || duration <= 0) {
    elements.formError.textContent = "Invalid session: end time must be later than start time.";
    return;
  }

  payload.durationHours = duration;

  const idx = sessions.findIndex((s) => s.id === payload.id);
  if (idx >= 0) {
    sessions[idx] = payload;
  } else {
    sessions.push(payload);
  }

  sessions.sort((a, b) => {
    const ad = `${a.date}T${a.startTime}`;
    const bd = `${b.date}T${b.startTime}`;
    return bd.localeCompare(ad);
  });

  saveSessions();
  closeEditModal();
  render();
  pushToCloudDebounced();
}

function getDurationHours(start, end) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const startMinutes = sh * 60 + sm;
  const endMinutes = eh * 60 + em;
  const delta = endMinutes - startMinutes;
  return Math.round((delta / 60) * 100) / 100;
}

function render() {
  populateSubjectFilter();
  populateSubjectDatalist();
  renderTable();
  renderStats();
  renderWeeklySummary();
  renderCharts();
}

function getDateOnly(dt = new Date()) {
  return dt.toISOString().slice(0, 10);
}

function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day + 6) % 7;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function hoursForDate(dateStr) {
  return sessions
    .filter((s) => s.date === dateStr)
    .reduce((sum, s) => sum + Number(s.durationHours || 0), 0);
}

function renderStats() {
  const today = getDateOnly();
  const startOfWeek = getWeekStart();
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 7);

  const todayHours = hoursForDate(today);
  const weekSessions = sessions.filter((s) => {
    const d = new Date(`${s.date}T00:00`);
    return d >= startOfWeek && d < endOfWeek;
  });
  const weekHours = weekSessions.reduce((sum, s) => sum + s.durationHours, 0);
  const avg = weekHours / 7;

  const byDay = {};
  const bySubject = {};

  for (const s of weekSessions) {
    byDay[s.date] = (byDay[s.date] || 0) + s.durationHours;
    bySubject[s.subject] = (bySubject[s.subject] || 0) + s.durationHours;
  }

  const bestDayEntry = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
  const bestDayText = bestDayEntry ? `${bestDayEntry[0]} (${bestDayEntry[1].toFixed(1)}h)` : "-";
  const topSubjEntry = Object.entries(bySubject).sort((a, b) => b[1] - a[1])[0];

  elements.todayHours.textContent = `${todayHours.toFixed(1)}h`;
  elements.weekHours.textContent = `${weekHours.toFixed(1)}h`;
  elements.avgHours.textContent = `${avg.toFixed(1)}h`;
  elements.bestDay.textContent = bestDayText;
  elements.mostSubject.textContent = topSubjEntry ? `${topSubjEntry[0]} (${topSubjEntry[1].toFixed(1)}h)` : "-";
  elements.totalSessions.textContent = String(sessions.length);

  const pct = Math.min((todayHours / DAILY_GOAL) * 100, 100);
  elements.goalText.textContent = `${pct.toFixed(0)}%`;
  elements.goalBar.style.width = `${pct}%`;
  if (todayHours >= DAILY_GOAL) {
    elements.goalStatus.textContent = "🎉 Daily goal reached! Great work.";
    elements.goalStatus.style.color = "var(--ok)";
  } else {
    elements.goalStatus.textContent = `${(DAILY_GOAL - todayHours).toFixed(1)}h left to hit today's goal.`;
    elements.goalStatus.style.color = "var(--muted)";
  }

  elements.streak.textContent = `🔥 Streak: ${calculateStreak()} day${calculateStreak() === 1 ? "" : "s"}`;
}

function calculateStreak() {
  if (!sessions.length) return 0;
  const studiedDays = [...new Set(sessions.map((s) => s.date))].sort().reverse();
  let streak = 0;
  let cursor = new Date();

  while (true) {
    const dateStr = cursor.toISOString().slice(0, 10);
    if (studiedDays.includes(dateStr)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      if (streak === 0) cursor.setDate(cursor.getDate() - 1);
      else break;
      const prevDateStr = cursor.toISOString().slice(0, 10);
      if (studiedDays.includes(prevDateStr)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }
      break;
    }
  }

  return streak;
}

function renderTable() {
  const filter = elements.subjectFilter.value;
  const filtered = sessions.filter((s) => filter === "All" || s.subject === filter);

  elements.tableBody.innerHTML = "";
  if (!filtered.length) {
    elements.tableBody.innerHTML = `<tr><td colspan="7">No study sessions yet.</td></tr>`;
    return;
  }

  for (const s of filtered) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${s.date}</td>
      <td>${s.subject}</td>
      <td>${escapeHtml(s.topic)}</td>
      <td>${s.startTime} - ${s.endTime}</td>
      <td>${s.durationHours.toFixed(2)}h</td>
      <td>${escapeHtml(s.notes || "-")}</td>
      <td>
        <div class="action-group">
          <button class="btn small" data-action="edit" data-id="${s.id}">Edit</button>
          <button class="btn small secondary" data-action="delete" data-id="${s.id}">Delete</button>
        </div>
      </td>
    `;
    elements.tableBody.appendChild(tr);
  }

  elements.tableBody.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      if (btn.dataset.action === "edit") editSession(id);
      if (btn.dataset.action === "delete") deleteSession(id);
    });
  });
}

function editSession(id) {
  const s = sessions.find((x) => x.id === id);
  if (!s) return;
  elements.form.subject.value = s.subject;
  elements.form.topic.value = s.topic;
  elements.form.date.value = s.date;
  elements.form.startTime.value = s.startTime;
  elements.form.endTime.value = s.endTime;
  elements.form.notes.value = s.notes || "";
  elements.form.editingId.value = s.id;
  openEditModal();
}

function deleteSession(id) {
  sessions = sessions.filter((s) => s.id !== id);
  saveSessions();
  render();
  pushToCloudDebounced();
}

function renderWeeklySummary() {
  const startOfWeek = getWeekStart();
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 7);

  const weekSessions = sessions.filter((s) => {
    const d = new Date(`${s.date}T00:00`);
    return d >= startOfWeek && d < endOfWeek;
  });

  const subjectHours = {};
  weekSessions.forEach((s) => {
    subjectHours[s.subject] = (subjectHours[s.subject] || 0) + s.durationHours;
  });

  elements.weeklySummary.innerHTML = "";
  const entries = Object.entries(subjectHours).sort((a, b) => b[1] - a[1]);

  if (!entries.length) {
    const li = document.createElement("li");
    li.textContent = "No sessions logged this week yet.";
    elements.weeklySummary.appendChild(li);
    return;
  }

  entries.forEach(([subject, hours]) => {
    const li = document.createElement("li");
    li.textContent = `${subject}: ${hours.toFixed(2)}h`;
    elements.weeklySummary.appendChild(li);
  });
}

function renderCharts() {
  const dailyData = last7DaysData();
  const weeklyData = last6WeeksData();
  renderBarChartSVG(document.getElementById("dailyBarChart"), dailyData, "var(--accent)");
  renderBarChartSVG(document.getElementById("weeklyBarChart"), weeklyData, "var(--ok)");
  renderPieChart();
}

function last7DaysData() {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    out.push({ label: key.slice(5), value: hoursForDate(key) });
  }
  return out;
}

function last6WeeksData() {
  const out = [];
  for (let i = 5; i >= 0; i--) {
    const start = getWeekStart(new Date());
    start.setDate(start.getDate() - i * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const val = sessions
      .filter((s) => {
        const d = new Date(`${s.date}T00:00`);
        return d >= start && d < end;
      })
      .reduce((sum, s) => sum + s.durationHours, 0);
    out.push({ label: `${start.getMonth() + 1}/${start.getDate()}`, value: val });
  }
  return out;
}

function renderBarChartSVG(svg, data, color) {
  svg.innerHTML = "";
  const width = 320;
  const height = 140;
  const padding = 22;
  const max = Math.max(...data.map((d) => d.value), 1);
  const slot = (width - padding * 2) / data.length;
  const barWidth = Math.max(slot - 10, 6);

  data.forEach((d, i) => {
    const barHeight = (d.value / max) * (height - padding * 2 - 14);
    const x = padding + i * slot + (slot - barWidth) / 2;
    const y = height - padding - barHeight;

    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", x.toFixed(1));
    rect.setAttribute("y", y.toFixed(1));
    rect.setAttribute("width", barWidth.toFixed(1));
    rect.setAttribute("height", Math.max(barHeight, 1).toFixed(1));
    rect.setAttribute("rx", 4);
    rect.style.fill = color;
    svg.appendChild(rect);

    const label = document.createElementNS(SVG_NS, "text");
    label.setAttribute("x", (x + barWidth / 2).toFixed(1));
    label.setAttribute("y", height - 6);
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("font-size", "9");
    label.style.fill = "var(--muted)";
    label.textContent = d.label;
    svg.appendChild(label);

    if (d.value > 0) {
      const val = document.createElementNS(SVG_NS, "text");
      val.setAttribute("x", (x + barWidth / 2).toFixed(1));
      val.setAttribute("y", Math.max(y - 4, 10));
      val.setAttribute("text-anchor", "middle");
      val.setAttribute("font-size", "9");
      val.style.fill = "var(--text)";
      val.textContent = d.value.toFixed(1);
      svg.appendChild(val);
    }
  });
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArcPath(cx, cy, r, startAngle, endAngle) {
  const cappedEnd = endAngle - startAngle >= 359.99 ? startAngle + 359.99 : endAngle;
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, cappedEnd);
  const largeArc = cappedEnd - startAngle <= 180 ? 0 : 1;
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

function renderPieChart() {
  const svg = document.getElementById("subjectPieChart");
  const legend = document.getElementById("pieLegend");
  svg.innerHTML = "";
  legend.innerHTML = "";

  const totals = {};
  sessions.forEach((s) => {
    totals[s.subject] = (totals[s.subject] || 0) + s.durationHours;
  });
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  if (!entries.length) {
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", 100);
    text.setAttribute("y", 104);
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("font-size", "12");
    text.style.fill = "var(--muted)";
    text.textContent = "No sessions logged yet";
    svg.appendChild(text);
    return;
  }

  const total = entries.reduce((sum, [, v]) => sum + v, 0);
  const cx = 100;
  const cy = 100;
  const r = 85;
  let angleStart = -90;

  entries.forEach(([subject, val]) => {
    const fraction = val / total;
    const angleEnd = angleStart + fraction * 360;
    const color = colorForSubject(subject);

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", describeArcPath(cx, cy, r, angleStart, angleEnd));
    path.setAttribute("stroke", "var(--card)");
    path.setAttribute("stroke-width", "2");
    path.style.fill = color;
    svg.appendChild(path);

    angleStart = angleEnd;

    const li = document.createElement("li");
    li.innerHTML = `<span class="legend-dot" style="background:${color}"></span>${escapeHtml(subject)}: ${val.toFixed(1)}h (${(fraction * 100).toFixed(0)}%)`;
    legend.appendChild(li);
  });
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
