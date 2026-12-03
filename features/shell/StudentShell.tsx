"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { AppIcon, LoadingState, ProductMark } from "@/common/components";
import { signInHref } from "@/features/auth/return-path";
import { SessionSkeleton } from "@/features/practice/session/SessionSkeleton";
import { NAV_ITEMS, PRACTICE_ROUTES } from "@/features/practice/constants";
import { usePractice } from "@/features/practice/PracticeProvider";
import { PracticeAccessNotice } from "@/features/practice/PracticeAccessNotice";
import { PracticeWorkspaceBoundary } from "@/features/workspace/PracticeWorkspace";
import { usePracticeAccessToast } from "@/features/practice/useAccessToast";
import { readReadingSize, type DeviceCheckKind } from "@/features/deviceCheck/device-check";
import { DeviceCheckDialog } from "@/features/deviceCheck/DeviceCheckDialog";
import { useDeviceChecks } from "@/features/deviceCheck/useDeviceChecks";
import { usePracticeStart } from "@/features/practice/mode/usePracticeStart";
import { ActiveNavProvider } from "./ActiveNav";
import { defaultNavHref } from "./nav-active";
import { CommandPalette } from "./CommandPalette";
import { NavIcon, type NavIconName } from "./NavIcon";
import { StudentAvatar } from "@/features/practice/avatar/StudentAvatar";
import { StudentAvatarProvider } from "@/features/practice/avatar/StudentAvatarProvider";
import { StudentSettings } from "@/features/settings/StudentSettings";
import { useTranslation } from "@/common/i18n";
import type { TranslationKey } from "@/common/i18n";
import { PracticeBackground } from "@/features/practice/appearance/PracticeBackground";
import { usePracticeAppearance } from "@/features/practice/appearance/usePracticeAppearance";
import { isStudioRoute } from "@/features/workspace/constants";
import { PipCompanion } from "@/features/mascot/PipCompanion";
import { ChatLayout } from "@/features/chat/ChatLayout";
import "./shell-chrome.css";

