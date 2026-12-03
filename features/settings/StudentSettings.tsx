"use client";

import { useState, type ReactElement } from "react";
import { AppIcon, Modal } from "@/common/components";
import { useTranslation, type TranslationKey } from "@/common/i18n";
import { AppearanceSettings } from "@/features/practice/appearance/AppearanceSettings";
import { usePracticeAppearance } from "@/features/practice/appearance/usePracticeAppearance";
import { AvatarSettings } from "./AvatarSettings";
import { GeneralSettings } from "./GeneralSettings";
import { PasswordSettings } from "./PasswordSettings";
import { AssistantNameEditor } from "@/features/chat/AssistantNameEditor";
import { NavIcon } from "@/features/shell/NavIcon";
import "@/features/practice/appearance/appearance.css";
import "./settings.css";

type SettingsTab = "display" | "assistant" | "account";
const TABS: ReadonlyArray<{ id: SettingsTab; label: TranslationKey; description: TranslationKey }> = [
  { id: "display", label: "settings.groupDisplay", description: "settings.descDisplay" },
  { id: "assistant", label: "settings.groupAssistant", description: "settings.descAssistant" },
  { id: "account", label: "settings.groupAccount", description: "settings.descAccount" },
];

/** `variant="rail"` draws the trigger as a row of the side rail (icon and label) instead of a bare icon button. */
export const StudentSettings = ({ variant = "icon" }: { variant?: "icon" | "rail" }): ReactElement => {
  const { t } = useTranslation();
  const appearance = usePracticeAppearance();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<SettingsTab>("display");
  const active = TABS.find((entry) => entry.id === tab) ?? TABS[0];
  return (
    <>
      {variant === "rail" ? (
        <button className="nav-link rail-settings student-settings-trigger" type="button" data-opens-rail aria-label={t("settings.title")}
          title={t("settings.title")} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <span className="nav-icon" aria-hidden="true"><NavIcon name="settings" size={22} /></span>
          <span className="nav-label">{t("settings.title")}</span>
        </button>
      ) : (
        <button className="icon-button student-settings-trigger" type="button" aria-label={t("settings.title")}
          title={t("settings.title")} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <AppIcon name="settings" size={20} />
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={t("settings.title")}
        closeLabel={t("mode.close")} size="xl" isDismissDisabled={busy} className="student-settings-modal">
        {open ? <div className="student-settings-layout">
          <nav className="student-settings-nav" role="tablist" aria-orientation="vertical" aria-label={t("settings.title")}>
            {TABS.map((entry) => (
              <button key={entry.id} type="button" role="tab" id={`settings-tab-${entry.id}`} aria-selected={tab === entry.id}
                aria-controls="settings-pane" tabIndex={tab === entry.id ? 0 : -1}
                className={`student-settings-tab${tab === entry.id ? " student-settings-tab-active" : ""}`}
                onClick={() => setTab(entry.id)}>{t(entry.label)}</button>
            ))}
          </nav>
          <section className="student-settings-pane" role="tabpanel" id="settings-pane" aria-labelledby={`settings-tab-${tab}`}>
            <h2 className="student-settings-pane-title">{t(active.label)}</h2>
            <p className="student-settings-pane-desc">{t(active.description)}</p>
            {tab === "display" ? (
              <div className="student-settings-card">
                <GeneralSettings />
                <section className="student-settings-appearance">
                  <h3>{t("appearance.title")}</h3>
                  <AppearanceSettings value={appearance} onBusyChange={setBusy} />
                </section>
              </div>
            ) : null}
            {tab === "assistant" ? <div className="student-settings-card"><AssistantNameEditor /></div> : null}
            {tab === "account" ? (
              <div className="student-settings-card">
                <AvatarSettings />
                <PasswordSettings />
              </div>
            ) : null}
          </section>
        </div> : null}
      </Modal>
    </>
  );
};
