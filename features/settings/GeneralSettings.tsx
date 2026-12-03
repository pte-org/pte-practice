"use client";

import type { ReactElement } from "react";
import { AppIcon } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { useTheme } from "@/common/providers/ThemeProvider";

export const GeneralSettings = (): ReactElement => {
  const { t, locale, setLocale } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  // The new theme spreads out from the middle of the tile, for mouse and keyboard alike.
  const spreadFrom = (input: HTMLInputElement): void => {
    const tile = (input.closest("label") ?? input).getBoundingClientRect();
    toggleTheme({ clientX: tile.left + tile.width / 2, clientY: tile.top + tile.height / 2 });
  };
  return (
    <div className="student-settings-general">
      <div className="student-settings-row" role="group" aria-labelledby="settings-language-label">
        <div className="student-settings-row-text">
          <span id="settings-language-label" className="student-settings-row-label">{t("settings.language")}</span>
          <span className="student-settings-row-hint">{t("settings.languageHint")}</span>
        </div>
        <div className="student-settings-options" role="radiogroup" aria-label={t("settings.language")}>
          {(["vi", "en"] as const).map((language) => <label key={language}>
            <input type="radio" name="settings-language" checked={locale === language} onChange={() => setLocale(language)} />
            <span>{t(language === "vi" ? "settings.vietnamese" : "settings.english")}</span>
          </label>)}
        </div>
      </div>
      <div className="student-settings-row" role="group" aria-labelledby="settings-theme-label">
        <div className="student-settings-row-text">
          <span id="settings-theme-label" className="student-settings-row-label">{t("settings.theme")}</span>
          <span className="student-settings-row-hint">{t("settings.themeHint")}</span>
        </div>
        <div className="student-settings-themes" role="radiogroup" aria-label={t("settings.theme")}>
          {(["light", "dark"] as const).map((choice) => <label key={choice} className="student-settings-theme">
            <input type="radio" name="settings-theme" checked={theme === choice} onChange={(event) => spreadFrom(event.currentTarget)} />
            <span className={`theme-preview theme-preview-${choice}`} aria-hidden="true"><i /><i /><i /></span>
            <span className="theme-name">
              <AppIcon name={choice === "light" ? "sun" : "moon"} size={16} />
              {t(choice === "light" ? "settings.light" : "settings.dark")}
            </span>
          </label>)}
        </div>
      </div>
    </div>
  );
};
