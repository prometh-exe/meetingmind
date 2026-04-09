import { useState, useEffect, useRef } from "react";

/* ─── DESIGN TOKENS ──────────────────────────────────────────────
   Palette: YC Startup School India
   • Hero bg:    #C84B1A  (burnt orange)
   • Page bg:    #EDE8DC  (warm cream)
   • Dark:       #2B1F0E  (near-black brown)
   • Cream text: #EDE8DC
   Typography:
   • Display:    'Bebas Neue' — massive condensed uppercase
   • Body/UI:    'IBM Plex Mono' — matches YC code-watermark aesthetic
─────────────────────────────────────────────────────────────────── */

const CODE_WATERMARK = `function runAgentPipeline(transcript) {
  const state = {};
  state.participants = speakerAgent(transcript);
  state.segments     = contextAgent(transcript, state);
  state.decisions    = decisionAgent(transcript, state);
  state.actions      = actionAgent(transcript, state);
  const [owned, prioritized] = await Promise.all([
    ownershipAgent(transcript, state),
    priorityAgent(transcript, state),
  ]);
  state.actions   = mergeOwnerPriority(owned, prioritized);
  state.summary   = summaryAgent(transcript, state);
  return validationAgent(state);
}

interface ActionItem {
  id:        string;
  task:      string;
  owner_id:  string;
  priority:  "critical" | "high" | "medium" | "low";
  deadline:  string;
  deadline_confidence: "explicit" | "inferred" | "none";
  source_quote: string;
  status:    "open";
  tags:      string[];
}

class SpeakerAgent {
  resolve(aliases: string[]): Participant {
    return this.canonicalize(aliases);
  }
  computeWeight(words: number, total: number): number {
    return Math.round((words / total) * 100);
  }
}

interface MeetingIntelligenceReport {
  metadata: { title: string; date: string; estimated_duration: string; };
  participants: Participant[];
  summary: { executive: string; sentiment: string; };
  key_decisions: Decision[];
  action_items: ActionItem[];
  risks_and_blockers: Risk[];
  agent_trace: AgentTrace[];
}`;

const FEATURES = [
  {
    num: "01",
    tag: "/SPEAKER INTELLIGENCE",
    headline: "KNOWS WHO\nSAID WHAT.",
    body: "The Speaker ID Agent resolves every alias, pronoun, and informal reference to a canonical identity. Sam, Samuel, and \"he\" become one person. Roles inferred from context — no manual tagging.",
    items: ["Alias resolution", "Role inference", "Speaking weight %", "Handles unlabeled voices"],
    bg: "#EDE8DC",
    textColor: "#2B1F0E",
    accentColor: "#C84B1A",
    watermark: false,
  },
  {
    num: "02",
    tag: "/DECISION EXTRACTION",
    headline: "DECISIONS,\nNOT NOISE.",
    body: "Most tools summarize everything. Ours distinguishes finalized decisions from open discussions. Every decision ships with the verbatim quote that sealed it and the IDs of who made it.",
    items: ["Finalized only — no maybes", "Source quote attached", "Impact rated H / M / L", "Deferred items flagged"],
    bg: "#C84B1A",
    textColor: "#EDE8DC",
    accentColor: "rgba(237,232,220,0.45)",
    watermark: true,
  },
  {
    num: "03",
    tag: "/ACTION ITEMS",
    headline: "EVERY TASK.\nEVERY OWNER.",
    body: "Vague notes become verb-first, measurable tasks. Two agents run in parallel — one assigns owners, one sets priorities — then merge. Unowned items are flagged, never silently dropped.",
    items: ["Explicit + implicit tasks", "Verb-first rewrites", "Owner assigned by 4 rules", "Priority: critical → low"],
    bg: "#EDE8DC",
    textColor: "#2B1F0E",
    accentColor: "#C84B1A",
    watermark: false,
  },
  {
    num: "04",
    tag: "/RISK RADAR",
    headline: "SPOTS BLOCKERS\nEARLY.",
    body: "The Priority & Risk Agent surfaces unowned tasks, decisions with no follow-through, and dependency chains that could stall your project. It catches what the room glossed over.",
    items: ["Missing ownership flagged", "Dependency chains mapped", "Severity: critical → low", "Mitigation suggested"],
    bg: "#2B1F0E",
    textColor: "#EDE8DC",
    accentColor: "#C84B1A",
    watermark: true,
  },
  {
    num: "05",
    tag: "/AGENT TRACE",
    headline: "FULLY\nAUDITABLE.",
    body: "Eight agents, every inference logged. The trace shows exactly what each agent found, changed, or flagged — with duration in ms. You trust the output because you can verify it.",
    items: ["8 agents traced", "Status: success / warn / error", "Duration per agent in ms", "Partial reports on failure"],
    bg: "#C84B1A",
    textColor: "#EDE8DC",
    accentColor: "rgba(237,232,220,0.45)",
    watermark: true,
  },
];

