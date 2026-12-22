/*
 * storage.js
 * Handles all data saving, loading, daily log reset, and JSON backup/restore
 * using the browser's localStorage.
 */

(function () {
  const STORAGE_KEY = "interntrack_v1";
  const START_DATE = "2027-01-01";

  // Returns today's date as "YYYY-MM-DD" in the user's local timezone.
  function getTodayKey() {
    return formatDateKey(new Date());
  }

  // Returns the date the app opens on: 1 Jan 2027 until that date arrives, then real today.
  function getInitialSelectedDate() {
    const today = getTodayKey();
    return today < START_DATE ? START_DATE : today;
  }

  function isBeforeStartDate(dateKey) {
    return Boolean(dateKey && dateKey < START_DATE);
  }

  function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // Safely creates a Date object from a "YYYY-MM-DD" string without UTC shift.
  function parseDateKey(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function shiftDateKey(dateKey, days) {
    const date = parseDateKey(dateKey);
    date.setDate(date.getDate() + days);
    return formatDateKey(date);
  }

  function createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  // Deep-copies a list of simple objects so days never share references.
  function cloneList(list) {
    return Array.isArray(list) ? list.map((item) => ({ ...item })) : [];
  }

  const DEFAULT_STUDY_TASKS = [
    { id: "t_java", title: "Java + DSA", duration: "1 hour — solve 2 problems, one easy and one medium" },
    { id: "t_js", title: "JavaScript / Web", duration: "1 hour — build or improve one small feature, then push to GitHub" },
    { id: "t_cs", title: "CS fundamentals", duration: "30 minutes — DBMS, OS, networks or OOP, one topic a day" },
    { id: "t_ai", title: "AI learning", duration: "30 minutes — prompting, Python, APIs, following the monthly plan" },
    { id: "t_comm", title: "Communication", duration: "15 minutes — explain yesterday's code out loud or write a short LinkedIn post" },
    { id: "t_git", title: "GitHub push", duration: "commit today's work with a clear message" }
  ];

  // Default starter data for a 2nd-year B.Tech CSE student targeting SDE (2027 intern, 2029 placements).
  function getDefaultData() {
    return {
      version: 3,
      settings: {
        theme: "light"
      },
      // Template used ONLY when starting a brand-new day.
      routineTemplate: [
        { id: "r_wake", start: "06:30", end: "07:30", label: "Wake-up & Freshen Up", category: "wake" },
        { id: "r_college", start: "09:00", end: "15:00", label: "College Classes", category: "college" },
        { id: "r_rest1", start: "15:00", end: "16:30", label: "Lunch & Rest", category: "rest" },
        { id: "r_coaching", start: "16:30", end: "18:30", label: "Coaching / Lab Prep", category: "coaching" },
        { id: "r_study", start: "19:30", end: "22:00", label: "Self Study & Coding", category: "study" },
        { id: "r_rest2", start: "22:00", end: "23:00", label: "Dinner & Wind Down", category: "rest" },
        { id: "r_sleep", start: "23:00", end: "06:30", label: "Sleep", category: "sleep" }
      ],
      studyTasks: cloneList(DEFAULT_STUDY_TASKS),
      // Only days you actually use are saved here.
      // Each saved day keeps its own routine, tasks, routineDone, and tasksDone.
      dailyLogs: {},
      javaChallenge: {},
      internships: []
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = getDefaultData();
        saveData(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const normalized = normalizeData(parsed);
      if ((Number(parsed && parsed.version) || 1) < 3) {
        saveData(normalized);
      }
      return normalized;
    } catch (err) {
      console.warn("Could not read saved data; using defaults.", err);
      const fresh = getDefaultData();
      saveData(fresh);
      return fresh;
    }
  }

  function normalizeData(data) {
    const defaults = getDefaultData();
    if (!data || typeof data !== "object") return defaults;

    const oldVersion = Number(data.version) || 1;
    const oldRoutineTemplate = Array.isArray(data.routineTemplate)
      ? data.routineTemplate.filter((item) => item && item.id && item.label).map((item) => ({ ...item }))
      : defaults.routineTemplate;
    const oldStudyTasks = Array.isArray(data.studyTasks)
      ? data.studyTasks.filter((item) => item && item.id && item.title).map((item) => ({ ...item }))
      : cloneList(DEFAULT_STUDY_TASKS);

    const clean = {
      version: 3,
      settings: {
        theme: data.settings && data.settings.theme === "dark" ? "dark" : "light"
      },
      routineTemplate: oldRoutineTemplate,
      // Upgrade the default template for NEW days only when coming from v1/v2.
      // Once saved at v3, your own edits to the template are always kept.
      studyTasks: oldVersion < 3 ? cloneList(DEFAULT_STUDY_TASKS) : oldStudyTasks,
      dailyLogs: {},
      javaChallenge: data.javaChallenge && typeof data.javaChallenge === "object" ? data.javaChallenge : {},
      internships: Array.isArray(data.internships) ? data.internships : []
    };

    // Keep all saved days untouched with their own routine & tasks lists.
    if (data.dailyLogs && typeof data.dailyLogs === "object") {
      Object.keys(data.dailyLogs).forEach((dateKey) => {
        const rawLog = data.dailyLogs[dateKey];
        if (!rawLog || typeof rawLog !== "object") return;
        const routineDone = rawLog.routineDone && typeof rawLog.routineDone === "object" ? { ...rawLog.routineDone } : {};
        const tasksDone = rawLog.tasksDone && typeof rawLog.tasksDone === "object" ? { ...rawLog.tasksDone } : {};
        const hasOwnRoutine = Array.isArray(rawLog.routine);
        const hasOwnTasks = Array.isArray(rawLog.tasks);
        const hasTicks = Object.keys(routineDone).length > 0 || Object.keys(tasksDone).length > 0;

        // Drop completely empty legacy logs (no own lists and no ticks) so unused days don't show 0.
        if (!hasOwnRoutine && !hasOwnTasks && !hasTicks) return;

        clean.dailyLogs[dateKey] = {
          routine: hasOwnRoutine
            ? rawLog.routine.filter((item) => item && item.id && item.label).map((item) => ({ ...item }))
            : cloneList(oldRoutineTemplate),
          // For legacy v1 logs without their own tasks array, preserve the OLD task list.
          tasks: hasOwnTasks
            ? rawLog.tasks.filter((item) => item && item.id && item.title).map((item) => ({ ...item }))
            : cloneList(oldStudyTasks),
          routineDone,
          tasksDone
        };
      });
    }

    return clean;
  }

  function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  // Checks if a date actually has a saved log.
  function hasDailyLog(data, dateKey) {
    return Boolean(data.dailyLogs && Object.prototype.hasOwnProperty.call(data.dailyLogs, dateKey));
  }

  // Returns a temporary read-only preview of an unused day without saving it.
  function getDayView(data, dateKey) {
    if (hasDailyLog(data, dateKey)) {
      return {
        isSaved: true,
        log: data.dailyLogs[dateKey]
      };
    }
    return {
      isSaved: false,
      log: {
        routine: cloneList(data.routineTemplate),
        tasks: cloneList(data.studyTasks),
        routineDone: {},
        tasksDone: {}
      }
    };
  }

  // Creates (if missing) a saved log for dateKey with its OWN copies of routine & tasks.
  function ensureDailyLog(data, dateKey) {
    if (!hasDailyLog(data, dateKey)) {
      data.dailyLogs[dateKey] = {
        routine: cloneList(data.routineTemplate),
        tasks: cloneList(data.studyTasks),
        routineDone: {},
        tasksDone: {}
      };
    }
    const log = data.dailyLogs[dateKey];
    if (!Array.isArray(log.routine)) {
      log.routine = cloneList(data.routineTemplate);
    }
    if (!Array.isArray(log.tasks)) {
      log.tasks = cloneList(data.studyTasks);
    }
    if (!log.routineDone || typeof log.routineDone !== "object") {
      log.routineDone = {};
    }
    if (!log.tasksDone || typeof log.tasksDone !== "object") {
      log.tasksDone = {};
    }
    return log;
  }

  // Updates the template for FUTURE days only (never touches already-saved past days).
  function syncTemplateFromToday(data, todayLog) {
    data.routineTemplate = cloneList(todayLog.routine);
    data.studyTasks = cloneList(todayLog.tasks);
  }

  // Ensures a day has a valid 2-problem Java challenge entry.
  function ensureChallengeLog(data, dateKey) {
    if (!data.javaChallenge || typeof data.javaChallenge !== "object") {
      data.javaChallenge = {};
    }
    const existing = data.javaChallenge[dateKey];
    if (!existing || typeof existing !== "object") {
      data.javaChallenge[dateKey] = {
        problems: [
          { title: "", link: "", difficulty: "Easy", solved: false },
          { title: "", link: "", difficulty: "Medium", solved: false }
        ],
        postedOnLinkedIn: false,
        linkedInUrl: ""
      };
      return data.javaChallenge[dateKey];
    }

    if (!Array.isArray(existing.problems)) {
      existing.problems = [];
    }
    while (existing.problems.length < 2) {
      existing.problems.push({
        title: "",
        link: "",
        difficulty: existing.problems.length === 0 ? "Easy" : "Medium",
        solved: false
      });
    }
    existing.problems = existing.problems.slice(0, 2).map((p, idx) => ({
      title: p && typeof p.title === "string" ? p.title : "",
      link: p && typeof p.link === "string" ? p.link : "",
      difficulty: p && ["Easy", "Medium", "Hard"].includes(p.difficulty)
        ? p.difficulty
        : (idx === 0 ? "Easy" : "Medium"),
      solved: Boolean(p && p.solved)
    }));
    existing.postedOnLinkedIn = Boolean(existing.postedOnLinkedIn);
    existing.linkedInUrl = typeof existing.linkedInUrl === "string" ? existing.linkedInUrl : "";
    return existing;
  }

  // Only allows safe http:// or https:// links for external buttons.
  function sanitizeUrl(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    // Reject non-http schemes like javascript: or data: immediately.
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
      return "";
    }
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(withProtocol);
      return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : "";
    } catch {
      return "";
    }
  }

  // Downloads the entire app state as a formatted JSON file.
  function exportJSON(data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `interntrack-backup-${getTodayKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  // Validates and parses an imported JSON string.
  function validateImportJSON(text) {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid backup file format.");
    }
    const looksValid =
      "routineTemplate" in parsed ||
      "studyTasks" in parsed ||
      "dailyLogs" in parsed ||
      "internships" in parsed ||
      "javaChallenge" in parsed;

    if (!looksValid) {
      throw new Error("This file does not look like an InternTrack backup.");
    }
    return normalizeData(parsed);
  }

  window.InternStorage = {
    STORAGE_KEY,
    START_DATE,
    getTodayKey,
    getInitialSelectedDate,
    isBeforeStartDate,
    formatDateKey,
    parseDateKey,
    shiftDateKey,
    createId,
    cloneList,
    loadData,
    saveData,
    hasDailyLog,
    getDayView,
    ensureDailyLog,
    syncTemplateFromToday,
    ensureChallengeLog,
    sanitizeUrl,
    exportJSON,
    validateImportJSON
  };
})();
