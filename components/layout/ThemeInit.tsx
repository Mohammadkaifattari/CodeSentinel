/**
 * Renders an inline script that resolves the theme (class-based dark mode)
 * before first paint, preventing any flash of the incorrect theme.
 *
 * Reads localStorage first, then falls back to the OS color scheme preference.
 * Applied to <html> before React hydrates.
 */
export function ThemeInit() {
  const script = `
(function () {
  try {
    var stored = localStorage.getItem("codesentinel-theme");
    var theme = stored === "dark" || stored === "light"
      ? stored
      : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    var root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    root.dataset.theme = theme;
  } catch (e) {
    document.documentElement.classList.add("dark");
  }
})();
`;
  return (
    <script
      dangerouslySetInnerHTML={{ __html: script }}
      data-codesentinel-theme-init
    />
  );
}
