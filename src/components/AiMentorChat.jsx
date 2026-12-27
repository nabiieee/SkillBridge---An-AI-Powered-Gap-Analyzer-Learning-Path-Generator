import { useEffect, useRef, useState } from "react";
import { getUserMentorChat, saveUserMentorChat } from "../data/store.js";
import { sanitizeStoredText } from "../data/privacy.js";
import {
  fetchSupabaseUserData,
  saveSupabaseUserData,
  supabaseConfigured,
} from "../data/cloudStore.js";
import {
  MENTOR_SUGGESTIONS,
  buildMentorContext,
  buildMentorGreeting,
  generateMentorReply,
} from "../data/mentorEngine.js";

function createMessage(role, text, kind = "chat") {
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    text,
    kind,
    created_at: new Date().toISOString(),
  };
}

export default function AiMentorChat({ dark, user, skillReport, interviewPrep, streakData }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [persistenceError, setPersistenceError] = useState("");
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimer = useRef(null);
  const requestRef = useRef(0);
  const context = buildMentorContext({
    user,
    report: skillReport,
    interviewPrep,
    streak: streakData,
  });

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;
    async function restoreChat() {
      let stored = null;
      if (supabaseConfigured) {
        try {
          stored = await fetchSupabaseUserData(user.id, "mentor_chat");
          setPersistenceError("");
        } catch (error) {
          setPersistenceError(`Chat sync unavailable; using this browser temporarily. ${error.message || ""}`);
        }
      }
      if (!stored) stored = getUserMentorChat(user.id);
      if (!active) return;
      const greetingOnly =
        stored?.messages?.length === 1 &&
        stored.messages[0]?.role === "assistant" &&
        stored.messages[0]?.kind === "greeting";

      if (!stored?.messages?.length || (greetingOnly && stored.context_key !== context.contextKey)) {
        await persist([createMessage("assistant", buildMentorGreeting(context), "greeting")]);
      } else {
        setMessages(stored.messages);
      }
    }
    void restoreChat();

    return () => {
      active = false;
      if (typingTimer.current) window.clearTimeout(typingTimer.current);
    };
    // Refresh the opening line when this user's report changes and they have not chatted yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, context.contextKey]);

  useEffect(() => {
    if (!open) return undefined;
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 50);
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, messages, typing]);

  async function persist(nextMessages) {
    const storedMessages = nextMessages
      .filter((message) => message && (message.role === "user" || message.role === "assistant") && message.text)
      .slice(-80)
      .map((message) => ({
        id: String(message.id || `msg-${Date.now()}`),
        role: message.role,
        text: sanitizeStoredText(message.text),
        kind: message.kind || "chat",
        created_at: message.created_at || new Date().toISOString(),
      }));
    const record = {
      user_id: user.id,
      context_key: context.contextKey,
      messages: storedMessages,
      updated_at: new Date().toISOString(),
    };
    setMessages(storedMessages);
    try {
      if (supabaseConfigured) await saveSupabaseUserData(user.id, "mentor_chat", record);
      else saveUserMentorChat(user.id, { contextKey: context.contextKey, messages: storedMessages });
      setPersistenceError("");
    } catch (error) {
      saveUserMentorChat(user.id, { contextKey: context.contextKey, messages: storedMessages });
      setPersistenceError(`Chat sync unavailable; using this browser temporarily. ${error.message || ""}`);
    }
    return storedMessages;
  }

  function sendText(rawText) {
    const text = String(rawText || "").trim();
    if (!text || typing || !user?.id) return;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    const userMessage = createMessage("user", text);
    const history = [...messages, userMessage];
    void persist(history);
    setDraft("");
    setTyping(true);

    if (typingTimer.current) window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => {
      if (requestRef.current !== requestId) return;
      const reply = generateMentorReply(text, context, history);
      void persist([...history, createMessage("assistant", reply)]);
      setTyping(false);
    }, 700);
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendText(draft);
  }

  function handleClear() {
    if (!user?.id || typing) return;
    requestRef.current += 1;
    if (typingTimer.current) window.clearTimeout(typingTimer.current);
    setTyping(false);
    const greeting = createMessage("assistant", buildMentorGreeting(context), "greeting");
    void persist([greeting]);
    setDraft("");
  }

  const panelClass = dark
    ? "border-sky-500/35 bg-[#0b1020] text-[#e8eaf2] shadow-[0_0_40px_rgba(14,165,233,0.18)]"
    : "border-sky-300 bg-white text-slate-900 shadow-[0_12px_40px_rgba(14,165,233,0.18)]";
  const assistantBubble = dark
    ? "bg-[#1a2236] text-[#e8eaf2] border border-[#2a3654]"
    : "bg-slate-100 text-slate-800 border border-slate-200";
  const chipClass = dark
    ? "border-sky-500/30 bg-[#10182c] text-sky-200 hover:border-sky-400/70 hover:bg-sky-500/10"
    : "border-sky-200 bg-sky-50 text-sky-800 hover:border-sky-400";

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`fixed bottom-6 right-4 sm:bottom-8 sm:right-8 z-40 inline-flex items-center gap-2.5 rounded-full border px-4 py-3 text-sm font-display font-600 glow-accent cursor-pointer transition-transform hover:-translate-y-0.5 ${
            dark
              ? "border-sky-400/60 bg-[#0f1628] text-sky-100"
              : "border-sky-500 bg-white text-slate-900"
          }`}
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sky-300" />
          </span>
          Ask AI Mentor 🤖
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-mentor-title"
          className={`fixed inset-0 z-50 flex flex-col border sm:inset-y-4 sm:right-4 sm:left-auto sm:w-[min(420px,calc(100vw-2rem))] sm:rounded-2xl ${panelClass}`}
        >
          <header className={`flex items-start justify-between gap-3 border-b px-4 py-3 ${dark ? "border-[#1e2a4a]" : "border-slate-200"}`}>
            <div className="min-w-0">
              <h2 id="ai-mentor-title" className="font-display text-lg font-700">
                AI Mentor
              </h2>
              <p className={`text-xs mt-0.5 ${dark ? "text-[#8ea0c8]" : "text-slate-500"}`}>
                {context.hasReport
                  ? `${context.matchPercent}% match · ${context.targetRole} · ${context.completedTasks}/${context.totalTasks} tasks`
                  : `${context.firstName} · skill report not saved yet`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleClear}
                disabled={typing}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-50 ${
                  dark ? "border-[#2a3654] text-[#c5d0ea] hover:border-sky-500/50" : "border-slate-200 text-slate-600 hover:border-sky-400"
                }`}
              >
                Clear Chat
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  dark ? "border-sky-500/40 text-sky-200 hover:bg-sky-500/10" : "border-sky-300 text-sky-800 hover:bg-sky-50"
                }`}
                aria-label="Close AI Mentor"
              >
                Close
              </button>
            </div>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
            {persistenceError && (
              <p role="status" className="text-xs text-amber-400">{persistenceError}</p>
            )}
            {messages.map((message) => {
              const isUser = message.role === "user";
              return (
                <div key={message.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser ? "bg-sky-600 text-white rounded-br-md" : `${assistantBubble} rounded-bl-md`
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              );
            })}
            {typing && (
              <div className="flex justify-start">
                <div className={`rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm tracking-widest ${assistantBubble}`} aria-label="AI Mentor is thinking">
                  ...
                </div>
              </div>
            )}
          </div>

          <div className={`border-t px-4 pt-3 pb-3 ${dark ? "border-[#1e2a4a]" : "border-slate-200"}`}>
            <div className="flex gap-2 overflow-x-auto pb-2" aria-label="Suggested questions">
              {MENTOR_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={typing}
                  onClick={() => sendText(suggestion)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium cursor-pointer disabled:opacity-50 ${chipClass}`}
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <label htmlFor="ai-mentor-input" className="sr-only">
                Ask AI Mentor
              </label>
              <input
                id="ai-mentor-input"
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder='Ask anything, e.g. "How should I learn API?"'
                disabled={typing}
                className={`min-w-0 flex-1 rounded-xl border px-3 py-2.5 text-sm outline-none ${
                  dark
                    ? "border-[#2a3654] bg-[#0a0f1f] text-white placeholder-[#667599] focus:border-sky-500"
                    : "border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:border-sky-500"
                }`}
              />
              <button
                type="submit"
                disabled={typing || !draft.trim()}
                className="rounded-xl bg-sky-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50 cursor-pointer"
              >
                Send
              </button>
            </form>
            <p className={`mt-2 text-[10px] ${dark ? "text-[#6d7c9e]" : "text-slate-400"}`}>
              AI Mentor can make mistakes, verify important info.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
