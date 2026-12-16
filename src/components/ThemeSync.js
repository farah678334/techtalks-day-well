"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { applyTheme } from "@/lib/theme";

export default function ThemeSync() {
  const pathname = usePathname();

  useEffect(() => {
    let active = true;

    async function loadTheme() {
      try {
        const response = await fetch("/api/profile", {
          credentials: "same-origin",
        });
                if (response.status === 401) {
          applyTheme("light");
          return;
        }
        if (!response.ok) return;
        const body = await response.json();
        if (active && body?.data?.theme) applyTheme(body.data.theme);
      } catch {}
    }

    loadTheme();
    return () => {
      active = false;
    };
  }, [pathname]);

  return null;
}