"use client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/language-context";

type Phase = "playing" | "leaving" | "done";

const WORD = "LinkScope";
const PLAY_MS = 2600;
const LEAVE_MS = 460;
const TYPE_START_MS = 380;
const TYPE_STEP_MS = 72;

/**
 * Cinematic opening for the landing page.
 *
 * Plays on a genuine landing-page load or refresh for signed-out visitors.
 * It is deliberately skipped when the visitor simply comes back to the page
 * (browser back/forward), when they sign out, when they arrive from another
 * app page, or when they prefer reduced motion. It can always be replayed
 * from the footer via the `ls:replay-intro` window event.
 */
export function Intro() {
  const { t, lang } = useLanguage();
  const [phase, setPhase] = useState<Phase>("playing");
  const [run, setRun] = useState(0);
  const [typed, setTyped] = useState(0);
  const timers = useRef<number[]>([]);

  function clearTimers() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  function finish() {
    setPhase("leaving");
    document.body.classList.remove("intro-lock");
    // Remember that the visitor has seen the intro for this tab session.
    // A refresh should not replay it; the footer replay action can reset it.
    try { sessionStorage.setItem("ls-intro-seen", "1"); } catch {}
    timers.current.push(
      window.setTimeout(() => {
        document.documentElement.classList.add("intro-skip");
        document.documentElement.classList.remove("intro-run");
        setPhase("done");
      }, LEAVE_MS),
    );
  }

  function schedule() {
    clearTimers();
    timers.current.push(window.setTimeout(finish, PLAY_MS));
  }

  useEffect(() => {
    if (typeof window === "undefined") return;

    const onReplay = () => {
      try { sessionStorage.removeItem("ls-intro-seen"); } catch {}
      document.documentElement.classList.remove("intro-skip");
      document.documentElement.classList.add("intro-run");
      document.body.classList.add("intro-lock");
      setTyped(0);
      setPhase("playing");
      setRun((r) => r + 1);
      schedule();
    };

    window.addEventListener("ls:replay-intro", onReplay);

    const root = document.documentElement;

    // Remove flags written by older builds so a stale cookie/session value
    // can never keep the intro suppressed.
    let suppress = false;
    try {
      suppress = sessionStorage.getItem("ls-intro-suppress") === "1";
      sessionStorage.removeItem("ls-intro-suppress");
    } catch {}
    if (document.cookie.indexOf("ls-intro-seen=") !== -1) {
      document.cookie = "ls-intro-seen=; path=/; max-age=0; samesite=lax";
    }

    const navigation = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming | undefined;
    const navType = navigation?.type;
    const initialPath =
      (window as Window & { __lsInitialPath?: string }).__lsInitialPath ??
      window.location.pathname;
    let referrerPath = "";
    try {
      referrerPath = document.referrer
        ? new URL(document.referrer).pathname
        : "";
    } catch {}
    // A reload keeps the original referrer, so ignore it then: refreshing the
    // landing page after signing out is a genuine visit and should play.
    const cameFromAppPage =
      navType !== "reload" &&
      /^\/(login|register|forgot-password|dashboard|admin)/.test(referrerPath) &&
      referrerPath !== window.location.pathname;
    // A soft navigation into "/" from another route is not a fresh visit.
    const softNavigationIntoLanding =
      initialPath !== "/" && window.location.pathname === "/";

    // The inline <head> script flags genuine landing loads/refreshes. A soft
    // navigation, a return from another page, or a sign-out stays quiet.
    const runFlag = (window as Window & { __lsIntroRun?: boolean }).__lsIntroRun;
    const allowedByDocument =
      root.classList.contains("intro-run") || runFlag === true;
    const skip =
      !allowedByDocument ||
      root.classList.contains("intro-skip") ||
      navType === "back_forward" ||
      suppress ||
      cameFromAppPage ||
      softNavigationIntoLanding;

    if (skip) {
      root.classList.add("intro-skip");
      root.classList.remove("intro-run");
      setPhase("done");
    } else {
      root.classList.remove("intro-skip");
      root.classList.add("intro-run");
      document.body.classList.add("intro-lock");
      schedule();
    }

    return () => {
      window.removeEventListener("ls:replay-intro", onReplay);
      clearTimers();
      document.body.classList.remove("intro-lock");
    };
    // Runs once: playback is driven by timers and the replay event.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;

    let index = 0;
    let interval = 0;
    const start = window.setTimeout(() => {
      interval = window.setInterval(() => {
        index += 1;
        setTyped(index);
        if (index >= WORD.length) window.clearInterval(interval);
      }, TYPE_STEP_MS);
    }, TYPE_START_MS);

    return () => {
      window.clearTimeout(start);
      if (interval) window.clearInterval(interval);
    };
  }, [phase, run]);

  function skip() {
    clearTimers();
    finish();
  }

  if (phase === "done") return null;

  return (
    <div
      key={run}
      className={`intro-overlay${phase === "leaving" ? " leaving" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={t("intro_tagline")}
    >
      <div className="intro-inner">
        <div className="intro-mark">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </div>
        <div className="intro-word" aria-hidden="true">
          <span className="intro-type-wrap">
            <span className="intro-type-ghost">{WORD}</span>
            <span className="intro-type">
              {WORD.slice(0, typed)}
              <span className="intro-caret" />
            </span>
          </span>
        </div>
        {lang === "ar" && <div className="intro-ar">لينك سكوب</div>}
        <div className="intro-bar">
          <i />
        </div>
        <div className="intro-tag">{t("intro_tagline")}</div>
        <button type="button" className="intro-skip-btn" onClick={skip}>
          {t("intro_skip")}
        </button>
      </div>
    </div>
  );
}
