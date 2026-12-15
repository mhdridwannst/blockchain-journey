import { useEffect, useState } from "react";

export function useTheme() {
  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem("verichain-theme") || "system",
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved =
        themeMode === "system" ? (media.matches ? "dark" : "light") : themeMode;
      document.documentElement.setAttribute("data-theme", resolved);
    };

    localStorage.setItem("verichain-theme", themeMode);
    apply();

    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [themeMode]);

  return { themeMode, setThemeMode };
}