function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.intersectionRatio >= threshold) setVisible(true); },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

function FeatureSection({ feature, index }) {
  const [ref, visible] = useInView(0.15);

  return (
    <section
      ref={ref}
      style={{
        background: feature.bg,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "80px 48px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {feature.watermark && (
        <pre style={{
          position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 11, lineHeight: 1.8,
          color: feature.bg === "#2B1F0E"
            ? "rgba(237,232,220,0.05)"
            : "rgba(237,232,220,0.07)",
          padding: "60px 48px",
          overflow: "hidden", pointerEvents: "none",
          whiteSpace: "pre-wrap", wordBreak: "break-all",
          margin: 0, zIndex: 0,
        }}>{CODE_WATERMARK}</pre>
      )}

      {/* Vertical stripes */}
      {[20, 40, 60, 80].map(pct => (
        <div key={pct} style={{
          position: "absolute", top: 0, bottom: 0, left: `${pct}%`,
          width: 1,
          background: feature.bg === "#EDE8DC"
            ? "rgba(43,31,14,0.05)"
            : "rgba(237,232,220,0.04)",
          pointerEvents: "none", zIndex: 0,
        }} />
      ))}

      <div style={{ maxWidth: 1200, margin: "0 auto", width: "100%", position: "relative", zIndex: 1 }}>
        {/* Tag line */}
        <div style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 11, letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: feature.accentColor,
          marginBottom: 44,
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0)" : "translateY(16px)",
          transition: "all 0.5s ease",
        }}>{feature.tag}</div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "60px 80px",
          alignItems: "start",
        }}>
          {/* Headline */}
          <h2 style={{
            fontFamily: "'Bebas Neue', 'Arial Black', sans-serif",
            fontSize: "clamp(64px, 8vw, 112px)",
            fontWeight: 400,
            lineHeight: 0.9,
            letterSpacing: "0.01em",
            color: feature.textColor,
            whiteSpace: "pre-line",
            margin: 0,
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(48px)",
            transition: "all 0.75s cubic-bezier(.22,1,.36,1) 0.05s",
          }}>
            {feature.headline}
          </h2>

          {/* Body + list */}
          <div style={{
            paddingTop: 6,
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(32px)",
            transition: "all 0.75s cubic-bezier(.22,1,.36,1) 0.15s",
          }}>
            <p style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 14, lineHeight: 1.85,
              color: feature.textColor,
              opacity: 0.72,
              margin: "0 0 36px",
              maxWidth: 460,
            }}>{feature.body}</p>

            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              {feature.items.map((item, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "center", gap: 14,
                  opacity: visible ? 1 : 0,
                  transform: visible ? "translateX(0)" : "translateX(-20px)",
                  transition: `all 0.5s cubic-bezier(.22,1,.36,1) ${0.28 + i * 0.075}s`,
                }}>
                  <span style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 14, color: feature.accentColor,
                    lineHeight: 1,
                  }}>—</span>
                  <span style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 12, letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: feature.textColor,
                    opacity: 0.88,
                  }}>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── AUTH MODAL ────────────────────────────────────────────────── */
