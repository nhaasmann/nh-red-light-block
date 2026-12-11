import { LeadForm, SpectrumStage } from "@/components/LeadMagnetClient";

export default function HomePage() {
  return (
    <>
      <div className="nh-air" aria-hidden="true">
        <i /><i /><i />
      </div>

      <div className="page">
        <nav className="nav" aria-label="Hauptnavigation">
          <div className="wrap nav-in">
            <a href="#top" className="brand">
              <img src="/icon-192.png" alt="" width={30} height={30} className="brand-icon" />
              <span>NH Lichtschutz</span>
              <span className="brand-sep">
                <img src="/nh-mark-black.svg" alt="" width={16} height={16} style={{ opacity: 0.78 }} />
                Nick Haasmann
              </span>
            </a>
            <div className="nav-links">
              <a href="#vorschau" className="nav-hide-sm">Vorschau</a>
              <a href="#funktionen" className="nav-hide-sm">Funktionen</a>
              <a href="#hintergrund" className="nav-hide-sm">Hintergrund</a>
              <a href="#download" className="btn dark sm">Kostenlos laden</a>
            </div>
          </div>
        </nav>

        <main id="top" className="wrap">
          <header className="hero">
            <img src="/icon-512.png" alt="NH Lichtschutz App-Icon" width={104} height={104} className="hero-icon" />
            <div>
              <span className="kicker">NH · NICK HAASMANN · KOSTENLOSE MAC-APP</span>
            </div>
            <h1>
              Dein Mac am Abend. <em>Ohne Blau und Grün.</em>
            </h1>
            <p className="hero-sub">
              Eine schlanke Menüleisten-App für macOS: regelt abends Blau und Grün auf null, sodass nur noch der rote
              Kanal bleibt — automatisch nach deinem Sonnenuntergang.
            </p>
            <LeadForm idPrefix="hero" />
          </header>

          <SpectrumStage />

          <section id="funktionen" className="sec" aria-labelledby="feat-h">
            <div className="sec-head">
              <span className="kicker">WARUM NUR ROT</span>
              <h2 id="feat-h">Konsequenter als Night Shift. Einfacher als jede Brille.</h2>
              <p>
                Standard-Filter färben den Bildschirm nur warm-gelb und lassen den grünen Kanal offen. NH Lichtschutz
                nimmt Blau und Grün komplett heraus.
              </p>
            </div>
            <div className="bento cols-3">
              <article className="card">
                <span className="card-k">01 · SPEKTRUM</span>
                <h3>Null Blau. Null Grün.</h3>
                <p>
                  Im Nachtmodus werden Blau und Grün auf null gesetzt. Übrig bleibt der rote Kanal — genau dort, wo der
                  Photorezeptor deiner inneren Uhr (Melanopsin, Peak ~480–490 nm) kaum noch reagiert.
                </p>
              </article>
              <article className="card">
                <span className="card-k">02 · RHYTHMUS</span>
                <h3>Folgt deinem Sonnenuntergang</h3>
                <p>
                  30 Minuten vor Sonnenuntergang gleitet der Bildschirm sanft auf Amber, 2 Stunden vor deiner
                  Schlafenszeit auf Nur Rot und morgens zurück auf ungefiltert. Alles lokal berechnet.
                </p>
              </article>
              <article className="card">
                <span className="card-k">03 · KONTROLLE</span>
                <h3>Multi-Display &amp; ein Kurzbefehl</h3>
                <p>
                  Einzelne Referenzmonitore ausschließen, per ⌃⌥⌘R sofort umschalten oder für 1 Stunde pausieren.
                  Inklusive Overlay-Fallback für macOS-HDR-Setups.
                </p>
              </article>
            </div>
          </section>

          <section id="hintergrund" className="sec" aria-labelledby="sci-h">
            <div className="sec-head">
              <span className="kicker">WISSENSCHAFTLICHER HINTERGRUND</span>
              <h2 id="sci-h">Warum Lichtfarbe am Abend eine Rolle spielt</h2>
              <p>
                Das Zeitplan-Modell orientiert sich an veröffentlichten lichtbiologischen Empfehlungen — transparent und
                ohne überzogene Versprechen.
              </p>
            </div>
            <ul className="studies">
              <li>
                <b>480 nm</b>
                <div>
                  <p>Melanopsin-Empfindlichkeit liegt im blau-grünen Bereich (Peak ~480–490 nm).</p>
                  <small>CIE S 026 / International Standard for Melanopic Irradiance</small>
                </div>
              </li>
              <li>
                <b>≥ 3 h</b>
                <div>
                  <p>Konsens-Empfehlung: melanopisches Licht mindestens 3 Stunden vor dem Schlafen deutlich senken.</p>
                  <small>Brown et al., PLOS Biology (2022) — Recommendations for daytime, evening, and nighttime indoor light exposure</small>
                </div>
              </li>
              <li>
                <b>0 %</b>
                <div>
                  <p>Telemetrie oder Cloud-Zwang: NH Lichtschutz läuft vollständig lokal auf deinem Mac.</p>
                  <small>Quitting oder Pause stellt deine normale Farbdarstellung sofort wieder her.</small>
                </div>
              </li>
            </ul>
            <p className="fine">
              Hinweis: Ein Bildschirm kann kein echtes Tageslicht ersetzen — echtes Morgenlicht kommt von draußen. NH
              Lichtschutz ist ein Bildschirm-Werkzeug und keine medizinische Beratung.
            </p>
          </section>

          <section className="sec" aria-label="Notiz von Nick Haasmann">
            <div className="founder">
              <blockquote>
                „Ich wollte ein Werkzeug für den Mac, das abends nicht nur ein bisschen wärmer wird, sondern Blau und
                Grün wirklich abschaltet — ruhig, schnell, ohne Abo und ohne Schnickschnack.“
              </blockquote>
              <img src="/signature.png" alt="Unterschrift Nick Haasmann" className="sig" />
              <cite>
                <b>Nick Haasmann</b> · The Upgrade Protocol
              </cite>
            </div>
          </section>

          <section id="download" className="bottom-cta" aria-labelledby="cta-h">
            <h2 id="cta-h">Hol dir NH Lichtschutz kostenlos für deinen Mac</h2>
            <p>Trag deine E-Mail-Adresse ein — wir senden dir den direkten Download-Link sofort ins Postfach.</p>
            <LeadForm idPrefix="footer" />
          </section>
        </main>

        <footer className="footer wrap">
          <img src="/nh-mark-black.svg" alt="NH" className="footer-mark" />
          <p>© {new Date().getFullYear()} Nick Haasmann</p>
          <div className="footer-links">
            <a href="https://nickhaasmann.com/impressum" target="_blank" rel="noreferrer">Impressum</a>
            <a href="https://nickhaasmann.com/datenschutz" target="_blank" rel="noreferrer">Datenschutz</a>
          </div>
        </footer>
      </div>
    </>
  );
}
