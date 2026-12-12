(() => {
  "use strict";

  const STORAGE_KEY = "bianzhu151.state.v1";
  const PUBLIC_APP_URL = "https://xuyuanqcf.github.io/birthday-2k7f/english-word-memory/";
  const SYNC_ENDPOINT = "https://htnbdwlcfjrffsoefvqt.supabase.co/rest/v1/progress";
  const SYNC_PUBLISHABLE_KEY = "sb_publishable_ZafVcVh3OWAb0W8Tgmf_oQ_V7gYSEqS";
  const SYNC_ACCOUNT = "090325";
  const SYNC_INTERVAL = 30000;
  const DAY = 24 * 60 * 60 * 1000;
  const TEN_MINUTES = 10 * 60 * 1000;
  const MIN_DAILY_TARGET = 1;
  const navRoutes = new Set(["home", "library", "review", "stats"]);

  const data = window.LEXICON || [];
  const MAX_DAILY_TARGET = data.length || 151;
  const byWord = new Map(data.map((item) => [item.word, item]));
  const byId = new Map(data.map((item) => [item.id, item]));
  const main = document.querySelector("#main");
  const confirmDialog = document.querySelector("#confirm-dialog");
  const toastElement = document.querySelector("#toast");

  const ui = {
    route: "home",
    filter: "all",
    unit: "all",
    reading: "all",
    search: "",
    revealed: false,
    session: null,
  };

  let state = loadState();
  let toastTimer = 0;
  let cloudSyncTimer = 0;
  let cloudSyncInFlight = false;

  function defaultState() {
    return {
      version: 1,
      words: {},
      history: [],
      plan: {
        dailyTarget: 20,
        updatedAt: Date.now(),
      },
      sync: {
        account: SYNC_ACCOUNT,
        enabled: true,
        lastSyncedAt: null,
      },
      createdAt: Date.now(),
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || saved.version !== 1 || typeof saved.words !== "object") {
        return defaultState();
      }
      const merged = {
        ...defaultState(),
        ...saved,
        words: saved.words || {},
        history: Array.isArray(saved.history) ? saved.history : [],
      };
      merged.plan = {
        ...defaultState().plan,
        ...(saved.plan || {}),
        dailyTarget: clampDailyTarget(saved.plan?.dailyTarget ?? 20),
      };
      merged.sync = {
        ...defaultState().sync,
        ...(saved.sync || {}),
        account: saved.sync?.account || SYNC_ACCOUNT,
      };
      Object.entries(merged.words).forEach(([word, itemState]) => {
        if (!itemState || typeof itemState !== "object") return;
        const legacyRepetitions =
          itemState.status === "mastered" ? Math.max(2, Number(itemState.streak) || 0) : itemState.status === "learning" ? 1 : 0;
        itemState.ease = Number.isFinite(Number(itemState.ease)) ? Number(itemState.ease) : 2.5;
        itemState.repetitions = Number.isFinite(Number(itemState.repetitions))
          ? Number(itemState.repetitions)
          : legacyRepetitions;
        itemState.intervalDays = Number.isFinite(Number(itemState.intervalDays))
          ? Number(itemState.intervalDays)
          : itemState.status === "mastered"
            ? 6
            : itemState.status === "learning"
              ? 0
              : 0;
        itemState.learningRound = Number.isFinite(Number(itemState.learningRound))
          ? Number(itemState.learningRound)
          : itemState.status === "learning"
            ? 1
            : 0;
        itemState.lastRating = itemState.lastRating || null;
      });
      return merged;
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    scheduleCloudSync();
  }

  function makeBackupPayload() {
    return {
      format: "english-word-memory-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
    };
  }

  function setBackupStatus(message) {
    const status = document.querySelector("#backup-status");
    if (status) status.textContent = message;
  }

  function encodeTransferCode(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return btoa(binary);
  }

  function decodeTransferCode(code) {
    const binary = atob(code.trim());
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function extractImportedState(payload) {
    const candidate = payload?.state?.words ? payload.state : payload;
    if (!candidate || typeof candidate !== "object" || typeof candidate.words !== "object") {
      throw new Error("备份中没有可识别的学习记录。");
    }
    return {
      ...candidate,
      version: 1,
      words: candidate.words || {},
      history: Array.isArray(candidate.history) ? candidate.history : [],
    };
  }

  function mergeImportedState(currentState, importedState) {
    const result = {
      ...defaultState(),
      words: { ...currentState.words },
      history: [],
      plan: { ...currentState.plan },
      createdAt: Math.min(
        Number(currentState.createdAt || Date.now()),
        Number(importedState.createdAt || Date.now()),
      ),
    };

    Object.entries(importedState.words || {}).forEach(([word, incoming]) => {
      if (!incoming || typeof incoming !== "object") return;
      const existing = result.words[word];
      if (!existing || Number(incoming.lastSeen || 0) >= Number(existing.lastSeen || 0)) {
        result.words[word] = incoming;
      }
    });

    const seenHistory = new Set();
    [...(currentState.history || []), ...(importedState.history || [])].forEach((item) => {
      const key = `${item.word}|${item.rating}|${item.at}`;
      if (!item.word || seenHistory.has(key)) return;
      seenHistory.add(key);
      result.history.push(item);
    });
    result.history.sort((left, right) => Number(left.at) - Number(right.at));

    const importedPlanTime = Number(importedState.plan?.updatedAt || 0);
    const currentPlanTime = Number(currentState.plan?.updatedAt || 0);
    if (importedPlanTime > currentPlanTime || (currentState.history || []).length === 0) {
      result.plan = {
        ...result.plan,
        ...importedState.plan,
        dailyTarget: clampDailyTarget(importedState.plan?.dailyTarget),
      };
    }
    return result;
  }

  function importBackupPayload(payload) {
    const importedState = extractImportedState(payload);
    const merged = mergeImportedState(state, importedState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    state = loadState();
    saveState();
    ui.session = null;
    ui.revealed = false;
    render();
    const wordCount = Object.keys(importedState.words || {}).length;
    const message = `已合并 ${wordCount} 个词的学习记录，共 ${state.history.length} 次判断。`;
    setBackupStatus(message);
    showToast("学习记录导入成功");
  }

  async function importBackupFile(file) {
    try {
      const text = await file.text();
      importBackupPayload(JSON.parse(text));
    } catch (error) {
      setBackupStatus(error instanceof Error ? error.message : "备份文件读取失败。");
      showToast("学习记录导入失败");
    }
  }

  function exportBackupFile() {
    const payload = makeBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `英语单词记忆-学习记录-${localDayKey()}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setBackupStatus(`已导出 ${Object.keys(payload.state.words || {}).length} 个词的学习记录。`);
  }

  function showTransferCode() {
    const box = document.querySelector("#transfer-box");
    const code = document.querySelector("#transfer-code");
    if (!box || !code) return;
    box.hidden = false;
    code.value = encodeTransferCode(JSON.stringify(makeBackupPayload()));
    code.focus();
    code.select();
    setBackupStatus("迁移码已生成。复制后到新网址的学习记录页导入。");
  }

  async function copyTransferCode() {
    const code = document.querySelector("#transfer-code");
    if (!code?.value) {
      setBackupStatus("请先生成迁移码。");
      return;
    }
    try {
      await navigator.clipboard.writeText(code.value);
    } catch {
      code.focus();
      code.select();
      document.execCommand("copy");
    }
    setBackupStatus("迁移码已复制。");
    showToast("迁移码已复制");
  }

  function importTransferCode() {
    const code = document.querySelector("#transfer-code");
    if (!code?.value.trim()) {
      setBackupStatus("请先粘贴迁移码。");
      return;
    }
    try {
      const payload = JSON.parse(decodeTransferCode(code.value));
      importBackupPayload(payload);
    } catch (error) {
      setBackupStatus(error instanceof Error ? error.message : "迁移码无法识别。");
      showToast("迁移码导入失败");
    }
  }

  function setSyncStatus(message) {
    const status = document.querySelector("#sync-status");
    if (status) status.textContent = message;
  }

  function scheduleCloudSync() {
    if (!state.sync?.enabled || cloudSyncInFlight) return;
    window.clearTimeout(cloudSyncTimer);
    cloudSyncTimer = window.setTimeout(() => {
      syncNow({ silent: true });
    }, 700);
  }

  async function syncNow({ silent = false } = {}) {
    if (!state.sync?.enabled || cloudSyncInFlight) return false;
    cloudSyncInFlight = true;
    const fingerprintBefore = JSON.stringify({
      words: state.words,
      history: state.history,
      plan: state.plan,
    });
    if (!silent) setSyncStatus("正在同步…");
    try {
      const syncHeaders = {
        apikey: SYNC_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SYNC_PUBLISHABLE_KEY}`,
        Accept: "application/json",
      };
      const response = await fetch(`${SYNC_ENDPOINT}?id=eq.1&select=id,state,updated_at`, {
        headers: syncHeaders,
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`云端读取失败 (${response.status})`);
      const remoteRecords = await response.json();
      const remoteState = Array.isArray(remoteRecords) ? remoteRecords[0]?.state : null;
      let mergedState = state;

      if (remoteState?.words && typeof remoteState.words === "object") {
        mergedState = mergeImportedState(state, remoteState);
      }

      mergedState.sync = {
        ...defaultState().sync,
        ...(state.sync || {}),
        account: SYNC_ACCOUNT,
        enabled: true,
        lastSyncedAt: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mergedState));
      state = loadState();

      const push = await fetch(`${SYNC_ENDPOINT}?on_conflict=id`, {
        method: "POST",
        headers: {
          ...syncHeaders,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          id: 1,
          state,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!push.ok) throw new Error(`云端保存失败 (${push.status})`);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

      const wordCount = Object.keys(state.words || {}).length;
      const fingerprintAfter = JSON.stringify({
        words: state.words,
        history: state.history,
        plan: state.plan,
      });
      if (fingerprintBefore !== fingerprintAfter) render();
      setSyncStatus(`账号 ${SYNC_ACCOUNT} 已同步 · ${wordCount} 个词 · ${state.history.length} 次判断`);
      if (!silent) showToast("学习记录已同步");
      return true;
    } catch (error) {
      setSyncStatus(error instanceof Error ? error.message : "同步失败");
      if (!silent) showToast("同步失败，请检查网络");
      return false;
    } finally {
      cloudSyncInFlight = false;
    }
  }

  function enableSyncAccount(account) {
    const normalized = String(account || "").trim();
    if (normalized !== SYNC_ACCOUNT) {
      setSyncStatus(`当前版本只允许账号 ${SYNC_ACCOUNT}`);
      return;
    }
    state.sync = {
      ...defaultState().sync,
      ...(state.sync || {}),
      account: normalized,
      enabled: true,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    syncNow();
  }

  function disableSyncAccount() {
    state.sync = {
      ...defaultState().sync,
      ...(state.sync || {}),
      enabled: false,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setSyncStatus("自动同步已关闭，本机记录仍会保留。");
    showToast("自动同步已关闭");
    render();
  }

  function runLocalBackupBridge() {
    const params = new URLSearchParams(location.search);
    if (params.get("bridge") !== "github") return false;
    if (!["127.0.0.1", "localhost"].includes(location.hostname)) return false;
    const wordCount = Object.keys(state.words || {}).length;
    if (!wordCount) {
      showToast("旧本地地址没有可迁移的学习记录");
      return true;
    }
    const code = encodeTransferCode(JSON.stringify(makeBackupPayload()));
    location.replace(`${PUBLIC_APP_URL}#import-backup=${encodeURIComponent(code)}`);
    return true;
  }

  function consumeIncomingBackupBridge() {
    if (!location.hash.startsWith("#import-backup=")) return false;
    if (location.hostname !== "xuyuanqcf.github.io") return false;
    try {
      const code = decodeURIComponent(location.hash.slice("#import-backup=".length));
      const payload = JSON.parse(decodeTransferCode(code));
      history.replaceState(null, "", `${location.pathname}#stats`);
      importBackupPayload(payload);
      return true;
    } catch (error) {
      history.replaceState(null, "", `${location.pathname}#stats`);
      render();
      setBackupStatus(error instanceof Error ? error.message : "自动迁移失败。");
      return true;
    }
  }

  function clampDailyTarget(value) {
    const parsed = Math.round(Number(value));
    const safe = Number.isFinite(parsed) ? parsed : 20;
    return Math.min(MAX_DAILY_TARGET, Math.max(MIN_DAILY_TARGET, safe));
  }

  function defaultWordState() {
    return {
      status: "new",
      streak: 0,
      lapses: 0,
      reviews: 0,
      firstSeen: null,
      lastSeen: null,
      dueAt: null,
      ease: 2.5,
      repetitions: 0,
      intervalDays: 0,
      learningRound: 0,
      lastRating: null,
    };
  }

  function wordState(word) {
    return {
      ...defaultWordState(),
      ...(state.words[word] || {}),
    };
  }

  function ensureWordState(word) {
    state.words[word] = {
      ...defaultWordState(),
      ...(state.words[word] || {}),
    };
    return state.words[word];
  }

  function isDue(item, now = Date.now()) {
    const itemState = wordState(item.word);
    return itemState.status !== "new" && Number(itemState.dueAt) <= now;
  }

  function counts() {
    let newCount = 0;
    let learning = 0;
    let mastered = 0;
    let due = 0;
    data.forEach((item) => {
      const itemState = wordState(item.word);
      if (itemState.status === "new") newCount += 1;
      if (itemState.status === "learning") learning += 1;
      if (itemState.status === "mastered") mastered += 1;
      if (isDue(item)) due += 1;
    });
    return { newCount, learning, mastered, due, total: data.length };
  }

  function localDayKey(timestamp = Date.now()) {
    return new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(timestamp));
  }

  function todayProgress() {
    const today = localDayKey();
    const history = state.history.filter((item) => localDayKey(item.at) === today);
    return {
      evaluations: history.length,
      completedWords: new Set(history.map((item) => item.word)),
    };
  }

  function planSnapshot() {
    const current = counts();
    const target = clampDailyTarget(state.plan.dailyTarget);
    const today = todayProgress();
    const completed = today.completedWords.size;
    const remainingTarget = Math.max(0, target - completed);
    const due = current.due;
    const plannedTotal = Math.max(remainingTarget, due);
    const newFill = Math.min(current.newCount, Math.max(0, plannedTotal - due));
    const actualTotal = due + newFill;
    return {
      target,
      completed,
      evaluations: today.evaluations,
      due,
      plannedTotal,
      newFill,
      actualTotal,
      remainingTarget,
      newCount: current.newCount,
    };
  }

  function escapeHTML(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function phoneticsMarkup(entry, { compact = false } = {}) {
    const groups = [
      ["英", entry.phonetics?.uk || []],
      ["美", entry.phonetics?.us || []],
    ].filter(([, values]) => values.length);
    if (!groups.length) return "";
    const ariaLabel = groups
      .map(([label, values]) => `${label}式音标 ${values.join("，")}`)
      .join("；");
    return `
      <span class="phonetics ${compact ? "phonetics-compact" : ""}" aria-label="${escapeHTML(ariaLabel)}">
        ${groups
          .map(
            ([label, values]) => `
              <span class="phonetic-group">
                <span class="phonetic-label">${label}</span>
                <span class="phonetic-value">${values.map(escapeHTML).join(" · ")}</span>
              </span>
            `,
          )
          .join("")}
      </span>
    `;
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightExample(entry) {
    let html = escapeHTML(entry.example);
    const formTokens = entry.forms
      .map((form) => form.split(/\s+/).at(-1))
      .filter((token) => token && /^[A-Za-z-]+$/.test(token));
    const tokens = [...new Set([entry.word, ...formTokens])].sort((a, b) => b.length - a.length);
    tokens.forEach((token) => {
      const pattern = new RegExp(`\\b${escapeRegExp(token)}\\b`, "gi");
      html = html.replace(pattern, (match) => `<mark>${match}</mark>`);
    });
    return html;
  }

  function statusLabel(status) {
    if (status === "learning") return "学习中";
    if (status === "mastered") return "已掌握";
    return "未学";
  }

  function statusPill(status, extra = "") {
    return `<span class="status-pill ${status} ${extra}">${statusLabel(status)}</span>`;
  }

  function dueLabel(item) {
    const itemState = wordState(item.word);
    if (itemState.status === "new" || !itemState.dueAt) return "尚未开始";
    const diff = Number(itemState.dueAt) - Date.now();
    if (diff <= 0) return "现在到期";
    const minutes = Math.ceil(diff / 60000);
    if (minutes < 60) return `${minutes} 分钟后到期`;
    const hours = Math.ceil(minutes / 60);
    if (hours < 24) return `${hours} 小时后到期`;
    return `${Math.ceil(hours / 24)} 天后到期`;
  }

  function scheduleSM2(itemState, rating, now = Date.now()) {
    if (rating === "again") {
      itemState.ease = Math.max(1.3, Number(itemState.ease || 2.5) - 0.32);
      itemState.repetitions = 0;
      itemState.intervalDays = 0;
      itemState.learningRound = Number(itemState.learningRound || 0) + 1;
      itemState.status = "learning";
      itemState.dueAt = now + TEN_MINUTES;
      itemState.lastRating = "again";
      return { dueAt: itemState.dueAt, intervalDays: 0, requeue: true };
    }

    itemState.repetitions = Number(itemState.repetitions || 0) + 1;
    if (itemState.repetitions === 1) {
      itemState.intervalDays = 1;
    } else if (itemState.repetitions === 2) {
      itemState.intervalDays = 6;
    } else {
      itemState.intervalDays = Math.min(
        365,
        Math.max(1, Math.ceil(Number(itemState.intervalDays || 1) * Number(itemState.ease || 2.5))),
      );
    }
    itemState.status = itemState.repetitions >= 2 ? "mastered" : "learning";
    itemState.learningRound = 0;
    itemState.dueAt = now + itemState.intervalDays * DAY;
    itemState.lastRating = "known";
    return { dueAt: itemState.dueAt, intervalDays: itemState.intervalDays, requeue: false };
  }

  function formatDateTime(timestamp) {
    if (!timestamp) return "—";
    return new Intl.DateTimeFormat("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(timestamp));
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toastElement.textContent = message;
    toastElement.classList.add("show");
    toastTimer = window.setTimeout(() => toastElement.classList.remove("show"), 2200);
  }

  function unitRows() {
    const names = { 1: "Unit 1 Brands", 3: "Unit 3 Competition", 6: "Unit 6 Globalization" };
    return [1, 3, 6].map((unit) => {
      const items = data.filter((item) => item.unit === unit);
      const mastered = items.filter((item) => wordState(item.word).status === "mastered").length;
      const started = items.filter((item) => wordState(item.word).status !== "new").length;
      return { unit, name: names[unit], mastered, started, total: items.length };
    });
  }

  function startSession({ size = null, mode = "plan", ids = null, navigate = true } = {}) {
    let queue = [];
    if (ids) {
      queue = ids.map((id) => byId.get(id)).filter(Boolean);
    } else {
      const due = data
        .filter((item) => isDue(item))
        .sort((a, b) => wordState(a.word).dueAt - wordState(b.word).dueAt);
      const fresh = data.filter((item) => wordState(item.word).status === "new");
      if (mode === "review") {
        queue = [...due];
      } else if (mode === "mixed") {
        const learning = data
          .filter((item) => wordState(item.word).status === "learning" && !isDue(item))
          .sort((a, b) => wordState(a.word).dueAt - wordState(b.word).dueAt);
        const mastered = data
          .filter((item) => wordState(item.word).status === "mastered" && !isDue(item))
          .sort((a, b) => wordState(a.word).lastSeen - wordState(b.word).lastSeen);
        const requested = size === "all" ? Infinity : Math.max(1, Number(size) || state.plan.dailyTarget);
        queue = [...due, ...learning, ...fresh, ...mastered].slice(0, requested);
      } else {
        const snapshot = planSnapshot();
        queue = [...due, ...fresh.slice(0, snapshot.newFill)];
      }
    }

    if (!queue.length) {
      showToast(mode === "plan" ? "今日计划已完成。" : "当前没有可复习的词。");
      return;
    }

    const idsForPlan = [...new Set(queue.map((item) => item.id))];
    ui.session = {
      ids: idsForPlan,
      queue: idsForPlan.slice(),
      index: 0,
      results: [],
      completedWords: new Set(),
      repeats: {},
      mode,
      startedAt: Date.now(),
    };
    ui.revealed = false;
    if (navigate) {
      if (location.hash === "#study") render();
      else location.hash = "#study";
    }
  }

  function activeEntry() {
    if (!ui.session) return null;
    return byId.get(ui.session.queue[ui.session.index]) || null;
  }

  function updateChrome() {
    const current = counts();
    const progress = current.total ? Math.round((current.mastered / current.total) * 100) : 0;
    document.querySelector("#side-progress-value").textContent = `${current.mastered} / ${current.total}`;
    document.querySelector("#side-progress-bar").style.width = `${progress}%`;
    document.querySelector("#side-progress-note").textContent =
      current.mastered === current.total
        ? "151 个核心词全部掌握。"
        : `${progress}% 已掌握，${current.learning} 个正在学习。`;
    document.querySelector("#nav-total-count").textContent = String(current.total);
    document.querySelector("#nav-due-count").textContent = String(current.due);

    document.querySelectorAll("[data-nav]").forEach((link) => {
      if (link.dataset.nav === ui.route) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function planStatusText(plan) {
    if (plan.actualTotal === 0) {
      return plan.completed ? `今日计划已完成 ${plan.completed} 个词；现在没有到期复习。` : "当前没有可学习的词。";
    }
    if (plan.due > plan.remainingTarget) {
      return `到期复习有 ${plan.due} 个，超过剩余计划；今天先自动清完到期词。`;
    }
    return `今日计划 ${plan.target} 个词：先复习 ${plan.due} 个，再补 ${plan.newFill} 个新词。`;
  }

  function planButtonText(plan) {
    if (!plan.actualTotal) return "今日计划已完成";
    return plan.due > plan.remainingTarget ? "先清到期复习" : "开始今日计划";
  }

  function planNoteText(plan) {
    if (!plan.actualTotal && plan.completed) {
      return "今日计划已完成。新的到期复习出现后，会优先加入下一轮。";
    }
    if (plan.due > plan.remainingTarget) {
      return "到期复习不会被每日计划截断；先清完到期词，新词随后补入。";
    }
    return "忘记的卡本轮稍后再出现；首次记住 1 天，第二次 6 天，之后按熟练度扩展。";
  }

  function renderHome() {
    const current = counts();
    const plan = planSnapshot();
    const planText = planStatusText(plan);
    const weak = data
      .filter((item) => wordState(item.word).status === "learning")
      .sort((a, b) => {
        const sa = wordState(a.word);
        const sb = wordState(b.word);
        return sb.lapses - sa.lapses || sb.reviews - sa.reviews;
      })
      .slice(0, 3);
    const recentMastered = data
      .filter((item) => wordState(item.word).status === "mastered")
      .sort((a, b) => wordState(b.word).lastSeen - wordState(a.word).lastSeen)
      .slice(0, 3);

    return `
      <section class="page-head">
        <div class="page-head-copy">
          <h1>今日学习</h1>
          <p class="page-subtitle" id="home-plan-subtitle">${escapeHTML(planText)}</p>
        </div>
        ${current.due ? `<button class="button button-secondary" data-action="start-session" data-size="${Math.max(1, current.due)}" data-mode="review">复习到期词</button>` : ""}
      </section>

      <div class="home-grid">
        <section class="card progress-card" aria-labelledby="progress-title">
          <div class="card-head">
            <div>
              <h2 id="progress-title">151 词进度</h2>
              <p>每一格对应一个考试词，蓝色越深，记忆越稳。</p>
            </div>
            <div class="progress-count"><strong>${current.mastered}</strong><span>/ ${current.total}</span></div>
          </div>
          <div class="word-map" aria-label="151 个词的学习状态">
            ${data
              .map((item) => {
                const itemState = wordState(item.word);
                return `<button class="word-cell" data-status="${itemState.status}" data-open-word="${escapeHTML(item.id)}" title="${escapeHTML(item.word)} · ${statusLabel(itemState.status)}" aria-label="${escapeHTML(item.word)}，${statusLabel(itemState.status)}"></button>`;
              })
              .join("")}
          </div>
          <div class="legend" aria-label="进度图例">
            <span><i></i>未学 ${current.newCount}</span>
            <span><i class="learning"></i>学习中 ${current.learning}</span>
            <span><i class="mastered"></i>已掌握 ${current.mastered}</span>
          </div>
        </section>

        <section class="card start-card plan-card" aria-labelledby="session-title">
          <div class="plan-card-head">
            <span class="session-label">今日计划</span>
            <span>${new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric" }).format(new Date())}</span>
          </div>
          <h2 id="session-title">今天看多少词？</h2>
          <div class="plan-stepper">
            <button class="plan-step" data-plan-step="-1" aria-label="每日计划减少一个词">−</button>
            <label class="plan-number-field">
              <span class="visually-hidden">每日计划词数</span>
              <input id="daily-target" type="number" min="${MIN_DAILY_TARGET}" max="${MAX_DAILY_TARGET}" value="${plan.target}" inputmode="numeric">
              <span>词</span>
            </label>
            <button class="plan-step" data-plan-step="1" aria-label="每日计划增加一个词">＋</button>
          </div>
          <input class="plan-range" id="daily-target-range" type="range" min="${MIN_DAILY_TARGET}" max="${MAX_DAILY_TARGET}" value="${plan.target}" aria-label="调整每日计划">
          <div class="plan-presets" aria-label="常用计划">
            ${[20, 50, 100, MAX_DAILY_TARGET]
              .map(
                (value) =>
                  `<button data-plan-preset="${value}" aria-pressed="${plan.target === value}">${value === MAX_DAILY_TARGET ? "全部" : value}</button>`,
              )
              .join("")}
          </div>
          <div class="plan-breakdown" aria-live="polite">
            <div><span>到期复习</span><strong id="plan-due">${plan.due}</strong></div>
            <div><span>新词补足</span><strong id="plan-new">${plan.newFill}</strong></div>
            <div><span>今日完成</span><strong id="plan-done">${plan.completed} / ${plan.target}</strong></div>
          </div>
          <button class="button button-primary button-full" id="plan-start" data-action="start-session" data-mode="plan" ${plan.actualTotal ? "" : "disabled"}>
            ${planButtonText(plan)}
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5"></path></svg>
          </button>
          <div class="rule-rows plan-method">
            <div class="rule-row"><strong>到期优先</strong><span id="plan-note-copy">${planNoteText(plan)}</span></div>
            <div class="rule-row"><strong>同轮复记</strong><span>忘记的卡本轮稍后必再出现</span></div>
            <div class="rule-row"><strong>自适应间隔</strong><span>1 天 → 6 天 → 按熟练系数扩展</span></div>
            <div class="rule-row"><strong>策略依据</strong><span>SM-2 间隔 + 10 分钟补记</span></div>
          </div>
        </section>
      </div>

      <div class="lower-grid">
        <section class="card compact-card" aria-labelledby="unit-progress-title">
          <div class="section-title-row">
            <h2 id="unit-progress-title">三个单元</h2>
            <a class="text-link" href="#library">查看词库</a>
          </div>
          <div class="unit-rows">
            ${unitRows()
              .map((unit) => {
                const percent = Math.round((unit.started / unit.total) * 100);
                return `
                  <div class="unit-row">
                    <div class="unit-row-name">
                      <strong>${escapeHTML(unit.name)}</strong>
                      <span>${unit.mastered} 已掌握 · ${unit.started} 已开始</span>
                    </div>
                    <div class="mini-bar" aria-label="${percent}% 已开始"><span style="width:${percent}%"></span></div>
                    <div class="unit-row-value">${unit.started} / ${unit.total}</div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </section>

        <section class="card compact-card" aria-labelledby="learning-title">
          <div class="section-title-row">
            <h2 id="learning-title">${weak.length ? "需要再见一次" : recentMastered.length ? "最近掌握" : "学习提示"}</h2>
            <a class="text-link" href="#review">打开复习</a>
          </div>
          ${
            weak.length
              ? `<div class="word-notes">${weak
                  .map(
                    (item) => `
                      <button class="word-note" data-open-word="${escapeHTML(item.id)}">
                        <span class="word-note-copy"><strong>${escapeHTML(item.word)}</strong><span>${escapeHTML(item.senses[0])}</span></span>
                        <span class="muted small">${wordState(item.word).lapses} 次未熟</span>
                      </button>
                    `,
                  )
                  .join("")}</div>`
              : recentMastered.length
                ? `<div class="word-notes">${recentMastered
                    .map(
                      (item) => `
                        <button class="word-note" data-open-word="${escapeHTML(item.id)}">
                          <span class="word-note-copy"><strong>${escapeHTML(item.word)}</strong><span>${escapeHTML(item.senses[0])}</span></span>
                          ${statusPill("mastered")}
                        </button>
                      `,
                    )
                    .join("")}</div>`
                : `<div class="rule-rows">
                    <div class="rule-row"><strong>还不熟</strong><span>本轮稍后复记，10 分钟后仍会到期</span></div>
                    <div class="rule-row"><strong>第一次记住</strong><span>1 天后复习</span></div>
                    <div class="rule-row"><strong>第二次记住</strong><span>6 天后复习，此后自动扩展</span></div>
                  </div>`
          }
        </section>
      </div>
    `;
  }

  function flashcardMarkup(entry, session) {
    const itemState = wordState(entry.word);
    const total = session.ids.length;
    const done = session.completedWords.size;
    const queueIndex = session.index;
    const queueTotal = session.queue.length;
    const repeatCount = Number(session.repeats[entry.word] || 0);
    const segmentCount = Math.min(20, total);
    const completedSegments = total ? Math.floor((done / total) * segmentCount) : 0;
    return `
      <section class="study-wrap" aria-labelledby="study-title">
        <div class="study-top">
          <h1 id="study-title">学习卡</h1>
          <div class="study-counter num"><strong>计划 ${done} / ${total}</strong><span>本轮第 ${queueIndex + 1} 张</span></div>
        </div>
        <div class="study-progress" aria-label="本轮进度">
          ${Array.from({ length: segmentCount }, (_, dotIndex) => `<span class="${dotIndex < completedSegments ? "done" : dotIndex === completedSegments ? "current" : ""}"></span>`).join("")}
        </div>
        <article class="card flashcard">
          <div class="flashcard-meta">
            <span class="tag tag-accent">Unit ${entry.unit} · ${escapeHTML(entry.unitName)}</span>
            <span class="tag">${entry.reading === "A" ? "短篇" : "长篇"}</span>
            <span class="tag">${entry.group}</span>
            ${repeatCount ? `<span class="tag tag-accent">本轮复记 ${repeatCount}</span>` : ""}
            ${statusPill(itemState.status)}
          </div>
          <div class="word-stage ${ui.revealed ? "is-revealed" : ""}">
            <p class="word-display">${escapeHTML(entry.word)}</p>
            ${phoneticsMarkup(entry)}
            <p class="word-pos">${escapeHTML(entry.pos)}</p>
            ${ui.revealed ? "" : `<p class="recall-copy">先回忆中文含义，再展开词形与教材语境。</p>`}
          </div>
          ${
            ui.revealed
              ? `
                <div class="reveal-area">
                  <div class="detail-grid">
                    <div>
                      <div class="detail-label">中文释义</div>
                      <div class="senses">
                        ${entry.senses.map((sense, senseIndex) => `<div class="sense-row"><span class="sense-index num">${senseIndex + 1}</span><span class="sense-text">${escapeHTML(sense)}</span></div>`).join("")}
                      </div>
                    </div>
                    <div>
                      <div class="detail-label">基本变形</div>
                      <div class="form-list">${entry.forms.map((form) => `<span class="form-chip">${escapeHTML(form)}</span>`).join("")}</div>
                    </div>
                  </div>
                  <div class="example-box">
                    <div class="detail-label">教材例句</div>
                    <blockquote>${highlightExample(entry)}</blockquote>
                    <p class="example-translation">${escapeHTML(entry.translation)}</p>
                    <p class="example-source">${escapeHTML(entry.sourceLabel)} · 依据教材原文整理</p>
                  </div>
                  <div class="rate-row">
                    <button class="button button-secondary" data-action="rate" data-rating="again"><span class="key-hint">1</span>还不熟，本轮复记</button>
                    <button class="button button-primary" data-action="rate" data-rating="known"><span class="key-hint">2</span>认识了</button>
                  </div>
                </div>
              `
              : `
                <div class="flashcard-actions">
                  <button class="button button-ghost" data-action="skip-card">跳过</button>
                  <button class="button button-primary" data-action="reveal"><span class="key-hint">Space</span>查看释义</button>
                </div>
              `
          }
        </article>
        <div class="study-info-band" aria-label="本轮信息">
          <div><span>今日计划</span><strong class="num">${total} 词</strong></div>
          <div><span>计划完成</span><strong class="num">${done} / ${total}</strong></div>
          <div><span>队列剩余</span><strong class="num">${Math.max(0, queueTotal - queueIndex)} 张</strong></div>
        </div>
        <div class="study-footnote">
          <p>显示英美音标，不播放发音；计划可在主页随时调整，例句以教材语境为准。</p>
          <button class="text-link" data-action="exit-study">退出本轮</button>
        </div>
      </section>
    `;
  }

  function renderStudy() {
    if (!ui.session) {
      startSession({ mode: "plan", navigate: false });
      if (!ui.session) {
        return `<div class="empty-state">今日计划已完成，当前没有需要学习的词。</div>`;
      }
    }
    const entry = activeEntry();
    if (!entry) {
      const known = ui.session.results.filter((result) => result.rating === "known").length;
      const repeats = Math.max(0, ui.session.results.length - ui.session.completedWords.size);
      return `
        <section class="study-wrap">
          <div class="card completion-card">
            <h1>本轮完成</h1>
            <h2>计划覆盖 ${ui.session.completedWords.size} 个词，共判断 ${ui.session.results.length} 次。</h2>
            <p>认识了 ${known} 次，暂不熟 ${ui.session.results.length - known} 次，其中同轮复记 ${repeats} 次。忘记的卡会在 10 分钟后继续到期。</p>
            <div class="completion-actions">
              <a class="button button-primary" href="#home">回到今日学习</a>
              <button class="button button-secondary" data-action="start-session" data-mode="plan">再来一轮</button>
              <a class="button button-ghost" href="#stats">查看学习记录</a>
            </div>
          </div>
        </section>
      `;
    }
    return flashcardMarkup(entry, ui.session);
  }

  function filteredWords() {
    const search = ui.search.trim().toLowerCase();
    return data.filter((item) => {
      const itemState = wordState(item.word);
      const matchesSearch =
        !search ||
        item.word.toLowerCase().includes(search) ||
        [...(item.phonetics?.uk || []), ...(item.phonetics?.us || [])].join(" ").toLowerCase().includes(search) ||
        item.senses.join(" ").includes(search) ||
        item.translation.includes(search);
      const matchesUnit = ui.unit === "all" || item.unit === Number(ui.unit);
      const matchesReading = ui.reading === "all" || item.reading === ui.reading;
      const matchesStatus =
        ui.filter === "all" ||
        (ui.filter === "due" ? isDue(item) : itemState.status === ui.filter);
      return matchesSearch && matchesUnit && matchesReading && matchesStatus;
    });
  }

  function wordRowsMarkup(items) {
    if (!items.length) {
      return `<div class="empty-state">没有符合当前筛选条件的词。换一个状态或清空搜索试试。</div>`;
    }
    return `
      <div class="word-table" role="list">
        <div class="table-head" aria-hidden="true">
          <span>单词</span><span>中文释义</span><span>来源</span><span>状态</span>
        </div>
        ${items
          .map((item) => {
            const itemState = wordState(item.word);
            return `
              <button class="word-row" role="listitem" data-open-word="${escapeHTML(item.id)}">
                <span class="word-main word-main-library">
                  <strong>${escapeHTML(item.word)}</strong>
                  <span class="word-library-subline">${phoneticsMarkup(item, { compact: true })}<span>${escapeHTML(item.pos)}</span></span>
                </span>
                <span class="word-senses">${escapeHTML(item.senses.join("；"))}</span>
                <span class="word-meta">Unit ${item.unit} · ${entryReadingLabel(item)} · ${item.group}</span>
                ${statusPill(itemState.status)}
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function entryReadingLabel(entry) {
    return entry.reading === "A" ? "短篇" : "长篇";
  }

  function renderLibrary() {
    const items = filteredWords();
    return `
      <section class="page-head">
        <div class="page-head-copy">
          <h1>全词库</h1>
          <p class="page-subtitle">覆盖 Unit 1、Unit 3、Unit 6 的全部 AWL 与 Off-list 核心词。</p>
        </div>
        <button class="button button-secondary" data-action="random-word">随机一张</button>
      </section>

      <div class="library-toolbar">
        <label class="search-box">
          <span class="visually-hidden">搜索单词或中文释义</span>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"></circle><path d="m13 13 4 4"></path></svg>
          <input id="word-search" type="search" placeholder="搜索单词、释义或例句翻译" value="${escapeHTML(ui.search)}" autocomplete="off">
        </label>
        <select class="select-control" id="unit-filter" aria-label="按单元筛选">
          <option value="all" ${ui.unit === "all" ? "selected" : ""}>全部单元</option>
          <option value="1" ${ui.unit === "1" ? "selected" : ""}>Unit 1 Brands</option>
          <option value="3" ${ui.unit === "3" ? "selected" : ""}>Unit 3 Competition</option>
          <option value="6" ${ui.unit === "6" ? "selected" : ""}>Unit 6 Globalization</option>
        </select>
        <select class="select-control" id="reading-filter" aria-label="按阅读类型筛选">
          <option value="all" ${ui.reading === "all" ? "selected" : ""}>短篇 + 长篇</option>
          <option value="A" ${ui.reading === "A" ? "selected" : ""}>短篇阅读</option>
          <option value="B" ${ui.reading === "B" ? "selected" : ""}>长篇阅读</option>
        </select>
      </div>

      <div class="filter-row">
        <div class="segmented" aria-label="按学习状态筛选">
          ${[
            ["all", "全部"],
            ["new", "未学"],
            ["learning", "学习中"],
            ["mastered", "已掌握"],
            ["due", "到期"],
          ]
            .map(([value, label]) => `<button data-filter="${value}" aria-pressed="${ui.filter === value}">${label}</button>`)
            .join("")}
        </div>
        <span class="result-count" id="result-count">${items.length} 个词</span>
      </div>
      <div id="library-results">${wordRowsMarkup(items)}</div>
    `;
  }

  function renderReview() {
    const due = data
      .filter((item) => isDue(item))
      .sort((a, b) => wordState(a.word).dueAt - wordState(b.word).dueAt);
    const upcoming = data
      .filter((item) => {
        const itemState = wordState(item.word);
        return itemState.status !== "new" && !isDue(item);
      })
      .sort((a, b) => wordState(a.word).dueAt - wordState(b.word).dueAt)
      .slice(0, 8);
    const freshSuggestions = data.filter((item) => wordState(item.word).status === "new").slice(0, 3);

    return `
      <section class="page-head">
        <div class="page-head-copy">
          <h1>复习队列</h1>
          <p class="page-subtitle">到期词优先；忘记的词本轮稍后必再出现，并保留 10 分钟后的补救复习。</p>
        </div>
        ${due.length ? `<button class="button button-primary" data-action="start-session" data-size="${due.length}" data-mode="review">复习 ${due.length} 个词</button>` : ""}
      </section>

      <section class="card">
        <div class="card-head" style="padding:20px 18px 8px;margin:0">
          <div><h2>现在到期</h2><p>按到期时间排序</p></div>
          <div class="progress-count"><strong>${due.length}</strong><span>个</span></div>
        </div>
        ${
          due.length
            ? `<div class="review-rows">${due
                .map(
                  (item) => `
                    <div class="review-row">
                      <button class="review-word" data-open-word="${escapeHTML(item.id)}">
                        <strong>${escapeHTML(item.word)}</strong>
                        ${phoneticsMarkup(item, { compact: true })}
                        <span>Unit ${item.unit} · ${item.group}</span>
                      </button>
                      <span class="word-senses">${escapeHTML(item.senses.join("；"))}</span>
                      <span class="review-time">${statusLabel(wordState(item.word).status)} · ${dueLabel(item)}</span>
                      <div class="review-action"><button class="button button-secondary" data-review-one="${escapeHTML(item.id)}">复习</button></div>
                    </div>
                  `,
                )
                .join("")}</div>`
            : `<div class="empty-state">现在没有到期词。可以先学习新词，或抽查已经掌握的词。</div>`
        }
      </section>

      <section class="card compact-card section-gap" aria-labelledby="upcoming-title">
        <div class="section-title-row"><h2 id="upcoming-title">接下来到期</h2><span class="result-count">${upcoming.length ? `${upcoming.length} 个已安排` : "暂无安排"}</span></div>
        ${
          upcoming.length
            ? `<div class="word-notes">${upcoming
                .map(
                  (item) => `
                    <button class="word-note" data-open-word="${escapeHTML(item.id)}">
                      <span class="word-note-copy"><strong>${escapeHTML(item.word)}</strong><span>${escapeHTML(item.senses[0])}</span></span>
                      <span class="muted small">${dueLabel(item)}</span>
                    </button>
                  `,
                )
                .join("")}</div>`
            : `<p class="muted">开始第一轮后，这里会显示下一批复习时间。</p>`
        }
      </section>
      ${
        due.length
          ? ""
          : `
            <div class="lower-grid">
              <section class="card compact-card" aria-labelledby="review-rhythm-title">
                <div class="section-title-row"><h2 id="review-rhythm-title">复习节奏</h2></div>
                <div class="rule-rows">
                  <div class="rule-row"><strong>还不熟</strong><span>本轮稍后复记，10 分钟后仍会到期</span></div>
                  <div class="rule-row"><strong>第 1 次记住</strong><span>1 天后复习</span></div>
                  <div class="rule-row"><strong>第 2 次记住</strong><span>6 天后复习，之后自动扩展</span></div>
                </div>
              </section>
              <section class="card compact-card" aria-labelledby="review-new-title">
                <div class="section-title-row">
                  <h2 id="review-new-title">可以先学</h2>
                  <button class="text-link" data-action="start-session" data-mode="plan">开始今日计划</button>
                </div>
                <div class="word-notes">
                  ${freshSuggestions
                    .map(
                      (item) => `
                        <button class="word-note" data-open-word="${escapeHTML(item.id)}">
                          <span class="word-note-copy"><strong>${escapeHTML(item.word)}</strong><span>${escapeHTML(item.senses[0])}</span></span>
                          <span class="muted small">Unit ${item.unit}</span>
                        </button>
                      `,
                    )
                    .join("")}
                </div>
              </section>
            </div>
          `
      }
    `;
  }

  function renderStats() {
    const current = counts();
    const recent = state.history.slice(-7).reverse();
    const historyCount = state.history.length;
    return `
      <section class="page-head">
        <div class="page-head-copy">
          <h1>学习记录</h1>
          <p class="page-subtitle">记录只保存在当前浏览器，不上传，也不需要账号。</p>
        </div>
      </section>

      <section class="metric-band" aria-label="学习概览">
        <div class="metric"><span>词汇覆盖</span><strong class="num">${current.total}</strong><small>全部考试词</small></div>
        <div class="metric"><span>已掌握</span><strong class="num">${current.mastered}</strong><small>${Math.round((current.mastered / current.total) * 100)}% 完成</small></div>
        <div class="metric"><span>学习中</span><strong class="num">${current.learning}</strong><small>${current.newCount} 个尚未开始</small></div>
        <div class="metric"><span>累计判词</span><strong class="num">${historyCount}</strong><small>现在到期 ${current.due} 个</small></div>
      </section>

      <div class="stats-grid">
        <section class="card stats-panel" aria-labelledby="stats-progress-title">
          <div class="card-head">
            <div><h2 id="stats-progress-title">词格覆盖</h2><p>151 个词逐一对应</p></div>
            <div class="progress-count"><strong>${current.mastered}</strong><span>/ ${current.total}</span></div>
          </div>
          <div class="word-map">
            ${data
              .map((item) => {
                const itemState = wordState(item.word);
                return `<button class="word-cell" data-status="${itemState.status}" data-open-word="${escapeHTML(item.id)}" title="${escapeHTML(item.word)} · ${statusLabel(itemState.status)}" aria-label="${escapeHTML(item.word)}，${statusLabel(itemState.status)}"></button>`;
              })
              .join("")}
          </div>
          <div class="legend">
            <span><i></i>未学</span><span><i class="learning"></i>学习中</span><span><i class="mastered"></i>已掌握</span>
          </div>
        </section>

        <section class="card stats-panel" aria-labelledby="unit-stats-title">
          <div class="card-head">
            <div><h2 id="unit-stats-title">单元分布</h2><p>按已开始词数计算</p></div>
          </div>
          <div class="unit-rows">
            ${unitRows()
              .map((unit) => {
                const percent = Math.round((unit.started / unit.total) * 100);
                return `
                  <div class="unit-row">
                    <div class="unit-row-name"><strong>Unit ${unit.unit}</strong><span>${escapeHTML(unit.name.split(" ").slice(2).join(" "))}</span></div>
                    <div class="mini-bar"><span style="width:${percent}%"></span></div>
                    <div class="unit-row-value">${unit.mastered} / ${unit.total}</div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </section>
      </div>

      <section class="card compact-card section-gap" aria-labelledby="recent-title">
        <div class="section-title-row"><h2 id="recent-title">最近学习</h2><span class="result-count">${historyCount} 次判断</span></div>
        ${
          recent.length
            ? `<div class="recent-rows">${recent
                .map((item) => {
                  const entry = byWord.get(item.word);
                  const rating = item.rating === "known" ? "认识了" : "还不熟";
                  return `
                    <div class="recent-row">
                      <button class="word-main text-link" data-open-word="${escapeHTML(entry?.id || "")}">
                        <strong>${escapeHTML(item.word)}</strong><span>${rating}</span>
                      </button>
                      <span>${formatDateTime(item.at)}</span>
                    </div>
                  `;
                })
                .join("")}</div>`
            : `<div class="empty-state">还没有学习记录。完成第一轮后，这里会显示每次判断。</div>`
        }
      </section>

      <div class="danger-zone">
        <h2>账号同步</h2>
        <div class="sync-panel">
          <label class="sync-field" for="sync-account">
            <span>账号</span>
            <input id="sync-account" type="text" value="${escapeHTML(state.sync.account || SYNC_ACCOUNT)}" autocomplete="username">
          </label>
          <p>免密同步，只允许账号 <strong>${SYNC_ACCOUNT}</strong>。手机和电脑登录同一账号后会合并进度。</p>
          <div class="backup-actions">
            <button class="button button-primary" data-action="enable-sync">登录并同步</button>
            <button class="button button-secondary" data-action="sync-now" ${state.sync.enabled ? "" : "disabled"}>立即同步</button>
            <button class="button button-ghost" data-action="disable-sync" ${state.sync.enabled ? "" : "disabled"}>关闭自动同步</button>
          </div>
          <p class="sync-status" id="sync-status">
            ${
              state.sync.enabled
                ? `自动同步已开启${state.sync.lastSyncedAt ? ` · 上次 ${formatDateTime(state.sync.lastSyncedAt)}` : ""}`
                : "自动同步已关闭，当前只保存在本机。"
            }
          </p>
        </div>
        <h2>本机备份</h2>
        <p>本地地址、局域网地址和 GitHub Pages 会被浏览器视为不同网站，学习进度不会自动共享。可在旧地址导出，再到新地址导入。</p>
        <div class="backup-actions">
          <button class="button button-secondary" data-action="export-backup">下载备份文件</button>
          <button class="button button-secondary" data-action="show-transfer">生成迁移码</button>
          <label class="button button-secondary backup-file">
            导入备份文件
            <input id="import-backup" type="file" accept="application/json,.json" hidden>
          </label>
        </div>
        <div class="transfer-box" id="transfer-box" hidden>
          <label for="transfer-code">迁移码</label>
          <textarea id="transfer-code" readonly rows="5" placeholder="旧地址生成迁移码后，复制到这里并点击导入。"></textarea>
          <div class="backup-actions">
            <button class="button button-primary" data-action="import-transfer">导入这段迁移码</button>
            <button class="button button-secondary" data-action="copy-transfer">复制迁移码</button>
          </div>
        </div>
        <p class="backup-status" id="backup-status" role="status" aria-live="polite"></p>
        <button class="button button-secondary danger-button" data-action="open-reset">清空学习记录</button>
      </div>
    `;
  }

  function renderDetail(entry) {
    const itemState = wordState(entry.word);
    const index = data.findIndex((item) => item.id === entry.id);
    const previous = data[(index - 1 + data.length) % data.length];
    const next = data[(index + 1) % data.length];
    return `
      <button class="back-link" data-action="back">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 5-5 5 5 5"></path></svg>
        返回
      </button>
      <section class="page-head">
        <div class="page-head-copy">
          <h1>词条</h1>
          <p class="page-subtitle">释义、词形与教材语境集中在一页。</p>
        </div>
      </section>
      <div class="detail-layout">
        <article class="card detail-main">
          <div class="flashcard-meta">
            <span class="tag tag-accent">Unit ${entry.unit} · ${escapeHTML(entry.unitName)}</span>
            <span class="tag">${entryReadingLabel(entry)}</span>
            <span class="tag">${entry.group}</span>
          </div>
          <p class="detail-word">${escapeHTML(entry.word)}</p>
          ${phoneticsMarkup(entry)}
          <p class="detail-pos">${escapeHTML(entry.pos)}</p>
          <div class="detail-grid">
            <div>
              <div class="detail-label">中文释义</div>
              <div class="senses">
                ${entry.senses.map((sense, senseIndex) => `<div class="sense-row"><span class="sense-index num">${senseIndex + 1}</span><span class="sense-text">${escapeHTML(sense)}</span></div>`).join("")}
              </div>
            </div>
            <div>
              <div class="detail-label">基本变形</div>
              <div class="form-list">${entry.forms.map((form) => `<span class="form-chip">${escapeHTML(form)}</span>`).join("")}</div>
            </div>
          </div>
          <div class="example-box">
            <div class="detail-label">教材例句</div>
            <blockquote>${highlightExample(entry)}</blockquote>
            <p class="example-translation">${escapeHTML(entry.translation)}</p>
            <p class="example-source">${escapeHTML(entry.sourceLabel)} · 依据教材原文整理</p>
          </div>
          <div class="detail-actions">
            <button class="button button-primary" data-review-one="${escapeHTML(entry.id)}">单独学习这张</button>
            <button class="button button-secondary" data-open-word="${escapeHTML(previous.id)}">上一个</button>
            <button class="button button-secondary" data-open-word="${escapeHTML(next.id)}">下一个</button>
          </div>
        </article>
        <aside class="detail-side">
          <section class="card detail-side-card">
            <h2>学习状态</h2>
            <div class="meta-list">
              <div class="meta-item"><span>当前</span><strong>${statusLabel(itemState.status)}</strong></div>
              <div class="meta-item"><span>复习安排</span><strong>${dueLabel(entry)}</strong></div>
              <div class="meta-item"><span>连续记住 / 熟练系数</span><strong>${itemState.repetitions} 次 / ${Number(itemState.ease).toFixed(2)}</strong></div>
              <div class="meta-item"><span>最近学习</span><strong>${formatDateTime(itemState.lastSeen)}</strong></div>
            </div>
            <div class="detail-actions">
              ${itemState.status !== "mastered" ? `<button class="button button-primary" data-action="set-status" data-set-status="mastered" data-word-id="${escapeHTML(entry.id)}">标为已掌握</button>` : ""}
              ${itemState.status !== "learning" ? `<button class="button button-secondary" data-action="set-status" data-set-status="learning" data-word-id="${escapeHTML(entry.id)}">标为学习中</button>` : ""}
            </div>
          </section>
          <section class="card detail-side-card">
            <h2>学习边界</h2>
            <div class="rule-rows">
              <div class="rule-row"><strong>词表</strong><span>三个课程单元 · AWL + Off-list</span></div>
              <div class="rule-row"><strong>排除</strong><span>HIGHLIGHTED 与 Innovation</span></div>
              <div class="rule-row"><strong>模式</strong><span>无听力、发音或音频</span></div>
              <div class="rule-row"><strong>保存</strong><span>仅在当前浏览器本地保存</span></div>
              <div class="rule-row"><strong>计划</strong><span>每日词数可在主页自由调整</span></div>
            </div>
          </section>
          <section class="card detail-side-card">
            <h2>复习节奏</h2>
            <div class="rule-rows">
              <div class="rule-row"><strong>还不熟</strong><span>本轮复记 · 10 分钟</span></div>
              <div class="rule-row"><strong>第 1 次记住</strong><span>1 天后</span></div>
              <div class="rule-row"><strong>第 2 次记住</strong><span>6 天后</span></div>
              <div class="rule-row"><strong>之后</strong><span>间隔 × 1.3–2.5</span></div>
              <div class="rule-row"><strong>抽查</strong><span>随时从词库重看</span></div>
            </div>
          </section>
        </aside>
      </div>
    `;
  }

  function currentRoute() {
    const raw = location.hash.replace(/^#/, "") || "home";
    if (raw.startsWith("word/")) return { route: "word", id: decodeURIComponent(raw.slice(5)) };
    if (raw === "study") return { route: "study" };
    return { route: navRoutes.has(raw) ? raw : "home" };
  }

  function render() {
    if (!data.length) {
      main.innerHTML = `<div class="empty-state">词库没有加载成功。请重新打开应用。</div>`;
      return;
    }
    const routeInfo = currentRoute();
    ui.route = routeInfo.route;
    if (routeInfo.route === "home") main.innerHTML = renderHome();
    if (routeInfo.route === "study") main.innerHTML = renderStudy();
    if (routeInfo.route === "library") main.innerHTML = renderLibrary();
    if (routeInfo.route === "review") main.innerHTML = renderReview();
    if (routeInfo.route === "stats") main.innerHTML = renderStats();
    if (routeInfo.route === "word") {
      const entry = byId.get(routeInfo.id);
      main.innerHTML = entry ? renderDetail(entry) : `<div class="empty-state">找不到这个单词。</div>`;
    }
    updateChrome();
    document.title =
      routeInfo.route === "word" && byId.get(routeInfo.id)
        ? `${byId.get(routeInfo.id).word} · 英语单词记忆`
        : `${navTitle(routeInfo.route)} · 英语单词记忆`;
    window.scrollTo({ top: 0, behavior: "auto" });
    main.focus({ preventScroll: true });
  }

  function navTitle(route) {
    return {
      home: "今日学习",
      study: "学习卡",
      library: "全词库",
      review: "复习队列",
      stats: "学习记录",
      word: "词条",
    }[route] || "今日学习";
  }

  function rateActive(rating) {
    const entry = activeEntry();
    if (!entry || !ui.revealed) return;
    const itemState = ensureWordState(entry.word);
    const now = Date.now();
    itemState.lastSeen = now;
    itemState.firstSeen ||= now;
    itemState.reviews += 1;
    if (rating === "again") itemState.lapses += 1;
    const scheduled = scheduleSM2(itemState, rating, now);
    itemState.streak = itemState.repetitions;

    state.words[entry.word] = itemState;
    state.history.push({ word: entry.word, rating, at: now });
    ui.session.results.push({ word: entry.word, rating, at: now });
    ui.session.completedWords.add(entry.word);

    if (scheduled.requeue) {
      const repeats = Number(ui.session.repeats[entry.word] || 0);
      if (repeats < 3) {
        const insertAt = Math.min(ui.session.queue.length, ui.session.index + 6);
        ui.session.queue.splice(insertAt, 0, entry.id);
        ui.session.repeats[entry.word] = repeats + 1;
      }
    }

    saveState();
    ui.session.index += 1;
    ui.revealed = false;
    render();
  }

  function setWordStatus(id, status) {
    const entry = byId.get(id);
    if (!entry) return;
    const target = ensureWordState(entry.word);
    const now = Date.now();
    target.status = status;
    target.firstSeen ||= now;
    target.lastSeen = now;
    target.reviews += 1;
    if (status === "mastered") {
      target.repetitions = Math.max(2, Number(target.repetitions || 0));
      target.intervalDays = Math.max(6, Number(target.intervalDays || 0));
      target.streak = target.repetitions;
      target.learningRound = 0;
      target.dueAt = now + target.intervalDays * DAY;
    } else {
      target.repetitions = 0;
      target.intervalDays = 0;
      target.streak = 0;
      target.learningRound = Number(target.learningRound || 0) + 1;
      target.dueAt = now + TEN_MINUTES;
    }
    state.words[entry.word] = target;
    saveState();
    showToast(status === "mastered" ? "已标为掌握" : "已放入学习中");
    render();
  }

  function updateLibraryResults() {
    const items = filteredWords();
    const container = document.querySelector("#library-results");
    const count = document.querySelector("#result-count");
    if (container) container.innerHTML = wordRowsMarkup(items);
    if (count) count.textContent = `${items.length} 个词`;
  }

  function updatePlanDom() {
    const plan = planSnapshot();
    const numberInput = document.querySelector("#daily-target");
    const rangeInput = document.querySelector("#daily-target-range");
    const planDue = document.querySelector("#plan-due");
    const planNew = document.querySelector("#plan-new");
    const planDone = document.querySelector("#plan-done");
    const planStart = document.querySelector("#plan-start");
    const planNote = document.querySelector("#plan-note-copy");
    const subtitle = document.querySelector("#home-plan-subtitle");
    if (numberInput) numberInput.value = String(plan.target);
    if (rangeInput) rangeInput.value = String(plan.target);
    if (planDue) planDue.textContent = String(plan.due);
    if (planNew) planNew.textContent = String(plan.newFill);
    if (planDone) planDone.textContent = `${plan.completed} / ${plan.target}`;
    if (planStart) {
      planStart.disabled = plan.actualTotal === 0;
      planStart.innerHTML = `${planButtonText(plan)}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5"></path></svg>`;
    }
    if (planNote) planNote.textContent = planNoteText(plan);
    if (subtitle) subtitle.textContent = planStatusText(plan);
    document.querySelectorAll("[data-plan-preset]").forEach((button) => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.planPreset) === plan.target));
    });
  }

  function setDailyTarget(value, { rerender = false } = {}) {
    state.plan.dailyTarget = clampDailyTarget(value);
    state.plan.updatedAt = Date.now();
    saveState();
    if (rerender) render();
    else updatePlanDom();
  }

  document.addEventListener("click", (event) => {
    const openWord = event.target.closest("[data-open-word]");
    if (openWord) {
      const id = openWord.dataset.openWord;
      if (id) location.hash = `#word/${encodeURIComponent(id)}`;
      return;
    }

    const reviewOne = event.target.closest("[data-review-one]");
    if (reviewOne) {
      startSession({ ids: [reviewOne.dataset.reviewOne], mode: "review" });
      return;
    }

    const filterButton = event.target.closest("[data-filter]");
    if (filterButton) {
      ui.filter = filterButton.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button === filterButton));
      });
      updateLibraryResults();
      return;
    }

    const planStep = event.target.closest("[data-plan-step]");
    if (planStep) {
      setDailyTarget(state.plan.dailyTarget + Number(planStep.dataset.planStep), { rerender: true });
      return;
    }

    const planPreset = event.target.closest("[data-plan-preset]");
    if (planPreset) {
      setDailyTarget(planPreset.dataset.planPreset, { rerender: true });
      return;
    }

    const start = event.target.closest("[data-action='start-session']");
    if (start) {
      startSession({
        size: start.dataset.size,
        mode: start.dataset.mode || "mixed",
      });
      return;
    }

    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "reveal") {
      ui.revealed = true;
      render();
      return;
    }
    if (action === "skip-card") {
      if (!ui.session) return;
      const [skipped] = ui.session.queue.splice(ui.session.index, 1);
      if (skipped) ui.session.queue.push(skipped);
      ui.revealed = false;
      render();
      return;
    }
    if (action === "exit-study") {
      ui.session = null;
      ui.revealed = false;
      location.hash = "#home";
      return;
    }
    if (action === "rate") {
      rateActive(event.target.closest("[data-rating]")?.dataset.rating);
      return;
    }
    if (action === "back") {
      if (history.length > 1) history.back();
      else location.hash = "#library";
      return;
    }
    if (action === "random-word") {
      const random = data[Math.floor(Math.random() * data.length)];
      location.hash = `#word/${encodeURIComponent(random.id)}`;
      return;
    }
    if (action === "set-status") {
      setWordStatus(event.target.closest("[data-word-id]")?.dataset.wordId, event.target.closest("[data-set-status]")?.dataset.setStatus);
      return;
    }
    if (action === "export-backup") {
      exportBackupFile();
      return;
    }
    if (action === "enable-sync") {
      enableSyncAccount(document.querySelector("#sync-account")?.value);
      return;
    }
    if (action === "sync-now") {
      syncNow();
      return;
    }
    if (action === "disable-sync") {
      disableSyncAccount();
      return;
    }
    if (action === "show-transfer") {
      showTransferCode();
      return;
    }
    if (action === "copy-transfer") {
      copyTransferCode();
      return;
    }
    if (action === "import-transfer") {
      importTransferCode();
      return;
    }
    if (action === "open-reset") {
      confirmDialog.showModal();
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "word-search") {
      ui.search = event.target.value;
      updateLibraryResults();
    }
    if (event.target.id === "daily-target-range") {
      setDailyTarget(event.target.value);
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "unit-filter") {
      ui.unit = event.target.value;
      updateLibraryResults();
    }
    if (event.target.id === "reading-filter") {
      ui.reading = event.target.value;
      updateLibraryResults();
    }
    if (event.target.id === "daily-target") {
      setDailyTarget(event.target.value, { rerender: true });
    }
    if (event.target.id === "import-backup" && event.target.files?.[0]) {
      importBackupFile(event.target.files[0]);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (confirmDialog.open) return;
    if (event.target.matches("input, select, textarea, button, a")) return;
    if (ui.route !== "study" || !ui.session) return;
    if (event.code === "Space" && !ui.revealed) {
      event.preventDefault();
      ui.revealed = true;
      render();
    } else if (ui.revealed && event.key === "1") {
      event.preventDefault();
      rateActive("again");
    } else if (ui.revealed && event.key === "2") {
      event.preventDefault();
      rateActive("known");
    }
  });

  document.querySelector("#confirm-action").addEventListener("click", () => {
    state = defaultState();
    saveState();
    ui.session = null;
    ui.revealed = false;
    showToast("学习记录已清空");
    render();
  });

  window.addEventListener("hashchange", () => {
    ui.revealed = false;
    render();
  });

  const uniqueCount = new Set(data.map((item) => item.word)).size;
  console.assert(data.length === 151, `词库应为 151 项，实际 ${data.length}`);
  console.assert(uniqueCount === 151, `词库应无重复，实际唯一项 ${uniqueCount}`);

  if (!runLocalBackupBridge() && !consumeIncomingBackupBridge()) {
    render();
  }

  if (state.sync?.enabled) {
    window.setTimeout(() => syncNow({ silent: true }), 500);
    window.setInterval(() => {
      if (document.visibilityState === "visible") syncNow({ silent: true });
    }, SYNC_INTERVAL);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncNow({ silent: true });
    });
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {
        // 直接打开本地文件时没有 service worker，不影响使用。
      });
    });
  }
})();
