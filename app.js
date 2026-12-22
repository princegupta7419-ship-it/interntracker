/*
 * app.js
 * Shared app controls: navigation, dark mode, export/import JSON, modals, and toast messages.
 */

(function () {
  const S = window.InternStorage;
  let appData = S.loadData();
  let toastTimer = null;

  function getData() {
    return appData;
  }

  function persist() {
    S.saveData(appData);
  }

  // Safely escapes user text before placing it inside HTML strings.
  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = String(text ?? "");
    return div.innerHTML;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 2400);
  }

  // ========== Theme Toggle ==========
  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    const icon = document.getElementById("themeIcon");
    const btn = document.getElementById("themeToggle");
    icon.textContent = isDark ? "☀" : "☾";
    btn.setAttribute("aria-pressed", String(isDark));
    btn.setAttribute("title", isDark ? "Switch to light mode" : "Switch to dark mode");
  }

  function setupTheme() {
    applyTheme(appData.settings.theme);
    document.getElementById("themeToggle").addEventListener("click", () => {
      appData.settings.theme = appData.settings.theme === "dark" ? "light" : "dark";
      applyTheme(appData.settings.theme);
      persist();
    });
  }

  // ========== Navigation ==========
  function switchPage(pageName) {
    document.querySelectorAll(".page").forEach((section) => {
      section.classList.toggle("active", section.id === `page-${pageName}`);
    });
    document.querySelectorAll("[data-page]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.page === pageName);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setupNavigation() {
    document.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => switchPage(btn.dataset.page));
    });
  }

  // ========== Modals ==========
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove("hidden");
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add("hidden");
  }

  function setupModals() {
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.classList.add("hidden");
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach((m) => m.classList.add("hidden"));
      }
    });
  }

  // ========== Export / Import JSON ==========
  function setupBackupControls() {
    const fileInput = document.getElementById("importFileInput");

    document.getElementById("exportBtn").addEventListener("click", () => {
      S.exportJSON(appData);
      showToast("Backup exported as JSON");
    });

    document.getElementById("importBtn").addEventListener("click", () => {
      fileInput.value = "";
      fileInput.click();
    });

    fileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = S.validateImportJSON(String(reader.result));
          if (!window.confirm("Replace your current InternTrack data with this backup file?")) {
            return;
          }
          appData = imported;
          persist();
          applyTheme(appData.settings.theme);
          if (window.TodayPage) window.TodayPage.render();
          if (window.ChallengePage) window.ChallengePage.render();
          showToast("Backup imported successfully!");
        } catch (err) {
          showToast(err.message || "Could not import JSON file");
        }
      };
      reader.readAsText(file);
    });
  }

  const appApi = {
    getData,
    persist,
    escapeHtml,
    showToast,
    openModal,
    closeModal,
    switchPage
  };

  function init() {
    setupTheme();
    setupNavigation();
    setupModals();
    setupBackupControls();
    if (window.TodayPage) window.TodayPage.init(appApi);
    if (window.ChallengePage) window.ChallengePage.init(appApi);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
