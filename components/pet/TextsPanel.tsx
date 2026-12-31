"use client";
import { useT } from "@/components/OwnerLanguage";

import { useCallback, useEffect, useRef, useState } from "react";
import OwnerVerify from "./OwnerVerify";
import { formatPhone } from "@/app/lib/phone";

/*
 * "💬 Texts" in the editor (Pro Plus, two-way texting): conversations with
 * clients who replied to a reminder, and a box to text them back.
 * API: /api/site/[siteId]/texts (edit token + owner session).
 */

type Msg = { id: string; direction: "in" | "out"; kind: string; body: string | null; status: string; at: string; read: boolean };
type Conversation = { phone: string; name: string | null; last: Msg; unread: number };
type Usage = { used: number; cap: number };

const secondary = "rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50";
const MAX = 480;
const REFRESH_MS = 20_000;

function when(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function preview(m: Msg, t: (en: string) => string = (s) => s) {
  if (m.kind === "reminder") return m.status === "scheduled" ? t("⏰ Reminder scheduled") : t("⏰ Reminder sent");
  return (m.direction === "out" ? `${t("You:")} ` : "") + (m.body ?? "");
}

export default function TextsPanel({ siteId, editToken, onClose }: { siteId: string; editToken: string; onClose: () => void }) {
  const t = useT();
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [canSend, setCanSend] = useState(false);
  const [phone, setPhone] = useState<string | null>(null);
  const [thread, setThread] = useState<{ name: string | null; messages: Msg[] } | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const api = `/api/site/${encodeURIComponent(siteId)}/texts`;

  const get = useCallback(
    async (query = "") => {
      const res = await fetch(api + query, { headers: { "x-edit-token": editToken }, cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
        setNeedsVerify(true);
        return null;
      }
      if (!res.ok) throw new Error(json?.error || "Couldn't load your texts.");
      setNeedsVerify(false);
      if (json.usage) setUsage(json.usage);
      setCanSend(Boolean(json.canSend));
      return json;
    },
    [api, editToken]
  );

  const loadList = useCallback(async () => {
    try {
      const json = await get();
      if (json) setConversations(json.conversations ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your texts.");
    }
  }, [get]);

  const loadThread = useCallback(
    async (p: string) => {
      try {
        const json = await get(`?phone=${encodeURIComponent(p)}`);
        if (json) {
          setThread({ name: json.name ?? null, messages: json.messages ?? [] });
          setConversations((list) => list?.map((c) => (c.phone === p ? { ...c, unread: 0 } : c)) ?? list);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't load the conversation.");
      }
    },
    [get]
  );

  useEffect(() => {
    loadList();
  }, [loadList]);

  // Keep it fresh while open: new replies show up without reloading.
  useEffect(() => {
    if (needsVerify) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      loadList();
      if (phone) loadThread(phone);
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, [needsVerify, phone, loadList, loadThread]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length]);

  function open(p: string) {
    setPhone(p);
    setThread(null);
    setDraft("");
    setError("");
    loadThread(p);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!phone || !draft.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ phone, body: draft }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't send the text.");
      if (json.usage) setUsage(json.usage);
      setDraft("");
      setThread((t) => (t ? { ...t, messages: [...t.messages, json.message] } : t));
      loadList();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send the text.");
    } finally {
      setSending(false);
    }
  }

  const current = conversations?.find((c) => c.phone === phone);
  const title = thread?.name ?? current?.name ?? (phone ? formatPhone(phone) : "");
  const left = usage ? Math.max(0, usage.cap - usage.used) : null;

  return (
    <div className="fixed inset-0 z-[10001] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label={t("Texts")}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">💬 Texts</h2>
          {usage && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                left === 0 ? "bg-red-50 text-red-700" : usage.used >= usage.cap * 0.8 ? "bg-amber-50 text-amber-800" : "bg-gray-100 text-gray-700"
              }`}
              title={t("Reminders, confirmations and your replies count; a long text counts as 2 or 3. Texts clients send you are free. Resets on the 1st.")}
            >
              {t("{p}% of this month's texts used", { p: Math.min(100, Math.round((usage.used / Math.max(1, usage.cap)) * 100)) })}
            </span>
          )}
        </div>
        <button type="button" onClick={onClose} className={secondary}>
          {t("Close")}
        </button>
      </header>

      {needsVerify ? (
        <div className="mx-auto w-full max-w-xl p-5">
          <OwnerVerify siteId={siteId} onVerified={loadList} />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1">
          {/* Conversations (hidden on phones while a conversation is open) */}
          <aside className={`${phone ? "hidden md:flex" : "flex"} w-full flex-col overflow-y-auto border-r bg-white md:w-80`}>
            {conversations === null && <p className="p-4 text-sm text-gray-500">{t("Loading…")}</p>}
            {conversations?.length === 0 && (
              <div className="space-y-2 p-5 text-sm text-gray-600">
                <p className="font-semibold text-gray-800">{t("No texts yet")}</p>
                <p>{t("When a client replies to a reminder text, the conversation shows up here and we email you.")}</p>
              </div>
            )}
            {conversations?.map((c) => (
              <button
                key={c.phone}
                type="button"
                onClick={() => open(c.phone)}
                className={`flex flex-col gap-0.5 border-b px-4 py-3 text-left hover:bg-gray-50 ${c.phone === phone ? "bg-indigo-50" : ""}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className={`truncate text-sm ${c.unread ? "font-bold text-gray-900" : "font-medium text-gray-800"}`}>
                    {c.name ?? formatPhone(c.phone)}
                  </span>
                  <span className="shrink-0 text-xs text-gray-400">{when(c.last.at)}</span>
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className={`truncate text-xs ${c.unread ? "text-gray-800" : "text-gray-500"}`}>{preview(c.last, t)}</span>
                  {c.unread > 0 && (
                    <span className="shrink-0 rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold text-white">{c.unread}</span>
                  )}
                </span>
              </button>
            ))}
          </aside>

          {/* Conversation */}
          <section className={`${phone ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
            {!phone ? (
              <p className="m-auto p-6 text-sm text-gray-500">{t("Pick a conversation.")}</p>
            ) : (
              <>
                <div className="flex items-center gap-3 border-b bg-white px-4 py-2.5">
                  <button type="button" onClick={() => setPhone(null)} className={`${secondary} md:hidden`}>
                    {t("← Back")}
                  </button>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{title}</p>
                    {(thread?.name ?? current?.name) && <p className="text-xs text-gray-500">{formatPhone(phone)}</p>}
                  </div>
                  <a href={`tel:${phone}`} className={`${secondary} ml-auto`}>
                    📞 Call
                  </a>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto p-4">
                  {!thread && <p className="text-sm text-gray-500">{t("Loading…")}</p>}
                  {thread?.messages.map((m) =>
                    m.kind === "reminder" ? (
                      <div key={m.id} className="mx-auto max-w-md rounded-xl bg-gray-100 px-3 py-2 text-center text-xs text-gray-600">
                        ⏰ {m.status === "scheduled" ? t("Reminder scheduled for") : t("Reminder sent")} {when(m.at)}
                        {m.body && <span className="mt-1 block text-gray-500">{m.body}</span>}
                      </div>
                    ) : (
                      <div key={m.id} className={`flex ${m.direction === "out" ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${
                            m.direction === "out" ? "bg-indigo-600 text-white" : "bg-white text-gray-900 ring-1 ring-gray-200"
                          } ${m.status === "failed" ? "opacity-60" : ""}`}
                        >
                          {m.body}
                          <span className={`mt-1 block text-[11px] ${m.direction === "out" ? "text-indigo-100" : "text-gray-400"}`}>
                            {when(m.at)}
                            {m.status === "failed" ? ` · ${t("not sent")}` : ""}
                          </span>
                        </div>
                      </div>
                    )
                  )}
                  <div ref={bottom} />
                </div>

                {error && <p className="mx-4 mb-2 rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{error}</p>}

                {canSend ? (
                  <form onSubmit={send} className="flex items-end gap-2 border-t bg-white p-3">
                    <div className="flex-1">
                      <textarea
                        value={draft}
                        onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) send(e);
                        }}
                        rows={2}
                        placeholder={t("Write a text…")}
                        className="w-full resize-none rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                      <p className="mt-0.5 text-[11px] text-gray-400">
                        {draft.length}/{MAX} · {t("counts as 1 of your monthly texts")}
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={sending || !draft.trim() || left === 0}
                      className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {sending ? t("Sending…") : t("Send")}
                    </button>
                  </form>
                ) : (
                  <p className="border-t bg-white p-3 text-sm text-gray-600">
                    {t("Replying from here is part of Pro Plus. You can still call or text this client from your own phone.")}
                  </p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
