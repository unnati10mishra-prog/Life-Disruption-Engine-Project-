import { useEffect, useState } from "react";

interface HealthResponse {
  status: string;
  service: string;
  version: string;
  database_connected: boolean;
  database_dialect: string;
}

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json() as Promise<HealthResponse>;
      })
      .then((data) => setHealth(data))
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "Connection failed";
        setError(message);
      });
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "var(--bg-charcoal)",
      }}
    >
      <header
        style={{
          height: "48px",
          padding: "0 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "var(--bg-graphite)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span
            style={{
              fontWeight: 600,
              letterSpacing: "0.06em",
              fontSize: "13px",
              textTransform: "uppercase",
            }}
          >
            Life Disruption Engine
          </span>
          <span style={{ color: "var(--text-stone-grey)", fontSize: "12px" }}>
            Phase 1 Foundation
          </span>
        </div>

        <span
          style={{
            fontSize: "11px",
            letterSpacing: "0.04em",
            color: "var(--text-warm-grey)",
            border: "1px solid var(--border-strong)",
            padding: "3px 8px",
            borderRadius: "var(--radius-sharp)",
          }}
        >
          HYPOTHETICAL SIMULATION ENVIRONMENT
        </span>
      </header>

      <main
        style={{
          flex: 1,
          display: "grid",
          placeItems: "center",
          padding: "32px",
        }}
      >
        <section
          style={{
            width: "100%",
            maxWidth: "560px",
            backgroundColor: "var(--bg-graphite)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-subtle)",
            padding: "24px",
          }}
        >
          <h1
            style={{
              margin: "0 0 8px 0",
              fontSize: "18px",
              fontWeight: 600,
              color: "var(--text-ivory)",
            }}
          >
            System Foundation Check
          </h1>
          <p
            style={{
              margin: "0 0 20px 0",
              fontSize: "13px",
              lineHeight: 1.5,
              color: "var(--text-warm-grey)",
            }}
          >
            Verifying communication between the React frontend shell and the
            FastAPI simulation backend before building the 3D digital-twin
            workspace in Phase 2.
          </p>

          <div
            style={{
              backgroundColor: "var(--bg-navy-grey)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-sharp)",
              padding: "14px 16px",
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              lineHeight: 1.7,
            }}
          >
            {health && (
              <>
                <div>
                  Backend Status:{" "}
                  <span style={{ color: "var(--status-recovered)" }}>
                    {health.status.toUpperCase()}
                  </span>
                </div>
                <div>Service: {health.service} (v{health.version})</div>
                <div>
                  Database:{" "}
                  {health.database_connected ? "Connected" : "Disconnected"} (
                  {health.database_dialect})
                </div>
              </>
            )}

            {!health && !error && (
              <div style={{ color: "var(--text-stone-grey)" }}>
                Checking /api/health...
              </div>
            )}

            {error && (
              <div style={{ color: "var(--status-warning)" }}>
                Backend offline or unreachable ({error}). Start FastAPI with{" "}
                <code>uvicorn app.main:app --reload</code>.
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
