"use client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { UiverseIntroLoader } from "@/components/landing/UiverseIntroLoader";

type Phase = "playing" | "leaving" | "done";

const WORD = "LinkScope";
const PLAY_MS = 4400;
const LEAVE_MS = 560;

/**
 * Cinematic opening for the landing page.
 *
 * Plays on every genuine landing-page load or refresh for signed-out visitors.
 * It is skipped for browser back/forward navigation, soft navigation from app
 * pages, or when the visitor prefers reduced motion. It can be replayed from
 * the footer via the `ls:replay-intro` window event.
 */
export function Intro() {
  const { t, lang } = useLanguage();
  const [phase, setPhase] = useState<Phase>("playing");
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);

  function clearTimers() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  function finish() {
    setPhase("leaving");
    document.body.classList.remove("intro-lock");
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
      setPhase("playing");
      setRun((r) => r + 1);
      schedule();
    };

    window.addEventListener("ls:replay-intro", onReplay);

    const root = document.documentElement;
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
    const cameFromAppPage =
      navType !== "reload" &&
      /^\/(login|register|forgot-password|dashboard|admin)/.test(referrerPath) &&
      referrerPath !== window.location.pathname;
    const softNavigationIntoLanding =
      initialPath !== "/" && window.location.pathname === "/";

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
        <UiverseIntroLoader />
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
