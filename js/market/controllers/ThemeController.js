// @ts-nocheck

export class ThemeController {
  static init() {
    const btn = document.getElementById("btn-theme-toggle");
    const html = document.documentElement;
    const saved = localStorage.getItem("theme");
    const prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (saved === "dark" || (!saved && prefersDark)) {
      html.classList.add("dark");
    } else {
      html.classList.remove("dark");
    }

    btn?.addEventListener("click", () => {
      html.classList.toggle("dark");
      localStorage.setItem(
        "theme",
        html.classList.contains("dark") ? "dark" : "light",
      );
      try {
        lucide.createIcons();
      } catch (e) {}
    });

    if (window.matchMedia) {
      try {
        window
          .matchMedia("(prefers-color-scheme: dark)")
          .addEventListener("change", (e) => {
            if (!localStorage.getItem("theme")) {
              if (e.matches) html.classList.add("dark");
              else html.classList.remove("dark");
            }
          });
      } catch (e) {}
    }
  }
}

globalThis.ThemeController = ThemeController;