function AuthModal({ mode, onClose, onSubmit }) {
  const [isLogin, setIsLogin] = useState(mode === "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const overlayRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      setError("Please enter a valid email address");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    // Simulate a short delay for auth
    setTimeout(() => {
      onSubmit({ email, password, type: isLogin ? "login" : "register" });
    }, 600);
  };

  return (
    <div
      ref={overlayRef}
      onClick={(e) => e.target === overlayRef.current && onClose()}
      style={{
        position: "fixed", inset: 0, zIndex: 500,
        background: "rgba(43,31,14,0.55)",
        backdropFilter: "blur(8px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        animation: "fadeUp 0.3s ease",
        padding: 20,
      }}
    >
      <div style={{
        width: "100%", maxWidth: 420,
        background: "#EDE8DC",
        borderRadius: 20,
        padding: "44px 36px 36px",
        boxShadow: "0 24px 80px rgba(43,31,14,0.25)",
        position: "relative",
      }}>
        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            position: "absolute", top: 16, right: 16,
            width: 32, height: 32, borderRadius: "50%",
            border: "1.5px solid rgba(43,31,14,0.15)",
            background: "transparent", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "rgba(43,31,14,0.4)", fontSize: 16,
            transition: "all 0.15s",
          }}
          onMouseOver={e => { e.target.style.borderColor = "#C84B1A"; e.target.style.color = "#C84B1A"; }}
          onMouseOut={e => { e.target.style.borderColor = "rgba(43,31,14,0.15)"; e.target.style.color = "rgba(43,31,14,0.4)"; }}
        >✕</button>

        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <div style={{
            width: 28, height: 28, background: "#C84B1A", borderRadius: 4,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, color: "#EDE8DC",
          }}>M</div>
          <span style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: 28, color: "#C84B1A", letterSpacing: "0.02em",
          }}>MEETINGMIND</span>
        </div>

        {/* Tab toggle */}
        <div style={{
          display: "flex", gap: 0, marginBottom: 28,
          borderBottom: "1.5px solid rgba(43,31,14,0.1)",
        }}>
          {["Register", "Sign In"].map((label, i) => {
            const active = (i === 0 && !isLogin) || (i === 1 && isLogin);
            return (
              <button key={label}
                onClick={() => { setIsLogin(i === 1); setError(""); }}
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase",
                  padding: "12px 0", marginRight: 24,
                  background: "none", border: "none", cursor: "pointer",
                  color: active ? "#C84B1A" : "rgba(43,31,14,0.4)",
                  borderBottom: active ? "2px solid #C84B1A" : "2px solid transparent",
                  marginBottom: "-1.5px", fontWeight: active ? 600 : 400,
                  transition: "all 0.15s",
                }}
              >{label}</button>
            );
          })}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase",
              color: "rgba(43,31,14,0.5)", display: "block", marginBottom: 6,
            }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
              style={{
                width: "100%", padding: "12px 14px",
                background: "rgba(255,255,255,0.6)",
                border: "1.5px solid rgba(43,31,14,0.12)",
                borderRadius: 10,
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 13, color: "#2B1F0E",
                outline: "none", transition: "border-color 0.15s",
              }}
              onFocus={e => e.target.style.borderColor = "#C84B1A"}
              onBlur={e => e.target.style.borderColor = "rgba(43,31,14,0.12)"}
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase",
              color: "rgba(43,31,14,0.5)", display: "block", marginBottom: 6,
            }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={isLogin ? "Enter your password" : "Min 6 characters"}
              required
              minLength={6}
              style={{
                width: "100%", padding: "12px 14px",
                background: "rgba(255,255,255,0.6)",
                border: "1.5px solid rgba(43,31,14,0.12)",
                borderRadius: 10,
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 13, color: "#2B1F0E",
                outline: "none", transition: "border-color 0.15s",
              }}
              onFocus={e => e.target.style.borderColor = "#C84B1A"}
              onBlur={e => e.target.style.borderColor = "rgba(43,31,14,0.12)"}
            />
          </div>

          {error && (
            <div style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 11, color: "#C0392B",
              background: "rgba(192,57,43,0.08)",
              borderRadius: 8, padding: "8px 12px",
              marginBottom: 16,
            }}>{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%", padding: "14px",
              background: loading ? "rgba(200,75,26,0.6)" : "#C84B1A",
              color: "#EDE8DC", border: "none", borderRadius: 10,
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 12, fontWeight: 600,
              letterSpacing: "0.08em", textTransform: "uppercase",
              cursor: loading ? "wait" : "pointer",
              transition: "all 0.15s",
            }}
            onMouseOver={e => !loading && (e.target.style.background = "#A83D14")}
            onMouseOut={e => !loading && (e.target.style.background = "#C84B1A")}
          >
            {loading ? "AUTHENTICATING..." : isLogin ? "SIGN IN →" : "CREATE ACCOUNT →"}
          </button>
        </form>

        <p style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 10, color: "rgba(43,31,14,0.35)",
          textAlign: "center", marginTop: 18, letterSpacing: "0.05em",
        }}>
          {isLogin
            ? "Meeting reports will be emailed to your registered address"
            : "Your meeting reports will be emailed to this address"
          }
        </p>
      </div>
    </div>
  );
}

