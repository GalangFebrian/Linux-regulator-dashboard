import { useState, useEffect } from "react";

export interface DashboardTheme {
  id?: number;
  theme_name?: string;
  is_active?: boolean;
  color_bg_header?: string;
  color_text_primary?: string;
  color_text_muted?: string;
  color_bg_box?: string;
  color_border?: string;
  color_accent?: string;
  updated_at?: string;
  color_btn_dwnld?: string;
  color_btn_fltr_reprt?: string;
}

export function useReportTheme() {
  const [theme, setTheme] = useState<DashboardTheme | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetch("/api/theme")
      .then((res) => {
        if (!res.ok) throw new Error("Network response was not ok");
        return res.json();
      })
      .then((data) => {
        if (isMounted && data) {
          setTheme(data);
        }
      })
      .catch((err) => console.error("Failed to fetch theme", err));

    return () => {
      isMounted = false;
    };
  }, []);

  return theme;
}
