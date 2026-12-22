/*
 * challenge.js
 * Controls Page 2 (Java Challenge):
 * - 2 daily Java/DSA problems (title, difficulty, link, solved tick)
 * - "Posted on LinkedIn" tick + post link
 * - Live current streak, best streak, total solved, and history list
 */

(function () {
  const S = window.InternStorage;
  let selectedDate = S.getInitialSelectedDate();
  let appRef = null;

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

  function isDayComplete(entry) {
    return (
      entry &&
      Array.isArray(entry.problems) &&
      entry.problems.length >= 2 &&
      entry.problems[0].solved &&
      entry.problems[1].solved
    );
  }

  // Calculates current streak, best streak, total solved problems, and total LinkedIn posts.
  function calculateStats(data) {
    const challenge = data.javaChallenge || {};
    const today = S.getTodayKey();
    let totalSolved = 0;
    let totalPosts = 0;
    const completedDates = [];

    Object.keys(challenge).forEach((dateKey) => {
      const entry = challenge[dateKey];
      if (!entry || typeof entry !== "object") return;
      const problems = Array.isArray(entry.problems) ? entry.problems : [];
      totalSolved += problems.filter((p) => p && p.solved).length;
      if (entry.postedOnLinkedIn) totalPosts += 1;
      if (isDayComplete(entry)) completedDates.push(dateKey);
    });

    const completedSet = new Set(completedDates);

    // Current streak: start from today if completed, otherwise check from yesterday
    // so the streak stays visible during the day until midnight.
    let currentStreak = 0;
    let cursor = completedSet.has(today) ? today : S.shiftDateKey(today, -1);
    while (completedSet.has(cursor)) {
      currentStreak += 1;
      cursor = S.shiftDateKey(cursor, -1);
    }

    // Best streak across all logged dates.
    completedDates.sort();
    let bestStreak = 0;
    let run = 0;
    let prevDate = null;
    completedDates.forEach((dateKey) => {
      if (prevDate && S.shiftDateKey(prevDate, 1) === dateKey) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevDate = dateKey;
    });

    return { currentStreak, bestStreak, totalSolved, totalPosts };
  }

  function hasMeaningfulContent(entry) {
    if (!entry) return false;
    const anyProblem =
      Array.isArray(entry.problems) &&
      entry.problems.some((p) => p && (p.solved || p.title.trim() || p.link.trim()));
    return anyProblem || entry.postedOnLinkedIn || Boolean(entry.linkedInUrl && entry.linkedInUrl.trim());
  }

  function updateSummaryAndHistory() {
    if (!appRef) return;
    const data = appRef.getData();
    const entry = S.ensureChallengeLog(data, selectedDate);
    const stats = calculateStats(data);

    document.getElementById("chCurrentStreak").textContent = stats.currentStreak;
    document.getElementById("chBestStreak").textContent = stats.bestStreak;
    document.getElementById("chTotalSolved").textContent = stats.totalSolved;
    document.getElementById("chTotalPosts").textContent = stats.totalPosts;

    // Day status badge
    const solvedToday = entry.problems.filter((p) => p.solved).length;
    const statusPill = document.getElementById("chDayStatus");
    statusPill.textContent = solvedToday === 2 ? "2/2 Complete ✓" : `${solvedToday}/2 Solved`;
    statusPill.classList.toggle("done", solvedToday === 2);

    // LinkedIn open button
    const openPostBtn = document.getElementById("chOpenPostBtn");
    const safeLinkedIn = S.sanitizeUrl(entry.linkedInUrl);
    if (safeLinkedIn) {
      openPostBtn.href = safeLinkedIn;
      openPostBtn.classList.remove("hidden");
    } else {
      openPostBtn.classList.add("hidden");
      openPostBtn.href = "#";
    }

    renderHistory(data);
  }

  function renderHistory(data) {
    const list = document.getElementById("chHistoryList");
    const countLabel = document.getElementById("chHistoryCount");
    const challenge = data.javaChallenge || {};

    const dates = Object.keys(challenge)
      .filter((dateKey) => hasMeaningfulContent(challenge[dateKey]))
      .sort()
      .reverse()
      .slice(0, 14);

    countLabel.textContent = `${dates.length} day${dates.length === 1 ? "" : "s"} logged`;
    list.innerHTML = "";

    if (dates.length === 0) {
      list.innerHTML = `<li class="empty-state">No Java challenge entries yet. Add your first 2 problems above!</li>`;
      return;
    }

    dates.forEach((dateKey) => {
      const entry = challenge[dateKey];
      const problems = Array.isArray(entry.problems) ? entry.problems : [];
      const solvedCount = problems.filter((p) => p && p.solved).length;
      const titles = problems
        .map((p) => (p && p.title ? p.title.trim() : ""))
        .filter(Boolean)
        .join(" · ");
      const safePost = S.sanitizeUrl(entry.linkedInUrl);

      const li = document.createElement("li");
      li.className = `history-row${dateKey === selectedDate ? " active" : ""}`;

      li.innerHTML = `
        <button type="button" class="history-row-btn" data-date="${dateKey}">
          <div class="history-row-main">
            <strong>${appRef.escapeHtml(formatPrettyDate(dateKey))}</strong>
            <span class="muted-text">${appRef.escapeHtml(titles || "Untitled problems")}</span>
          </div>
          <div class="history-badges">
            <span class="mini-badge${solvedCount === 2 ? " success" : ""}">${solvedCount}/2</span>
            ${entry.postedOnLinkedIn ? `<span class="mini-badge linkedin">LinkedIn ✓</span>` : ""}
          </div>
        </button>
        ${safePost ? `<a href="${appRef.escapeHtml(safePost)}" target="_blank" rel="noopener noreferrer" class="row-btn" title="Open LinkedIn post" aria-label="Open LinkedIn post for ${dateKey}">↗</a>` : ""}
      `;

      li.querySelector(".history-row-btn").addEventListener("click", () => {
        selectedDate = dateKey;
        render();
      });

      list.appendChild(li);
    });
  }

  function renderProblemCards(entry) {
    const container = document.getElementById("chProblemList");
    container.innerHTML = "";

    entry.problems.forEach((problem, index) => {
      const card = document.createElement("div");
      card.className = `problem-card${problem.solved ? " completed" : ""}`;
      const safeLink = S.sanitizeUrl(problem.link);

      card.innerHTML = `
        <div class="problem-head">
          <label class="checkbox-label">
            <input type="checkbox" class="check-input" ${problem.solved ? "checked" : ""} />
            <span>Problem ${index + 1}</span>
          </label>
          <div class="problem-head-right">
            <select class="compact-select" aria-label="Problem ${index + 1} difficulty">
              <option value="Easy" ${problem.difficulty === "Easy" ? "selected" : ""}>Easy</option>
              <option value="Medium" ${problem.difficulty === "Medium" ? "selected" : ""}>Medium</option>
              <option value="Hard" ${problem.difficulty === "Hard" ? "selected" : ""}>Hard</option>
            </select>
            <a
              href="${appRef.escapeHtml(safeLink || "#")}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-ghost btn-sm problem-open-btn${safeLink ? "" : " hidden"}"
            >Open ↗</a>
          </div>
        </div>
        <div class="problem-fields">
          <input
            type="text"
            class="text-input"
            data-field="title"
            placeholder="e.g. Two Sum / Reverse Linked List"
            value="${appRef.escapeHtml(problem.title)}"
            maxlength="100"
          />
          <input
            type="url"
            class="text-input"
            data-field="link"
            placeholder="Problem link (LeetCode, GFG, etc.)"
            value="${appRef.escapeHtml(problem.link)}"
          />
        </div>
      `;

      const checkbox = card.querySelector(".check-input");
      const diffSelect = card.querySelector(".compact-select");
      const titleInput = card.querySelector('[data-field="title"]');
      const linkInput = card.querySelector('[data-field="link"]');
      const openBtn = card.querySelector(".problem-open-btn");

      checkbox.addEventListener("change", (e) => {
        const data = appRef.getData();
        const dayEntry = S.ensureChallengeLog(data, selectedDate);
        dayEntry.problems[index].solved = e.target.checked;
        card.classList.toggle("completed", e.target.checked);
        appRef.persist();
        updateSummaryAndHistory();
        if (dayEntry.problems[0].solved && dayEntry.problems[1].solved) {
          appRef.showToast("Day complete! Streak updated 🔥");
        }
      });

      diffSelect.addEventListener("change", (e) => {
        const data = appRef.getData();
        const dayEntry = S.ensureChallengeLog(data, selectedDate);
        dayEntry.problems[index].difficulty = e.target.value;
        appRef.persist();
      });

      titleInput.addEventListener("input", (e) => {
        const data = appRef.getData();
        const dayEntry = S.ensureChallengeLog(data, selectedDate);
        dayEntry.problems[index].title = e.target.value;
        appRef.persist();
        updateSummaryAndHistory();
      });

      linkInput.addEventListener("input", (e) => {
        const data = appRef.getData();
        const dayEntry = S.ensureChallengeLog(data, selectedDate);
        dayEntry.problems[index].link = e.target.value;
        appRef.persist();

        const url = S.sanitizeUrl(e.target.value);
        if (url) {
          openBtn.href = url;
          openBtn.classList.remove("hidden");
        } else {
          openBtn.href = "#";
          openBtn.classList.add("hidden");
        }
      });

      container.appendChild(card);
    });
  }

  function render() {
    if (!appRef) return;
    const data = appRef.getData();
    const today = S.getTodayKey();
    const defaultDate = S.getInitialSelectedDate();
    const isPreLaunch = today < S.START_DATE;
    const entry = S.ensureChallengeLog(data, selectedDate);

    document.getElementById("challengeDateLabel").textContent = formatPrettyDate(selectedDate);
    document.getElementById("chDatePicker").value = selectedDate;
    document.getElementById("chDatePicker").min = S.START_DATE;
    document.getElementById("chPrevDayBtn").disabled = selectedDate <= S.START_DATE;
    document.getElementById("chJumpTodayBtn").textContent = isPreLaunch ? "1 Jan 2027" : "Today";
    document.getElementById("chJumpTodayBtn").classList.toggle("hidden", selectedDate === defaultDate);
    document.getElementById("chCardTitle").textContent =
      selectedDate === today
        ? "Today's 2 Problems"
        : (selectedDate === S.START_DATE && isPreLaunch
            ? "Day 1 — 2 Problems (1 Jan 2027)"
            : "Saved Day's 2 Problems");

    document.getElementById("chLinkedInCheck").checked = Boolean(entry.postedOnLinkedIn);
    document.getElementById("chLinkedInUrl").value = entry.linkedInUrl || "";

    renderProblemCards(entry);
    updateSummaryAndHistory();
  }

  function init(app) {
    appRef = app;

    document.getElementById("chPrevDayBtn").addEventListener("click", () => {
      const prev = S.shiftDateKey(selectedDate, -1);
      if (S.isBeforeStartDate(prev)) return;
      selectedDate = prev;
      render();
    });

    document.getElementById("chNextDayBtn").addEventListener("click", () => {
      selectedDate = S.shiftDateKey(selectedDate, 1);
      render();
    });

    document.getElementById("chDatePicker").addEventListener("change", (e) => {
      if (e.target.value) {
        selectedDate = S.isBeforeStartDate(e.target.value) ? S.START_DATE : e.target.value;
        render();
      }
    });

    document.getElementById("chJumpTodayBtn").addEventListener("click", () => {
      selectedDate = S.getInitialSelectedDate();
      render();
    });

    document.getElementById("chLinkedInCheck").addEventListener("change", (e) => {
      const data = appRef.getData();
      const entry = S.ensureChallengeLog(data, selectedDate);
      entry.postedOnLinkedIn = e.target.checked;
      appRef.persist();
      updateSummaryAndHistory();
      if (e.target.checked) {
        appRef.showToast("Marked as posted on LinkedIn!");
      }
    });

    document.getElementById("chLinkedInUrl").addEventListener("input", (e) => {
      const data = appRef.getData();
      const entry = S.ensureChallengeLog(data, selectedDate);
      entry.linkedInUrl = e.target.value;
      appRef.persist();
      updateSummaryAndHistory();
    });

    render();
  }

  window.ChallengePage = {
    init,
    render,
    calculateStats
  };
})();