/* ─── MAIN LANDING PAGE ────────────────────────────────────────── */
export default function LandingPage({ onAuth }) {
  const [scrolled, setScrolled] = useState(false);
  const [heroMounted, setHeroMounted] = useState(false);
  const [aboutRef, aboutVisible] = useInView(0.15);
  const [howRef, howVisible] = useInView(0.15);
  const [ctaRef, ctaVisible] = useInView(0.25);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("register");

  useEffect(() => {
    setHeroMounted(true);
    const h = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openModal = (mode) => {
    setModalMode(mode);
    setShowModal(true);
  };

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", overflowX: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=IBM+Plex+Mono:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap');

        .landing-root *, .landing-root *::before, .landing-root *::after { box-sizing: border-box; }

        .landing-root ::-webkit-scrollbar { width: 3px; }
        .landing-root ::-webkit-scrollbar-track { background: #EDE8DC; }
        .landing-root ::-webkit-scrollbar-thumb { background: #C84B1A; border-radius: 1px; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(36px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes marquee {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }

        .pill {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 11px; font-weight: 500;
          letter-spacing: 0.1em; text-transform: uppercase;
          border-radius: 999px; cursor: pointer;
          transition: all 0.18s ease;
          display: inline-flex; align-items: center;
          white-space: nowrap; border-style: solid; border-width: 1.5px;
        }
        .pill-ghost-cream {
          background: transparent;
          border-color: rgba(237,232,220,0.38);
          color: rgba(237,232,220,0.88);
          padding: 6px 18px;
        }
        .pill-ghost-cream:hover {
          background: rgba(237,232,220,0.1);
          border-color: rgba(237,232,220,0.65);
          color: #EDE8DC;
        }
        .pill-solid-cream {
          background: #EDE8DC; color: #2B1F0E;
          border-color: #EDE8DC; padding: 8px 22px;
        }
        .pill-solid-cream:hover { background: #fff; border-color: #fff; }
        .pill-ghost-dark {
          background: transparent;
          border-color: rgba(43,31,14,0.28);
          color: rgba(43,31,14,0.75);
          padding: 6px 18px;
        }
        .pill-ghost-dark:hover {
          border-color: #2B1F0E;
          color: #2B1F0E;
          background: rgba(43,31,14,0.05);
        }
        .pill-solid-dark {
          background: #2B1F0E; color: #EDE8DC;
          border-color: #2B1F0E; padding: 10px 30px;
          font-size: 12px;
        }
        .pill-solid-dark:hover { background: #C84B1A; border-color: #C84B1A; }
      `}</style>

      <div className="landing-root">
        {/* ── NAV ─────────────────────────────────────────────────── */}
        <nav style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 300,
          height: 54, display: "flex", alignItems: "center",
          justifyContent: "space-between", padding: "0 32px",
          background: scrolled ? "rgba(200,75,26,0.95)" : "transparent",
          backdropFilter: scrolled ? "blur(14px)" : "none",
          transition: "background 0.3s, backdrop-filter 0.3s",
          borderBottom: scrolled ? "1px solid rgba(237,232,220,0.12)" : "1px solid transparent",
        }}>
          {/* Logo mark */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 28, height: 28, background: "#EDE8DC",
              borderRadius: 4, display: "flex",
              alignItems: "center", justifyContent: "center",
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: 16, color: "#C84B1A", lineHeight: 1, flexShrink: 0,
            }}>M</div>
            <span style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 11, letterSpacing: "0.12em",
              textTransform: "uppercase", color: "#EDE8DC",
              fontWeight: 500,
            }}>MeetingMind</span>
          </div>

          {/* Center pills — scroll to sections */}
          <div style={{ display: "flex", gap: 10 }}>
            <button className="pill pill-ghost-cream" onClick={() => scrollTo("features-section")}>Features</button>
            <button className="pill pill-ghost-cream" onClick={() => scrollTo("how-it-works-section")}>How it works</button>
          </div>

          {/* Auth */}
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <button
              onClick={() => openModal("login")}
              style={{
                background: "none", border: "none", cursor: "pointer",
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 11, letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "rgba(237,232,220,0.65)",
                transition: "color 0.15s",
              }}
              onMouseOver={e => e.target.style.color = "#EDE8DC"}
              onMouseOut={e => e.target.style.color = "rgba(237,232,220,0.65)"}
            >SIGN IN</button>
            <button className="pill pill-solid-cream" onClick={() => openModal("register")}>REGISTER</button>
          </div>
        </nav>

        {/* ── HERO ─────────────────────────────────────────────────── */}
        <section style={{
          background: "#C84B1A",
          minHeight: "100vh",
          display: "flex", flexDirection: "column",
          justifyContent: "flex-end",
          padding: "0 48px 64px",
          position: "relative", overflow: "hidden",
        }}>
          {/* Code watermark */}
          <pre style={{
            position: "absolute", inset: 0,
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 11, lineHeight: 1.8,
            color: "rgba(237,232,220,0.065)",
            padding: "80px 48px",
            overflow: "hidden", pointerEvents: "none",
            whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0, zIndex: 0,
          }}>{CODE_WATERMARK}</pre>

          {/* Vertical column guides */}
          {[16.66, 33.33, 50, 66.66, 83.33].map(p => (
            <div key={p} style={{
              position: "absolute", top: 0, bottom: 0, left: `${p}%`,
              width: 1, background: "rgba(237,232,220,0.04)",
              pointerEvents: "none", zIndex: 0,
            }} />
          ))}

          {/* Content */}
          <div style={{ position: "relative", zIndex: 1 }}>
            {/* Big display headline */}
            <div style={{
              opacity: heroMounted ? 1 : 0,
              animation: heroMounted ? "fadeUp 0.85s cubic-bezier(.22,1,.36,1) both" : "none",
            }}>
              <h1 style={{
                fontFamily: "'Bebas Neue', 'Arial Black', sans-serif",
                fontSize: "clamp(88px, 15vw, 210px)",
                fontWeight: 400, lineHeight: 0.86,
                letterSpacing: "0.01em",
                color: "#EDE8DC", margin: 0,
              }}>
                MEETING<br />MIND
              </h1>
            </div>

            {/* Meta row */}
            <div style={{
              display: "flex", alignItems: "flex-end",
              justifyContent: "space-between",
              marginTop: 36, flexWrap: "wrap", gap: 28,
              opacity: heroMounted ? 1 : 0,
              animation: heroMounted ? "fadeUp 0.85s 0.18s cubic-bezier(.22,1,.36,1) both" : "none",
            }}>
              <div>
                <div style={{
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: "clamp(32px, 4.5vw, 68px)",
                  color: "#EDE8DC", lineHeight: 1, letterSpacing: "0.02em",
                  marginBottom: 18,
                }}>AI AGENTS &nbsp;·&nbsp; ZERO BUSYWORK</div>
                <p style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 12, lineHeight: 1.8, letterSpacing: "0.04em",
                  color: "rgba(237,232,220,0.65)",
                  maxWidth: 500, textTransform: "uppercase",
                }}>
                  Paste a raw transcript — 8 specialized AI agents extract every
                  decision, action item, and risk. Owners assigned. Priorities set.
                  No templates, no prompting.
                </p>
              </div>

              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 }}>
                <button
                  className="pill pill-solid-cream"
                  onClick={() => openModal("register")}
                  style={{ padding: "13px 38px", fontSize: 12, letterSpacing: "0.1em" }}
                >ANALYZE A MEETING →</button>
                <span style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 10, color: "rgba(237,232,220,0.38)",
                  letterSpacing: "0.07em", textTransform: "uppercase",
                }}>Free to start · No card required</span>
              </div>
            </div>
          </div>

          {/* Scroll down cue */}
          <div style={{
            position: "absolute", bottom: 28, left: "50%",
            transform: "translateX(-50%)", zIndex: 1,
            opacity: heroMounted ? 1 : 0,
            animation: heroMounted ? "fadeUp 1s 0.75s ease both" : "none",
          }}>
            <div style={{
              width: 30, height: 30, borderRadius: "50%",
              border: "1.5px solid rgba(237,232,220,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer",
            }}
              onClick={() => scrollTo("features-section")}
            >
              <svg width="10" height="10" viewBox="0 0 10 12" fill="none">
                <path d="M5 1v9M1.5 7l3.5 3.5L8.5 7"
                  stroke="rgba(237,232,220,0.55)" strokeWidth="1.2"
                  strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </section>

        {/* ── TICKER ───────────────────────────────────────────────── */}
        <div style={{
          background: "#2B1F0E", overflow: "hidden",
          height: 40, display: "flex", alignItems: "center",
        }}>
          <div style={{
            display: "flex",
            animation: "marquee 22s linear infinite",
            whiteSpace: "nowrap",
          }}>
            {[0, 1].map(ri => (
              <span key={ri}>
                {[
                  "SPEAKER INTELLIGENCE", "DECISION EXTRACTION",
                  "ACTION ITEMS", "RISK RADAR", "AGENT TRACE",
                  "8 AI AGENTS", "REAL-TIME SSE", "EXPORT READY",
                  "ZERO BUSYWORK", "FULLY AUDITABLE",
                ].map((t, i) => (
                  <span key={i} style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 10, letterSpacing: "0.12em", fontWeight: 500,
                    color: i % 3 === 1 ? "#C84B1A" : "rgba(237,232,220,0.55)",
                    padding: "0 24px", textTransform: "uppercase",
                  }}>{t} /</span>
                ))}
              </span>
            ))}
          </div>
        </div>

        {/* ── ABOUT ────────────────────────────────────────────────── */}
        <section ref={aboutRef} style={{ background: "#EDE8DC", padding: "100px 48px" }}>
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <div style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase",
              color: "rgba(43,31,14,0.4)", marginBottom: 52,
              opacity: aboutVisible ? 1 : 0,
              transform: aboutVisible ? "none" : "translateY(14px)",
              transition: "all 0.5s ease",
            }}>/ABOUT</div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "60px 100px" }}>
              <div style={{
                opacity: aboutVisible ? 1 : 0,
                transform: aboutVisible ? "none" : "translateY(40px)",
                transition: "all 0.7s cubic-bezier(.22,1,.36,1) 0.1s",
              }}>
                <h2 style={{
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: "clamp(52px, 6vw, 88px)",
                  color: "#2B1F0E", lineHeight: 0.9,
                  letterSpacing: "0.01em", margin: 0,
                }}>
                  BUILT FOR<br />PEOPLE WHO<br />RUN MEETINGS<br />EVERY DAY.
                </h2>
              </div>

              <div style={{
                opacity: aboutVisible ? 1 : 0,
                transform: aboutVisible ? "none" : "translateY(40px)",
                transition: "all 0.7s cubic-bezier(.22,1,.36,1) 0.2s",
              }}>
                <p style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 14, lineHeight: 1.9,
                  color: "#2B1F0E", opacity: 0.72, marginBottom: 24,
                }}>
                  MeetingMind transforms raw meeting transcripts into fully structured
                  intelligence reports. No templates. No prompting. Paste your transcript
                  and let 8 specialized agents do the work in about 25 seconds.
                </p>
                <p style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 14, lineHeight: 1.9,
                  color: "#2B1F0E", opacity: 0.72, marginBottom: 40,
                }}>
                  <strong style={{ opacity: 1, fontWeight: 600 }}>Who should use this:</strong>{" "}
                  Product managers, engineering leads, founders, and consultants running
                  3–8 meetings per week who need reliable, shareable output.
                </p>
                <button className="pill pill-solid-dark" onClick={() => openModal("register")}>
                  GET STARTED FREE →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ── FEATURES ─────────────────────────────────────────────── */}
        <div id="features-section">
          {FEATURES.map((feature, i) => (
            <FeatureSection key={feature.num} feature={feature} index={i} />
          ))}
        </div>

        {/* ── HOW IT WORKS ─────────────────────────────────────────── */}
        <section id="how-it-works-section" ref={howRef} style={{ background: "#EDE8DC", padding: "100px 48px" }}>
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <div style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase",
              color: "rgba(43,31,14,0.4)", marginBottom: 52,
              opacity: howVisible ? 1 : 0,
              transform: howVisible ? "none" : "translateY(14px)",
              transition: "all 0.5s ease",
            }}>/HOW IT WORKS</div>

            <h2 style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "clamp(52px, 7vw, 96px)",
              color: "#2B1F0E", lineHeight: 0.88,
              letterSpacing: "0.01em", marginBottom: 72,
              opacity: howVisible ? 1 : 0,
              transform: howVisible ? "none" : "translateY(32px)",
              transition: "all 0.7s cubic-bezier(.22,1,.36,1) 0.1s",
            }}>
              FOUR STEPS.<br />THIRTY SECONDS.
            </h2>

            <div style={{ borderTop: "1px solid rgba(43,31,14,0.12)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
                {[
                  { num: "01", title: "PASTE TRANSCRIPT", desc: "Raw text, any format. Inconsistent speaker labels are fine." },
                  { num: "02", title: "PIPELINE RUNS", desc: "8 agents process sequentially. ~25 seconds end-to-end." },
                  { num: "03", title: "REVIEW REPORT", desc: "Structured output. Every item sourced and auditable." },
                  { num: "04", title: "SHARE & ACT", desc: "Export to Slack, Markdown, or email to your inbox." },
                ].map((step, i) => (
                  <div key={i} style={{
                    padding: "40px 0",
                    paddingRight: i < 3 ? 32 : 0,
                    paddingLeft: i > 0 ? 32 : 0,
                    borderRight: i < 3 ? "1px solid rgba(43,31,14,0.1)" : "none",
                    opacity: howVisible ? 1 : 0,
                    transform: howVisible ? "none" : "translateY(28px)",
                    transition: `all 0.65s cubic-bezier(.22,1,.36,1) ${0.15 + i * 0.1}s`,
                  }}>
                    <div style={{
                      fontFamily: "'IBM Plex Mono', monospace",
                      fontSize: 10, color: "#C84B1A",
                      letterSpacing: "0.1em", marginBottom: 18,
                    }}>{step.num}</div>
                    <div style={{
                      fontFamily: "'Bebas Neue', sans-serif",
                      fontSize: 26, color: "#2B1F0E",
                      letterSpacing: "0.02em", lineHeight: 1.05, marginBottom: 14,
                    }}>{step.title}</div>
                    <div style={{
                      fontFamily: "'IBM Plex Mono', monospace",
                      fontSize: 12, lineHeight: 1.8,
                      color: "rgba(43,31,14,0.58)", letterSpacing: "0.02em",
                    }}>{step.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────────────── */}
        <section
          ref={ctaRef}
          style={{
            background: "#C84B1A",
            minHeight: "55vh",
            display: "flex", alignItems: "center",
            padding: "100px 48px",
            position: "relative", overflow: "hidden",
          }}
        >
          <pre style={{
            position: "absolute", inset: 0,
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 11, lineHeight: 1.8,
            color: "rgba(237,232,220,0.06)",
            padding: "40px 48px", overflow: "hidden",
            pointerEvents: "none", whiteSpace: "pre-wrap",
            wordBreak: "break-all", margin: 0,
          }}>{CODE_WATERMARK}</pre>

          <div style={{
            maxWidth: 1200, margin: "0 auto", width: "100%",
            position: "relative", zIndex: 1,
            opacity: ctaVisible ? 1 : 0,
            transform: ctaVisible ? "none" : "translateY(40px)",
            transition: "all 0.75s cubic-bezier(.22,1,.36,1)",
          }}>
            <h2 style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "clamp(64px, 10vw, 150px)",
              fontWeight: 400, lineHeight: 0.86,
              color: "#EDE8DC", margin: "0 0 52px",
              letterSpacing: "0.01em",
            }}>
              STOP LOSING<br />WHAT MATTERS.
            </h2>
            <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
              <button
                className="pill pill-solid-cream"
                onClick={() => openModal("register")}
                style={{ padding: "14px 42px", fontSize: 12, letterSpacing: "0.1em" }}
              >ANALYZE YOUR FIRST MEETING →</button>
              <span style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 10, color: "rgba(237,232,220,0.4)",
                letterSpacing: "0.08em", textTransform: "uppercase",
              }}>Free · No card required</span>
            </div>
          </div>
        </section>

        {/* ── FOOTER ───────────────────────────────────────────────── */}
        <footer style={{
          background: "#2B1F0E",
          padding: "28px 48px",
          display: "flex", justifyContent: "space-between",
          alignItems: "center", flexWrap: "wrap", gap: 16,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 24, height: 24, background: "#C84B1A", borderRadius: 3,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: 14, color: "#EDE8DC",
            }}>M</div>
            <span style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 10, letterSpacing: "0.12em",
              textTransform: "uppercase", color: "rgba(237,232,220,0.45)",
            }}>MeetingMind</span>
          </div>
          <span style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 10, color: "rgba(237,232,220,0.22)",
            letterSpacing: "0.07em", textTransform: "uppercase",
          }}>Powered by 8 AI Agents · Real-time Pipeline</span>
          <div style={{ display: "flex", gap: 24 }}>
            {["Privacy", "Terms", "Docs"].map(l => (
              <span key={l} style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 10, color: "rgba(237,232,220,0.3)",
                letterSpacing: "0.08em", textTransform: "uppercase", cursor: "pointer",
              }}>{l}</span>
            ))}
          </div>
        </footer>
      </div>

      {/* ── AUTH MODAL ────────────────────────────────────────────── */}
      {showModal && (
        <AuthModal
          mode={modalMode}
          onClose={() => setShowModal(false)}
          onSubmit={({ email, type }) => {
            setShowModal(false);
            onAuth({ email, type });
          }}
        />
      )}
    </div>
  );
}
