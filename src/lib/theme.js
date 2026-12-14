export function applyTheme(theme) {
  const value = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = value;
  try {
    localStorage.setItem("daywell-theme", value);
  } catch {}
}