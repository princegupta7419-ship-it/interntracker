/*
 * today.js
 * Controls Page 1 (Today):
 * - Each day saves its OWN copy of routine slots and study tasks inside dailyLogs[date].
 * - Adding, editing, or deleting an item on Today updates future days via the template,
 *   while past saved days stay completely unchanged.
 * - Days never used do NOT show a 0 score (they show "—" until you use them).
 */

(function () {
  const S = window.InternStorage;
  let selectedDate = S.getInitialSelectedDate();
  let lastSeenToday = S.getTodayKey();
  let appRef = null;

  const CATEGORY_LABELS = {
    wake: "Wake-up",
    college: "College",
    coaching: "Coaching",
    study: "Study",
    rest: "Rest",
    sleep: "Sleep",
    other: "Other"
  };

  function formatTime12h(timeStr) {
    if (!timeStr || !timeStr.includes(":")) return "";
    const [hRaw, mRaw] = timeStr.split(":");
    let hour = Number(hRaw);
    const period = hour >= 12 ? "PM" : "AM";
    hour = hour % 12 || 12;
    return `${hour}:${mRaw} ${period}`;
  }

  function formatPrettyDate(dateKey) {
    const date = S.parseDateKey(dateKey);
    const today = S.getTodayKey();
    const yesterday = S.shiftDateKey(today, -1);
    const formatted = date.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
    if (dateKey === today) return `Today · ${formatted}`;
    if (dateKey === yesterday && !S.isBeforeStartDate(dateKey)) return `Yesterday · ${formatted}`;
    if (dateKey === S.START_DATE && today < S.START_DATE) return `Start Day · ${formatted}`;
    if (dateKey > today) return `Upcoming · ${formatted}`;
    return `Past Day · ${formatted}`;
  }

  function sortRoutine(list) {
    return [...list].sort((a, b) => (a.start || "").localeCompare(b.start || ""));
  }

  // Counts completed items strictly against that day's OWN saved routine & task lists.
  function countDoneForLog(log) {
    const routineItems = Array.isArray(log.routine) ? log.routine : [];
    const taskItems = Array.isArray(log.tasks) ? log.tasks : [];
    const routineDoneCount = routineItems.filter((item) => Boolean(log.routineDone[item.id])).length;
    const taskDoneCount = taskItems.filter((item) => Boolean(log.tasksDone[item.id])).length;
    return {
      routineDoneCount,
      routineTotal: routineItems.length,
      taskDoneCount,
      taskTotal: taskItems.length,
      totalDone: routineDoneCount + taskDoneCount,
      totalItems: routineItems.length + taskItems.length
    };
  }

  // Helper: gets the editable saved log for selectedDate, saving a copy if needed.
  function getEditableLog(data) {
    return S.ensureDailyLog(data, selectedDate);
  }

  // Only updates the template for future days when editing the active default day (Today, or 1 Jan 2027 pre-launch).
  function maybeSyncFutureTemplate(data, log) {
    if (selectedDate === S.getInitialSelectedDate()) {
      S.syncTemplateFromToday(data, log);
    }
  }

  function render() {
    if (!appRef) return;
    const data = appRef.getData();
    const today = S.getTodayKey();
    const defaultDate = S.getInitialSelectedDate();
    const isPreLaunch = today < S.START_DATE;
    // Read-only preview so simply viewing an unused day doesn't save it or give it a 0 score.
    const { isSaved, log } = S.getDayView(data, selectedDate);
    const routineItems = sortRoutine(log.routine);
    const taskItems = log.tasks;

    // Header & date controls
    const heading = document.getElementById("today-heading");
    const dateLabel = document.getElementById("todayDateLabel");
    const datePicker = document.getElementById("datePicker");
    const prevDayBtn = document.getElementById("prevDayBtn");
    const jumpTodayBtn = document.getElementById("jumpTodayBtn");
    const summaryBadge = document.getElementById("summaryBadge");

    if (selectedDate === today) {
      heading.textContent = "Today's Plan";
      summaryBadge.textContent = isSaved ? "Today's Completion" : "Today (Not Started)";
    } else if (selectedDate === S.START_DATE && isPreLaunch) {
      heading.textContent = "Plan Starts 1 Jan 2027";
      summaryBadge.textContent = isSaved ? "Day 1 Completion" : "Day 1 (Starts 1 Jan 2027)";
    } else if (isSaved) {
      heading.textContent = "Saved Day Log";
      summaryBadge.textContent = "Saved Day Completion";
    } else {
      heading.textContent = selectedDate > today ? "Upcoming Day" : "Unused Day";
      summaryBadge.textContent = "No Activity Logged";
    }

    dateLabel.textContent = formatPrettyDate(selectedDate);
    datePicker.value = selectedDate;
    datePicker.min = S.START_DATE;
    prevDayBtn.disabled = selectedDate <= S.START_DATE;
    jumpTodayBtn.textContent = isPreLaunch ? "1 Jan 2027" : "Today";
    jumpTodayBtn.classList.toggle("hidden", selectedDate === defaultDate);

    // Summary stats & progress bar
    if (isSaved) {
      const stats = countDoneForLog(log);
      const percent = stats.totalItems > 0 ? Math.round((stats.totalDone / stats.totalItems) * 100) : 0;

      document.getElementById("doneCount").textContent = stats.totalDone;
      document.getElementById("totalCount").textContent = stats.totalItems;
      document.getElementById("donePercent").textContent = `${percent}%`;
      document.getElementById("routineSummary").textContent = `${stats.routineDoneCount}/${stats.routineTotal}`;
      document.getElementById("taskSummary").textContent = `${stats.taskDoneCount}/${stats.taskTotal}`;

      const bar = document.getElementById("todayProgressBar");
      bar.setAttribute("aria-valuenow", String(percent));
      document.getElementById("todayProgressFill").style.width = `${percent}%`;
    } else {
      // Unused day: show "—" instead of a fake 0 score.
      document.getElementById("doneCount").textContent = "—";
      document.getElementById("totalCount").textContent = String(routineItems.length + taskItems.length);
      document.getElementById("donePercent").textContent = "—";
      document.getElementById("routineSummary").textContent = `—/${routineItems.length}`;
      document.getElementById("taskSummary").textContent = `—/${taskItems.length}`;

      const bar = document.getElementById("todayProgressBar");
      bar.setAttribute("aria-valuenow", "0");
      document.getElementById("todayProgressFill").style.width = "0%";
    }

    renderHistoryStrip(data);
    renderRoutineList(routineItems, log);
    renderTaskList(taskItems, log);
  }

  function renderHistoryStrip(data) {
    const strip = document.getElementById("historyStrip");
    const countLabel = document.getElementById("savedDaysCount");
    const today = S.getTodayKey();

    // Start the timeline on 1 Jan 2027 (never showing pre-start Dec 2026 unused chips).
    const dateSet = new Set(Object.keys(data.dailyLogs).filter((d) => !S.isBeforeStartDate(d)));
    if (today < S.START_DATE) {
      for (let i = 0; i < 7; i++) {
        dateSet.add(S.shiftDateKey(S.START_DATE, i));
      }
    } else {
      for (let i = 0; i < 7; i++) {
        const d = S.shiftDateKey(today, -i);
        if (!S.isBeforeStartDate(d)) dateSet.add(d);
      }
    }
    if (!S.isBeforeStartDate(selectedDate)) {
      dateSet.add(selectedDate);
    }

    const sortedDates = Array.from(dateSet).sort().slice(-10);
    const totalSaved = Object.keys(data.dailyLogs).filter((d) => !S.isBeforeStartDate(d)).length;
    countLabel.textContent = `${totalSaved} day${totalSaved === 1 ? "" : "s"} saved`;

    strip.innerHTML = "";
    sortedDates.forEach((dateKey) => {
      const dateObj = S.parseDateKey(dateKey);
      const weekday = dateKey === today
        ? "TODAY"
        : (dateKey === S.START_DATE && today < S.START_DATE
            ? "DAY 1"
            : dateObj.toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase());
      const dayMonth = dateObj.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

      const isSaved = S.hasDailyLog(data, dateKey);
      const scoreText = isSaved
        ? (() => {
            const s = countDoneForLog(data.dailyLogs[dateKey]);
            return `${s.totalDone}/${s.totalItems}`;
          })()
        : "—";

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `day-chip${dateKey === selectedDate ? " active" : ""}${isSaved ? "" : " unused"}`;
      chip.innerHTML = `
        <span class="day-chip-label">${weekday}</span>
        <span class="day-chip-date">${dayMonth}</span>
        <span class="day-chip-score">${scoreText}</span>
      `;
      chip.addEventListener("click", () => {
        selectedDate = dateKey;
        render();
      });
      strip.appendChild(chip);
    });
  }

  function renderRoutineList(items, log) {
    const list = document.getElementById("routineList");
    list.innerHTML = "";

    if (items.length === 0) {
      list.innerHTML = `<li class="empty-state">No routine slots for this day. Click <strong>+ Add Slot</strong> to add one.</li>`;
      return;
    }

    items.forEach((item) => {
      const isDone = Boolean(log.routineDone[item.id]);
      const li = document.createElement("li");
      li.className = `list-item${isDone ? " completed" : ""}`;

      const timeRange = `${formatTime12h(item.start)} – ${formatTime12h(item.end)}`;
      const catText = CATEGORY_LABELS[item.category] || "Other";

      li.innerHTML = `
        <label class="check-wrap" aria-label="Mark ${appRef.escapeHtml(item.label)} as done">
          <input type="checkbox" class="check-input" ${isDone ? "checked" : ""} />
        </label>
        <div class="item-body">
          <p class="item-title">${appRef.escapeHtml(item.label)}</p>
          <div class="item-meta">
            <span class="time-badge">${appRef.escapeHtml(timeRange)}</span>
            <span class="cat-badge">${appRef.escapeHtml(catText)}</span>
          </div>
        </div>
        <div class="item-actions">
          <button type="button" class="row-btn" data-action="edit" title="Edit slot" aria-label="Edit ${appRef.escapeHtml(item.label)}">✎</button>
          <button type="button" class="row-btn danger" data-action="delete" title="Delete slot" aria-label="Delete ${appRef.escapeHtml(item.label)}">🗑</button>
        </div>
      `;

      li.querySelector(".check-input").addEventListener("change", (e) => {
        const data = appRef.getData();
        const dayLog = getEditableLog(data);
        if (e.target.checked) {
          dayLog.routineDone[item.id] = true;
        } else {
          delete dayLog.routineDone[item.id];
        }
        appRef.persist();
        render();
      });

      li.querySelector('[data-action="edit"]').addEventListener("click", () => openRoutineModal(item));
      li.querySelector('[data-action="delete"]').addEventListener("click", () => deleteRoutineItem(item.id));

      list.appendChild(li);
    });
  }

  function renderTaskList(items, log) {
    const list = document.getElementById("taskList");
    list.innerHTML = "";

    if (items.length === 0) {
      list.innerHTML = `<li class="empty-state">No study tasks for this day. Click <strong>+ Add Task</strong> to add one.</li>`;
      return;
    }

    items.forEach((task) => {
      const isDone = Boolean(log.tasksDone[task.id]);
      const li = document.createElement("li");
      li.className = `list-item${isDone ? " completed" : ""}`;

      li.innerHTML = `
        <label class="check-wrap" aria-label="Mark ${appRef.escapeHtml(task.title)} as done">
          <input type="checkbox" class="check-input" ${isDone ? "checked" : ""} />
        </label>
        <div class="item-body">
          <p class="item-title">${appRef.escapeHtml(task.title)}</p>
          ${task.duration ? `<div class="item-meta"><span class="cat-badge">${appRef.escapeHtml(task.duration)}</span></div>` : ""}
        </div>
        <div class="item-actions">
          <button type="button" class="row-btn" data-action="edit" title="Edit task" aria-label="Edit ${appRef.escapeHtml(task.title)}">✎</button>
          <button type="button" class="row-btn danger" data-action="delete" title="Delete task" aria-label="Delete ${appRef.escapeHtml(task.title)}">🗑</button>
        </div>
      `;

      li.querySelector(".check-input").addEventListener("change", (e) => {
        const data = appRef.getData();
        const dayLog = getEditableLog(data);
        if (e.target.checked) {
          dayLog.tasksDone[task.id] = true;
        } else {
          delete dayLog.tasksDone[task.id];
        }
        appRef.persist();
        render();
      });

      li.querySelector('[data-action="edit"]').addEventListener("click", () => openTaskModal(task));
      li.querySelector('[data-action="delete"]').addEventListener("click", () => deleteTaskItem(task.id));

      list.appendChild(li);
    });
  }

  // ========== Routine Modal Handlers ==========
  function openRoutineModal(item = null) {
    document.getElementById("routineModalTitle").textContent = item ? "Edit Routine Slot" : "Add Routine Slot";
    document.getElementById("routineIdInput").value = item ? item.id : "";
    document.getElementById("routineLabelInput").value = item ? item.label : "";
    document.getElementById("routineStartInput").value = item ? item.start : "08:00";
    document.getElementById("routineEndInput").value = item ? item.end : "09:00";
    document.getElementById("routineCategoryInput").value = item ? item.category : "study";
    appRef.openModal("routineModal");
    document.getElementById("routineLabelInput").focus();
  }

  function handleRoutineSubmit(e) {
    e.preventDefault();
    const id = document.getElementById("routineIdInput").value.trim();
    const label = document.getElementById("routineLabelInput").value.trim();
    const start = document.getElementById("routineStartInput").value;
    const end = document.getElementById("routineEndInput").value;
    const category = document.getElementById("routineCategoryInput").value;

    if (!label || !start || !end) return;

    const data = appRef.getData();
    const dayLog = getEditableLog(data);

    if (id) {
      const target = dayLog.routine.find((r) => r.id === id);
      if (target) {
        target.label = label;
        target.start = start;
        target.end = end;
        target.category = category;
      }
      appRef.showToast("Routine slot updated for this day");
    } else {
      dayLog.routine.push({ id: S.createId("r"), label, start, end, category });
      appRef.showToast("Routine slot added for this day");
    }

    maybeSyncFutureTemplate(data, dayLog);
    appRef.persist();
    appRef.closeModal("routineModal");
    render();
  }

  function deleteRoutineItem(id) {
    const data = appRef.getData();
    const { log: preview } = S.getDayView(data, selectedDate);
    const target = preview.routine.find((r) => r.id === id);
    if (!target) return;
    if (!window.confirm(`Delete routine slot "${target.label}" from this day?`)) return;

    const dayLog = getEditableLog(data);
    dayLog.routine = dayLog.routine.filter((r) => r.id !== id);
    delete dayLog.routineDone[id];

    maybeSyncFutureTemplate(data, dayLog);
    appRef.persist();
    appRef.showToast("Routine slot deleted for this day");
    render();
  }

  // ========== Study Task Modal Handlers ==========
  function openTaskModal(task = null) {
    document.getElementById("taskModalTitle").textContent = task ? "Edit Study Task" : "Add Study Task";
    document.getElementById("taskIdInput").value = task ? task.id : "";
    document.getElementById("taskTitleInput").value = task ? task.title : "";
    document.getElementById("taskDurationInput").value = task ? task.duration || "" : "";
    appRef.openModal("taskModal");
    document.getElementById("taskTitleInput").focus();
  }

  function handleTaskSubmit(e) {
    e.preventDefault();
    const id = document.getElementById("taskIdInput").value.trim();
    const title = document.getElementById("taskTitleInput").value.trim();
    const duration = document.getElementById("taskDurationInput").value.trim();

    if (!title) return;

    const data = appRef.getData();
    const dayLog = getEditableLog(data);

    if (id) {
      const target = dayLog.tasks.find((t) => t.id === id);
      if (target) {
        target.title = title;
        target.duration = duration;
      }
      appRef.showToast("Study task updated for this day");
    } else {
      dayLog.tasks.push({ id: S.createId("t"), title, duration });
      appRef.showToast("Study task added for this day");
    }

    maybeSyncFutureTemplate(data, dayLog);
    appRef.persist();
    appRef.closeModal("taskModal");
    render();
  }

  function deleteTaskItem(id) {
    const data = appRef.getData();
    const { log: preview } = S.getDayView(data, selectedDate);
    const target = preview.tasks.find((t) => t.id === id);
    if (!target) return;
    if (!window.confirm(`Delete study task "${target.title}" from this day?`)) return;

    const dayLog = getEditableLog(data);
    dayLog.tasks = dayLog.tasks.filter((t) => t.id !== id);
    delete dayLog.tasksDone[id];

    maybeSyncFutureTemplate(data, dayLog);
    appRef.persist();
    appRef.showToast("Study task deleted for this day");
    render();
  }

  // Switches the view to the new date at midnight without creating a fake 0 score for unused days.
  function checkMidnightRollover() {
    const nowToday = S.getTodayKey();
    if (nowToday !== lastSeenToday) {
      const wasViewingOldToday = selectedDate === lastSeenToday;
      lastSeenToday = nowToday;
      if (wasViewingOldToday) {
        selectedDate = nowToday;
      }
      render();
      appRef.showToast("New day started! Past days remain saved.");
    }
  }

  function init(app) {
    appRef = app;

    document.getElementById("addRoutineBtn").addEventListener("click", () => openRoutineModal(null));
    document.getElementById("routineForm").addEventListener("submit", handleRoutineSubmit);

    document.getElementById("addTaskBtn").addEventListener("click", () => openTaskModal(null));
    document.getElementById("taskForm").addEventListener("submit", handleTaskSubmit);

    document.getElementById("prevDayBtn").addEventListener("click", () => {
      const prev = S.shiftDateKey(selectedDate, -1);
      if (S.isBeforeStartDate(prev)) return;
      selectedDate = prev;
      render();
    });

    document.getElementById("nextDayBtn").addEventListener("click", () => {
      selectedDate = S.shiftDateKey(selectedDate, 1);
      render();
    });

    document.getElementById("datePicker").addEventListener("change", (e) => {
      if (e.target.value) {
        selectedDate = S.isBeforeStartDate(e.target.value) ? S.START_DATE : e.target.value;
        render();
      }
    });

    document.getElementById("jumpTodayBtn").addEventListener("click", () => {
      selectedDate = S.getInitialSelectedDate();
      render();
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) checkMidnightRollover();
    });
    setInterval(checkMidnightRollover, 60000);

    render();
  }

  window.TodayPage = {
    init,
    render,
    countDoneForLog
  };
})();
