export function ThemeBootScript() {
  const code = `
    try {
      var root = document.documentElement;
      var locale = localStorage.getItem("hayez.locale");
      var theme = localStorage.getItem("hayez.theme");
      if (locale === "en" || locale === "ar") {
        root.lang = locale;
        root.dir = locale === "ar" ? "rtl" : "ltr";
      }
      var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (theme === "dark" || (!theme && prefersDark)) root.classList.add("dark");
      if (theme === "light") root.classList.remove("dark");
    } catch (e) {}
  `;

  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
