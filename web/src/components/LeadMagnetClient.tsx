"use client";

import { useState, type FormEvent } from "react";

export function filterGains(level: number): { r: number; g: number; b: number; melanopicPct: number } {
  const t = Math.min(Math.max(level, 0), 1);
  let r = 1;
  let g = 1;
  let b = 1;
  if (t <= 0.5) {
    const k = t * 2;
    g = 1 + (0.55 - 1) * k;
    b = 1 + (0.15 - 1) * k;
  } else {
    const k = (t - 0.5) * 2;
    g = 0.55 * (1 - k);
    b = 0.15 * (1 - k);
  }
  const melanopicPct = Math.round(
    (0.01 * Math.pow(r, 2.2) + 0.37 * Math.pow(g, 2.2) + 0.62 * Math.pow(b, 2.2)) * 100,
  );
  return { r, g, b, melanopicPct };
}

export function LeadForm({ idPrefix }: { idPrefix: string }) {
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ msg: string; field?: string } | null>(null);
  const [done, setDone] = useState<{ mode: string } | null>(null);

  const errId = `${idPrefix}-err`;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          email,
          consent,
          company,
          utmSource: params.get("utm_source"),
          utmCampaign: params.get("utm_campaign"),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; field?: string; mode?: string };
      if (!res.ok || !data.ok) {
        setError({ msg: data.error || "Etwas ist schiefgelaufen. Bitte prüfe deine Eingabe.", field: data.field });
        return;
      }
      setDone({ mode: data.mode || "sent" });
    } catch {
      setError({ msg: "Verbindung fehlgeschlagen. Bitte versuche es gleich noch einmal." });
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="lead-card" role="status" aria-live="polite">
        <div className="lead-ok">
          {done.mode === "dry-run" ? (
            <>
              <strong>Vorschau-Modus aktiv — kein E-Mail-Versand ausgeführt.</strong>
              <p>
                Deine Eingabe wurde erfolgreich geprüft. Sobald der Live-Versand auf{" "}
                <code>lichtschutz.nickhaasmann.com</code> aktiviert ist, geht hier sofort die Download-Mail raus.
              </p>
            </>
          ) : (
            <>
              <strong>Prüfe dein Postfach — dein Download-Link ist unterwegs.</strong>
              <p>
                Wir haben dir den einmaligen Download-Link für <strong>NH Lichtschutz (macOS)</strong> geschickt. Schau
                bei Bedarf kurz im Spam- oder Werbung-Ordner nach.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <form className="lead-card" onSubmit={onSubmit} noValidate>
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hp-field"
        value={company}
        onChange={(e) => setCompany(e.target.value)}
      />
      <div className="lead-row">
        <div className="field-group">
          <label htmlFor={`${idPrefix}-name`} className="field-label">
            Vorname (optional)
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            name="firstName"
            autoComplete="given-name"
            placeholder="Alex"
            className="field"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </div>
        <div className="field-group">
          <label htmlFor={`${idPrefix}-email`} className="field-label">
            E-Mail-Adresse *
          </label>
          <input
            id={`${idPrefix}-email`}
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="deine@email.de"
            aria-invalid={error?.field === "email" ? "true" : undefined}
            aria-describedby={error?.field === "email" ? errId : undefined}
            className="field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>
      <label className="consent" htmlFor={`${idPrefix}-consent`}>
        <input
          id={`${idPrefix}-consent`}
          type="checkbox"
          required
          aria-invalid={error?.field === "consent" ? "true" : undefined}
          aria-describedby={error?.field === "consent" ? errId : undefined}
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>
          Ich möchte den kostenlosen Download-Link für NH Lichtschutz einmalig per E-Mail erhalten (kein Newsletter) und
          stimme der Verarbeitung gemäß Datenschutzhinweis zu.
        </span>
      </label>
      <div className="lead-submit-row">
        <button type="submit" className="btn dark" disabled={submitting}>
          {submitting ? "Link wird gesendet…" : "Kostenlosen Mac-Download anfordern"}
        </button>
      </div>
      {error && (
        <p id={errId} className="lead-err" role="alert">
          {error.msg}
        </p>
      )}
      <p className="lead-meta">Kostenlos · macOS 14+ (Apple Silicon &amp; Intel) · läuft 100 % lokal</p>
    </form>
  );
}

const PRESETS = [
  { id: "day", label: "Ungefiltert", level: 0 },
  { id: "amber", label: "Abend (Amber)", level: 0.5 },
  { id: "red", label: "Nacht (Nur Rot)", level: 1.0 },
] as const;

export function SpectrumStage() {
  const [strength, setStrength] = useState(0.5);
  const { r, g, b, melanopicPct } = filterGains(strength);
  const pct = Math.round(strength * 100);
  const phaseLabel = pct < 15 ? "Ungefiltert" : pct < 85 ? "Amber" : "Nur Rot";
  const tint = `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;

  return (
    <section id="vorschau" className="stage" aria-labelledby="stage-h">
      <div className="stage-glow" style={{ opacity: 0.18 + strength * 0.72 }} aria-hidden="true" />
      <div className="stage-head">
        <div>
          <h2 id="stage-h">So verändert sich dein Mac-Bildschirm</h2>
          <p>Ziehe den Regler von ungefiltert über Amber bis Nur Rot (Modellrechnung, keine Sensormessung).</p>
        </div>
        <div className="presets" role="group" aria-label="Filterstufen">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="preset"
              aria-pressed={Math.abs(strength - p.level) < 0.04}
              onClick={() => setStrength(p.level)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="sim-grid">
        <div className="screen" aria-hidden="true">
          <div className="screen-bar">
            <i /><i /><i />
          </div>
          <div className="screen-doc">
            <h3>Dein Bildschirm um 21:30 Uhr</h3>
            <div className="screen-line" style={{ width: "86%" }} />
            <div className="screen-line" style={{ width: "62%" }} />
            <div className="screen-photo" />
            <div className="screen-chips">
              <span /><span /><span />
            </div>
          </div>
          <div className="screen-tint" style={{ background: tint }} />
        </div>

        <div className="meter">
          <div className="readout">
            <strong>{melanopicPct}%</strong>
            <span>geschätztes melanopisches Licht vs. ungefiltert (Modell)</span>
          </div>

          <div className="channels">
            <div className="ch">
              <span>BLAU</span>
              <div className="ch-track">
                <div className="ch-fill" style={{ width: `${Math.round(b * 100)}%`, background: "#3B82F6" }} />
              </div>
              <span className="ch-val">{Math.round(b * 100)}%</span>
            </div>
            <div className="ch">
              <span>GRÜN</span>
              <div className="ch-track">
                <div className="ch-fill" style={{ width: `${Math.round(g * 100)}%`, background: "#22C55E" }} />
              </div>
              <span className="ch-val">{Math.round(g * 100)}%</span>
            </div>
            <div className="ch">
              <span>ROT</span>
              <div className="ch-track">
                <div className="ch-fill" style={{ width: `${Math.round(r * 100)}%`, background: "#E84220" }} />
              </div>
              <span className="ch-val">{Math.round(r * 100)}%</span>
            </div>
          </div>

          <div className="slider-wrap">
            <label htmlFor="sim-slider" className="slider-lbl">
              <span>Filterstärke</span>
              <span style={{ fontFamily: "var(--mono)" }}>{pct}%</span>
            </label>
            <input
              id="sim-slider"
              type="range"
              min={0}
              max={100}
              value={pct}
              aria-valuetext={`${pct} % · ${phaseLabel}`}
              onChange={(e) => setStrength(Number(e.target.value) / 100)}
              className="range"
            />
            <div className="slider-ends">
              <span>Ungefiltert</span>
              <span>Amber</span>
              <span>Nur Rot</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