export function StudentShell({ children }: { children: ReactNode }) {
  usePracticeAccessToast();
  const pathname = usePathname();
  const router = useRouter();
  const { authStatus, signOut, entitlement } = usePractice();
  const { t } = useTranslation();
  const appearance = usePracticeAppearance();
  const studioRoute = isStudioRoute(pathname);
  // The answer review names its own rail item, since it belongs to the page it was opened from, not to its path.
  const [reviewedNavHref, setReviewedNavHref] = useState<string | null>(null);
  const activeNavHref = reviewedNavHref ?? defaultNavHref(pathname);
  const workspaceBackground = studioRoute && !appearance.focus ? appearance.background : "default";
  const { markPassed, markFailed } = useDeviceChecks();
  const { openFor, dialog: practiceModeDialog } = usePracticeStart();

  const accountEmail = entitlement?.student?.email ?? null;
  const accountName = entitlement?.student?.fullName?.trim() || t("shell.student");

  const [searchOpen, setSearchOpen] = useState(false);
  // Set by the sign-out button: that student goes straight to sign-in instead of seeing the 401 page.
  const [signingOut, setSigningOut] = useState(false);
  const handleSignOut = () => {
    setSigningOut(true);
    signOut();
  };
  const [deviceCheckKind, setDeviceCheckKind] = useState<DeviceCheckKind | null>(null);
  // The slim rail opens only when it is clicked (a pointer passing over it never opens it) and closes only on Esc or a click outside.
  const [railOpen, setRailOpen] = useState(false);
  const railRef = useRef<HTMLElement>(null);
  const openRail = () => setRailOpen(true);
  const openRailOnKey = (event: ReactKeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    openRail();
  };
  // A click on bare rail space (not on a link or button) opens it as well.
  const openRailOnSpace = (event: ReactMouseEvent) => {
    // A dialog opened from the rail (Settings) is a React child of it but sits elsewhere in the page: its clicks are not the rail's.
    if (!event.currentTarget.contains(event.target as Node)) return;
    const hit = (event.target as HTMLElement).closest("a, button, input, [role='button']");
    if (!hit || hit.hasAttribute("data-opens-rail")) openRail();
  };
  useEffect(() => {
    if (!railOpen) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Element;
      if (target.closest("[aria-modal='true']")) return;
      if (railRef.current && !railRef.current.contains(target)) setRailOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setRailOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [railOpen]);


  // Global shortcut: ⌘K / Ctrl+K toggles the command palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  
  const activeNavItem = NAV_ITEMS.find((item) => item.href === activeNavHref);

  // Nobody signed in has anything to see here: go straight to sign-in. Signing out lands on plain sign-in; an
  // unauthenticated visit or an expired session remembers the page, so signing in brings the student back to it.
  useEffect(() => {
    if (authStatus !== "signed-out") return;
    router.replace(signingOut ? PRACTICE_ROUTES.signIn : signInHref(pathname));
  }, [authStatus, pathname, router, signingOut]);

  // The text size the student picked in the reading check applies to every practice page.
  useEffect(() => {
    document.documentElement.dataset.readingSize = readReadingSize();
  }, []);

  if (authStatus === "loading") return pathname === PRACTICE_ROUTES.practiceSession
    ? <SessionSkeleton /> : <LoadingState message={t("common.loadingWorkspace")} />;

  if (authStatus === "signed-out") return <LoadingState message={t("common.loadingWorkspace")} />;

  // The practice session is its own page, like the Pearson practice session: no rail or top bar to wander off to.
  if (pathname === PRACTICE_ROUTES.practiceSession) {
    return <main className="session-page"><PracticeAccessNotice />{children}</main>;
  }

  return (
    <StudentAvatarProvider>
    <ChatLayout taskCode={null}>
    <div className={`student-shell${studioRoute ? " studio-shell" : ""}`} data-rail={studioRoute && railOpen ? "open" : "closed"} data-background={workspaceBackground}
      data-background-blur={appearance.blur} data-glass-opacity={appearance.opacity}>
      {workspaceBackground !== "default" ? <PracticeBackground value={appearance} /> : null}
      <aside className="side-rail" aria-label="Student navigation" ref={railRef} onClick={studioRoute ? openRailOnSpace : undefined}>
        <div className="rail-brand" {...(studioRoute ? {
          role: "button", tabIndex: 0, onClick: openRail, onKeyDown: openRailOnKey, "aria-expanded": railOpen,
          "aria-label": t("shell.expandRail"),
        } : {})}>
          <div className="brand-mark" aria-hidden="true"><ProductMark /></div>
          <div className="rail-brand-copy">
            <strong>{t("shell.pearson")}</strong>
            <span>{t("shell.pteOfficialAIPractice")}</span>
          </div>
        </div>
        <nav className="side-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === activeNavHref;
            return (
              <Link
                className={`nav-link${isActive ? " nav-link-active" : ""}`}
                href={item.href}
                prefetch={true}
                data-opens-rail={studioRoute ? true : undefined}
                key={item.href}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="nav-icon" aria-hidden="true"><NavIcon name={item.icon as NavIconName} /></span>
                <span className="nav-label">{t(`nav.${item.icon === "practice" ? "practiceTests" : item.icon}` as TranslationKey)}</span>
              </Link>
            );
          })}
        </nav>
        {studioRoute ? (
          <div className="rail-group">
            <StudentSettings variant="rail" />
          </div>
        ) : null}
        <div className="rail-spacer" />
        {studioRoute ? <PipCompanion /> : null}
        {studioRoute ? (
          // The overview pages keep the account in the top bar; the rail only needs the way out.
          <button className="nav-link rail-signout" type="button" onClick={handleSignOut} aria-label={t("common.signOut")} title={t("common.signOut")}>
            <span className="nav-icon" aria-hidden="true"><AppIcon name="signOut" size={20} /></span>
            <span className="nav-label">{t("common.signOut")}</span>
          </button>
        ) : (
          <>
            <div className="account-card">
              <StudentAvatar className="account-avatar" />
              <div className="account-copy">
                <strong title={accountName}>{accountName}</strong>
              </div>
              <StudentSettings />
              <button className="icon-button icon-button-danger" type="button" onClick={handleSignOut} aria-label={t("common.signOut")} title={t("common.signOut")}>
                <AppIcon name="signOut" size={18} />
              </button>
              {/* The e-mail gets the full width of the rail: next to the name there is no room to read one whole. */}
              <span className="account-email" title={accountEmail ?? undefined}>{accountEmail ?? t("shell.account")}</span>
            </div>
            <p className="rail-footer">{t("shell.practiceWorkspace")}</p>
          </>
        )}
      </aside>

      <div className="workspace">
        <header className="top-bar">
          <div className="mobile-brand">
            <div className="brand-mark brand-mark-small" aria-hidden="true"><ProductMark /></div>
            <strong>{t("shell.pteOfficialAIPractice")}</strong>
          </div>
          <span className="top-page-title">{activeNavItem ? t(`nav.${activeNavItem.icon === "practice" ? "practiceTests" : activeNavItem.icon}` as TranslationKey) : t("nav.home")}</span>
          <div className="top-bar-spacer" />
          <button
            type="button"
            className="search-pill"
            onClick={() => setSearchOpen(true)}
            aria-label={t("commandPalette.placeholder")}
          >
            <AppIcon name="search" size={20} />
            <span>{t("shell.search")}</span>
            <kbd>⌘ K</kbd>
          </button>
          {studioRoute ? (
            <div className="top-user">
              <StudentAvatar className="top-user-avatar" />
              <div className="top-user-copy">
                <strong title={accountName}>{accountName}</strong>
                <span title={accountEmail ?? undefined}>{accountEmail ?? t("shell.account")}</span>
              </div>
            </div>
          ) : null}
          <div className="student-settings-mobile"><StudentSettings /></div>
        </header>
        <main className="main-content">
          <PracticeAccessNotice />
          <ActiveNavProvider onChange={setReviewedNavHref}>
            <PracticeWorkspaceBoundary>{children}</PracticeWorkspaceBoundary>
          </ActiveNavProvider>
        </main>
      </div>

      {searchOpen ? (
        <CommandPalette
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onStartTask={openFor}
          onOpenDeviceCheck={(kind) => setDeviceCheckKind(kind)}
        />
      ) : null}
      <DeviceCheckDialog
        kind={deviceCheckKind}
        onClose={() => setDeviceCheckKind(null)}
        onPassed={markPassed}
        onFailed={markFailed}
      />
      {practiceModeDialog}
    </div>
    </ChatLayout>
    </StudentAvatarProvider>
  );
}
