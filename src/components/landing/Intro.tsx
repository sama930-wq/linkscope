"use client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/language-context";

type Phase = "playing" | "leaving" | "done";

const WORD = "LinkScope";
const PLAY_MS = 2950;
const LEAVE_MS = 520;
const TYPE_START_MS = 520;
const TYPE_STEP_MS = 95;

/**
 * Cinematic opening for the landing page.
 * Plays once per browser session, respects reduced-motion, and can be
 * replayed from the footer via the `ls:replay-intro` window event.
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
    try {
      sessionStorage.setItem("ls-intro-seen", "1");
    } catch {}
    // Session cookie mirrors the flag so the server-rendered <html> keeps
    // `intro-skip` across refreshes / soft navigations.
    document.cookie = "ls-intro-seen=1; path=/; samesite=lax";
    timers.current.push(window.setTimeout(() => setPhase("done"), LEAVE_MS));
  }

  function schedule() {
    clearTimers();
    timers.current.push(window.setTimeout(finish, PLAY_MS));
  }

  useEffect(() => {
    if (typeof window === "undefined") return;

    const onReplay = () => {
      document.documentElement.classList.remove("intro-skip");
      document.body.classList.add("intro-lock");
      setTyped(0);
      setPhase("playing");
      setRun((r) => r + 1);
      schedule();
    };

    window.addEventListener("ls:replay-intro", onReplay);

    let seen = document.documentElement.classList.contains("intro-skip");
    if (!seen) {
      try {
        seen = !!sessionStorage.getItem("ls-intro-seen");
      } catch {}
    }
    if (seen) {
      document.documentElement.classList.add("intro-skip");
      setPhase("done");
    } else {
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
      </div>
      <button type="button" className="intro-skip" onClick={skip}>
        {t("intro_skip")}
      </button>
    </div>
  );
}
