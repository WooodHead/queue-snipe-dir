import { useState, type FormEvent } from "react";
import type { SiteLocale } from "../lib/i18n-prefix-seo";
import { labels } from "../lib/labels";
import { createUuid } from "../lib/shared-kit/bot-and-behavior";
import { useEscapeKey } from "../lib/shared-kit/ux-hooks";
import { trackEvent } from "../lib/telemetry";

export function FeedbackModal({ locale, onClose }: { locale: SiteLocale; onClose: () => void }) {
  const t = labels(locale);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "err">("idle");
  useEscapeKey(true, onClose);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("busy");
    try {
      const r = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: createUuid(),
          message,
          email,
          locale,
          category: "other",
          website: "",
        }),
      });
      if (!r.ok) { setStatus("err"); return; }
      trackEvent("feedback_sent", "modal");
      setStatus("done");
    } catch {
      setStatus("err");
    }
  };

  return (
    <div className="qs-backdrop" role="dialog" aria-modal="true" aria-label={t.feedbackTitle} onClick={onClose}>
      <form className="qs-modal" onClick={(e) => e.stopPropagation()} onSubmit={onSubmit}>
        <h2>{t.feedbackTitle}</h2>
        {status === "done" ? (
          <>
            <p>{t.feedbackSent}</p>
            <button type="button" className="qs-btn-primary" onClick={onClose}>OK</button>
          </>
        ) : (
          <>
            <div className="qs-field">
              <label htmlFor="qs-fb-email">{t.feedbackEmail}</label>
              <input id="qs-fb-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="qs-field">
              <label htmlFor="qs-fb-msg">{t.feedbackMsg}</label>
              <textarea id="qs-fb-msg" required minLength={5} value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
            {status === "err" && <p style={{ color: "#9f1239", margin: 0, fontSize: 13 }}>Unable to send right now.</p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button type="button" className="qs-btn-outline" onClick={onClose}>Cancel</button>
              <button type="submit" className="qs-btn-primary" disabled={status === "busy"}>{t.feedbackSend}</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
