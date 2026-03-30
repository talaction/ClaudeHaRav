"use client";

import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import AuthModal from "./components/AuthModal";

const FREE_QUESTION_LIMIT = 2;
const STORAGE_KEY = "claude-harav-question-count";

interface Source {
  ref: string;
  heRef: string;
  text: string;
  url: string;
}

const EXAMPLES = [
  "מה מברכים על גרנולה — מזונות או העץ?",
  "האם מותר לטייל בתשעת הימים?",
  "מהי מהות התשובה על פי הרמב״ם?",
  "כיצד מכשירים כיריים אינדוקציה לפסח?",
  "מה המקור לאיסור לשון הרע?",
  "האם יש חיוב צדקה כשאין לי הרבה כסף?",
  "מדוע מדליקים נרות בשבת?",
  "מה דעת הרמב״ם על היחס בין תורה למדע?",
  "האם מותר לאישה ללבוש נזם באף?",
];

const STEPS = [
  { label: "מחפש מילות מפתח", icon: "🔍" },
  { label: "שולף מקורות", icon: "📜" },
  { label: "הרב כותב תשובה", icon: "✍️" },
];

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function getQuestionCount(): number {
  if (typeof window === "undefined") return 0;
  return parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
}

function incrementQuestionCount(): number {
  const count = getQuestionCount() + 1;
  localStorage.setItem(STORAGE_KEY, String(count));
  return count;
}

