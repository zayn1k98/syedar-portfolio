"use client";

import { useEffect, useRef, useState } from "react";
import { script } from "@/content/case-studies/alumni-connect";
import { Illustration } from "./Parts";
import styles from "./ChatDemo.module.css";

type Message = {
  id: number;
  from: "me" | "them";
  text: string;
  status?: "pending" | "sent";
  quote?: string;
};

const LATENCY = 1100; // the simulated round trip to the server, in ms
const SWIPE = 48; // how far a message must be dragged to become a reply, in px

/**
 * A working sketch of the conversation. Nothing leaves the page: the "server" is a timer.
 * With optimistic updates on, a sent message appears at once as pending and settles when
 * the timer answers. With them off, it appears only after the wait, which is the point.
 */
export function ChatDemo() {
  const [messages, setMessages] = useState<Message[]>(() =>
    script.opening.map((text, i) => ({ id: i, from: "them", text })),
  );
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [optimistic, setOptimistic] = useState(true);
  const [waiting, setWaiting] = useState(false);
  const nextId = useRef(100);
  const sends = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, replyTo]);

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const add = (m: Omit<Message, "id">) => setMessages((all) => [...all, { ...m, id: nextId.current++ }]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || waiting) return;
    const id = nextId.current++;
    const quote = replyTo?.text;
    const first = sends.current++ === 0;
    setDraft("");
    setReplyTo(null);

    if (optimistic) {
      setMessages((all) => [...all, { id, from: "me", text, quote, status: "pending" }]);
    } else {
      setWaiting(true);
    }
    later(() => {
      if (optimistic) {
        setMessages((all) => all.map((m) => (m.id === id ? { ...m, status: "sent" } : m)));
      } else {
        setMessages((all) => [...all, { id, from: "me", text, quote, status: "sent" }]);
        setWaiting(false);
      }
      // The other side answers, a beat after the server has confirmed.
      later(() => {
        add({ from: "them", text: quote ? script.afterReply : first ? script.afterFirst : script.fallback });
        if (first) later(() => add({ from: "them", text: script.nudge }), 900);
      }, 700);
    }, LATENCY);
  }

  function reply(m: Message) {
    setReplyTo(m);
    input.current?.focus();
  }

  // Swipe to reply: drag a message to the right. Vertical scrolling is left alone.
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>, m: Message) {
    if ((e.target as HTMLElement).closest("button")) return;
    const el = e.currentTarget;
    const startX = e.clientX;
    let dx = 0;
    el.setPointerCapture(e.pointerId);
    el.style.transition = "none";
    const move = (ev: PointerEvent) => {
      dx = Math.max(0, Math.min(72, ev.clientX - startX));
      el.style.transform = `translateX(${dx}px)`;
      el.dataset.armed = dx >= SWIPE ? "true" : "false";
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.style.transition = "";
      el.style.transform = "";
      delete el.dataset.armed;
      if (dx >= SWIPE) reply(m);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up, { once: true });
    el.addEventListener("pointercancel", up, { once: true });
  }

  return (
    <figure className={styles.demo}>
      <div className={styles.phone}>
        <p className={`meta ${styles.bar}`}>Conversation</p>

        <div ref={log} className={styles.log} role="log" aria-label="Demo conversation" data-lenis-prevent tabIndex={0}>
          {messages.map((m) => (
            <div key={m.id} className={styles.item} data-from={m.from} onPointerDown={(e) => onPointerDown(e, m)}>
              <div className={styles.bubble} data-status={m.status}>
                {m.quote && <span className={styles.quote}>{m.quote}</span>}
                {m.text}
              </div>
              <div className={`meta ${styles.under}`}>
                {m.from === "me" && <span>{m.status === "pending" ? "Sending…" : "Sent"}</span>}
                <button type="button" className={`hit ${styles.reply}`} onClick={() => reply(m)}>
                  Reply<span className="sr-only"> to: {m.text}</span>
                </button>
              </div>
            </div>
          ))}
          {waiting && <p className={`meta ${styles.waiting}`}>Waiting for the server before showing your message…</p>}
        </div>

        <form className={styles.composer} onSubmit={send}>
          {replyTo && (
            <p className={styles.replying}>
              <span className={styles.quote}>{replyTo.text}</span>
              <button type="button" className={styles.cancel} onClick={() => setReplyTo(null)}>
                <span aria-hidden>×</span>
                <span className="sr-only">Cancel reply</span>
              </button>
            </p>
          )}
          <div className={styles.row}>
            <label className="sr-only" htmlFor="chat-input">
              Message
            </label>
            <input
              id="chat-input"
              ref={input}
              className={styles.input}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message"
              autoComplete="off"
              maxLength={140}
            />
            <button type="submit" className={styles.send} disabled={!draft.trim() || waiting}>
              Send
            </button>
          </div>
        </form>
      </div>

      <button
        type="button"
        className={styles.toggle}
        aria-pressed={optimistic}
        onClick={() => setOptimistic((v) => !v)}
      >
        <span className={styles.switch} aria-hidden />
        Optimistic updates
      </button>
      <Illustration>
        A sketch built for this page, not the app. Nothing you type is sent or stored; the server is a{" "}
        {LATENCY / 1000}-second timer.
      </Illustration>
    </figure>
  );
}