export default function Home() {
  const { data: session } = useSession();
  const [question, setQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [sources, setSources] = useState<Source[]>([]);
  const [response, setResponse] = useState("");
  const [error, setError] = useState("");
  const [hasAsked, setHasAsked] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [questionsUsed, setQuestionsUsed] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    setQuestionsUsed(getQuestionCount());
  }, []);
  useEffect(() => {
    if (response && scrollRef.current)
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [response]);

  const freeQuestionsLeft = FREE_QUESTION_LIMIT - questionsUsed;

  const ask = async (q?: string) => {
    const text = (q || question).trim();
    if (!text || isLoading) return;

    // Gate: if not signed in and limit reached, show auth modal
    if (!session && questionsUsed >= FREE_QUESTION_LIMIT) {
      setShowAuthModal(true);
      return;
    }

    if (q) setQuestion(q);
    setIsLoading(true); setStep(1); setSources([]); setResponse(""); setError(""); setHasAsked(true);

    // Increment count for anonymous users before the request
    if (!session) {
      const newCount = incrementQuestionCount();
      setQuestionsUsed(newCount);
    }

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      if (!res.ok) throw new Error();

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() || "";
        for (const part of parts) {
          const line = part.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          try {
            const d = JSON.parse(line.slice(6));
            if (d.type === "step") setStep(d.step);
            else if (d.type === "sources") setSources(d.sources);
            else if (d.type === "token") setResponse((p) => p + d.text);
            else if (d.type === "done") { setIsLoading(false); setStep(0); }
            else if (d.type === "error") { setError(d.message); setIsLoading(false); setStep(0); }
          } catch { /* skip */ }
        }
      }
      setIsLoading(false); setStep(0);
    } catch {
      setError("שגיאה בחיבור לשרת. נסה שוב.");
      setIsLoading(false); setStep(0);
    }
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); }
  };

  const reset = () => {
    setQuestion(""); setResponse(""); setSources([]); setError(""); setHasAsked(false); setStep(0);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  return (
    <main className="h-screen flex flex-col overflow-hidden relative z-10">
      {/* Auth Modal */}
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}

      {/* Gold bar */}
      <div className="gold-bar shrink-0" />

      {/* Header */}
      <header className="text-center pt-3 pb-1 shrink-0">
        <div className="relative inline-block">
          <Image
            src="/logo.png"
            alt="קלוד הרב"
            width={180}
            height={120}
            className="mx-auto"
            priority
          />
          {/* User badge */}
          {session && (
            <button
              onClick={() => signOut()}
              className="absolute top-0 left-0 -translate-x-full mr-2 flex items-center gap-1.5 bg-page-inner border border-frame-light rounded-full px-3 py-1 text-[11px] text-sepia-muted hover:border-gold-pale hover:text-sepia transition-all whitespace-nowrap"
              title="התנתק"
            >
              <span className="w-5 h-5 rounded-full bg-gold/20 flex items-center justify-center text-gold-dark text-[10px] font-bold">
                {session.user?.name?.[0] || "?"}
              </span>
              <span>{session.user?.name?.split(" ")[0]}</span>
            </button>
          )}
        </div>
      </header>

      {/* Input bar */}
      <div className="shrink-0 px-8 max-w-5xl mx-auto w-full pb-2">
        <div className="flex gap-2.5 items-stretch">
          <textarea
            ref={inputRef}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={onKey}
            placeholder="שאל שאלה בהלכה, מחשבה, או פרשנות..."
            disabled={isLoading}
            rows={1}
            className="flex-1 bg-page-inner border border-frame rounded-md px-4 py-2.5 text-sepia text-base placeholder:text-sepia-faint focus:border-gold focus:shadow-[0_0_0_3px_rgba(184,150,46,0.08)] transition-all"
          />
          <button
            onClick={() => ask()}
            disabled={!question.trim() || isLoading}
            className="bg-gold hover:bg-gold-light text-white font-bold px-7 rounded-md transition-all disabled:opacity-25 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isLoading ? (
              <span className="flex items-center gap-1">
                <span className="loading-dot inline-block w-1 h-1 bg-white rounded-full" />
                <span className="loading-dot inline-block w-1 h-1 bg-white rounded-full" />
                <span className="loading-dot inline-block w-1 h-1 bg-white rounded-full" />
              </span>
            ) : "שאל"}
          </button>
          {hasAsked && !isLoading && (
            <button onClick={reset} className="px-4 rounded-md border border-frame text-sepia-muted hover:border-gold-pale hover:text-sepia transition-all text-sm">
              חדש
            </button>
          )}
        </div>

        {/* Free questions remaining indicator */}
        {!session && !isLoading && freeQuestionsLeft > 0 && freeQuestionsLeft < FREE_QUESTION_LIMIT && (
          <p className="text-center text-sepia-faint text-[11px] mt-1.5">
            {freeQuestionsLeft === 1
              ? "נותרה לך שאלה חינם אחת"
              : `נותרו לך ${freeQuestionsLeft} שאלות חינם`}
          </p>
        )}

        {/* Pipeline */}
        {isLoading && (
          <div className="flex items-center justify-center gap-5 mt-2 animate-fade-up">
            {STEPS.map((s, i) => {
              const n = i + 1;
              const active = step === n;
              const done = step > n;
              return (
                <div key={i} className="flex items-center gap-1.5">
                  <span className={`text-xs ${done ? "text-gold" : active ? "text-gold-dark animate-pulse-soft" : "text-sepia-faint/40"}`}>
                    {done ? "✓" : s.icon}
                  </span>
                  <span className={`text-xs ${done ? "text-gold-dark" : active ? "text-sepia" : "text-sepia-faint/40"}`}>
                    {s.label}
                  </span>
                  {i < STEPS.length - 1 && <span className="text-frame mr-2">·</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="shrink-0 mx-8 mb-2 bg-red-50 border border-red-200 rounded-md p-2.5 text-center text-red-700 text-sm animate-fade-up">
          {error}
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-h-0 px-8 max-w-5xl mx-auto w-full">
        {hasAsked ? (
          /* ===== Results: two columns ===== */
          <div className="flex gap-5 h-full pb-2">
            {/* Left: Response */}
            <div className="flex-1 min-h-0 flex flex-col sefer-frame rounded-md overflow-hidden animate-fade-up">
              {/* Frame header */}
              <div className="flex items-center gap-2 px-5 pt-3 pb-2 shrink-0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8a6e20" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
                <h2 className="text-gold-dark font-bold text-[15px]">תשובת הרב</h2>
              </div>
              <div className="h-px bg-frame-light mx-4 shrink-0" />

              <div ref={scrollRef} className="response-text flex-1 overflow-y-auto px-5 py-3 text-sepia leading-[1.85] text-[15px]">
                {response ? (
                  <>
                    {response.split("\n").map((p, i) => (
                      <p key={i} className={p === "" ? "h-2" : ""}>{p}</p>
                    ))}
                    {isLoading && <span className="inline-block w-[3px] h-[18px] bg-gold/50 animate-pulse-soft mr-0.5 align-text-bottom rounded-sm" />}
                  </>
                ) : isLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <span className="text-sepia-faint animate-pulse-soft text-sm">ממתין לתשובה...</span>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right: Sources */}
            <div className="w-72 shrink-0 min-h-0 flex flex-col animate-fade-up" style={{ animationDelay: "0.1s" }}>
              <div className="flex items-center gap-1.5 mb-2 shrink-0 px-1">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8a6e20" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                  <polyline points="14,2 14,8 20,8" />
                </svg>
                <h3 className="text-gold-dark font-bold text-[13px]">מקורות</h3>
                {sources.length > 0 && (
                  <span className="text-sepia-faint text-[11px]">({sources.length})</span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {sources.length > 0 ? sources.map((src, i) => (
                  <a
                    key={i}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block bg-page-inner border border-frame-light rounded-md p-3 hover:border-gold-pale hover:shadow-[0_2px_8px_rgba(184,150,46,0.08)] transition-all"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="text-gold-dark font-bold text-[12px] group-hover:text-gold transition-colors leading-snug">
                        {src.heRef}
                      </h4>
                      <span className="text-sepia-faint/40 group-hover:text-gold transition-colors text-[10px] shrink-0">↗</span>
                    </div>
                    <p className="source-text text-sepia-muted text-[11px] leading-relaxed line-clamp-3">
                      {stripHtml(src.text).slice(0, 120)}…
                    </p>
                  </a>
                )) : isLoading ? (
                  <div className="text-sepia-faint text-[11px] text-center py-6 animate-pulse-soft">מחפש מקורות...</div>
                ) : (
                  <div className="text-sepia-faint text-[11px] text-center py-6">לא נמצאו מקורות</div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ===== Idle: example questions ===== */
          <div className="flex flex-col items-center justify-center h-full animate-fade-up">
            <p className="text-sepia-muted text-sm mb-5">לדוגמה, נסה לשאול:</p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 max-w-2xl w-full">
              {EXAMPLES.map((q, i) => (
                <button
                  key={i}
                  onClick={() => { setQuestion(q); ask(q); }}
                  className="text-right bg-page-inner border border-frame-light rounded-md px-4 py-3 text-sepia-light text-[14px] hover:border-gold-pale hover:text-sepia hover:shadow-[0_2px_8px_rgba(184,150,46,0.06)] transition-all leading-snug"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Decorative bottom */}
            <div className="ornament-sep justify-center mt-8">
              <span className="text-sepia-faint text-[10px]">&#10070;</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer disclaimer */}
      <div className="shrink-0 py-1.5 px-8 text-center">
        <p className="text-sepia-faint text-[10px]">
          אין בתשובות אלו משום פסק הלכה · לשאלות הלכתיות יש לפנות לרב מוסמך · מקורות באדיבות{" "}
          <a href="https://www.sefaria.org" target="_blank" rel="noopener noreferrer" className="text-gold-pale hover:text-gold transition-colors underline underline-offset-2">
            Sefaria.org
          </a>
        </p>
      </div>
    </main>
  );
}
