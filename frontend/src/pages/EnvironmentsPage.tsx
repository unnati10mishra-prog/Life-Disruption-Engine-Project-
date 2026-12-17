import { useEffect, useState } from "react";
import type {
  AuthUser,
  EnvironmentSummary,
  EnvironmentType,
  UserRole,
} from "../types/lde";
import * as api from "../api/client";

interface EnvironmentsPageProps {
  currentUser: AuthUser;
  environments: EnvironmentSummary[];
  activeEnvironmentId: string | null;
  onSelectEnvironment: (id: string) => void;
  onCreateEnvironment: (input: {
    name: string;
    description: string;
    environmentType: EnvironmentType;
    isSyntheticSample: boolean;
  }) => Promise<void>;
  onUpdateEnvironment: (
    id: string,
    input: { name: string; description: string; environmentType: EnvironmentType }
  ) => Promise<void>;
  onDeleteEnvironment: (id: string) => Promise<void>;
  onSeedPreset: (preset: EnvironmentType) => Promise<void>;
}

const PRESET_SAMPLES: {
  preset: EnvironmentType;
  label: string;
  summary: string;
}[] = [
  {
    preset: "university_campus",
    label: "+ University Campus",
    summary: "10 assets · 14 links",
  },
  {
    preset: "hospital",
    label: "+ Hospital Complex",
    summary: "8 assets · 12 links",
  },
  {
    preset: "city",
    label: "+ City District",
    summary: "9 assets · 12 links",
  },
  {
    preset: "industrial",
    label: "+ Industrial Zone",
    summary: "7 assets · 9 links",
  },
];

export function EnvironmentsPage({
  currentUser,
  environments,
  activeEnvironmentId,
  onSelectEnvironment,
  onCreateEnvironment,
  onUpdateEnvironment,
  onDeleteEnvironment,
  onSeedPreset,
}: EnvironmentsPageProps) {
  const isAdmin = currentUser.role === "admin";
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [envType, setEnvType] =
    useState<EnvironmentType>("university_campus");
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    api
      .listUsers()
      .then(setUsers)
      .catch(() => {
        // Ignore non-admin fetch errors
      });
  }, [isAdmin]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setEnvType("university_campus");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      if (editingId) {
        await onUpdateEnvironment(editingId, {
          name: name.trim(),
          description: description.trim(),
          environmentType: envType,
        });
      } else {
        await onCreateEnvironment({
          name: name.trim(),
          description: description.trim(),
          environmentType: envType,
          isSyntheticSample: true,
        });
      }
      resetForm();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lde-page-wide">
      <div className="lde-page-header">
        <div>
          <div className="lde-page-eyebrow">
            FR-01 · Multi-Environment Digital Twin Registry
          </div>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>
            Environment Management
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-warm-grey)",
            }}
          >
            Create custom environments or generate ready-to-simulate synthetic
            presets across Campus, Hospital, City, and Industrial domains.
          </p>
        </div>
      </div>

      {/* Synthetic Multi-Environment Preset Generator */}
      <div className="lde-panel-box">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "10px",
          }}
        >
          <h2 className="lde-panel-title">
            Generate Synthetic Environment Preset
          </h2>
          <span
            style={{
              fontSize: "10.5px",
              fontFamily: "var(--font-mono)",
              color: "var(--text-stone-grey)",
            }}
          >
            SYNTHETIC / HYPOTHETICAL SAMPLE DATA
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: "10px",
          }}
        >
          {PRESET_SAMPLES.map((item) => (
            <button
              key={item.preset}
              type="button"
              className="lde-btn-ghost"
              disabled={busy}
              style={{
                flexDirection: "column",
                alignItems: "flex-start",
                padding: "10px 12px",
                backgroundColor: "var(--bg-obsidian)",
              }}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await onSeedPreset(item.preset);
                } catch (err: unknown) {
                  setError(
                    err instanceof Error ? err.message : "Failed to generate preset"
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              <span style={{ color: "var(--text-ivory)", fontWeight: 600 }}>
                {item.label}
              </span>
              <span
                style={{
                  fontSize: "10px",
                  fontFamily: "var(--font-mono)",
                  color: "var(--accent-brass)",
                  marginTop: "3px",
                }}
              >
                {item.summary}
              </span>
            </button>
          ))}
        </div>
      </div>

      {error && <div className="lde-error-banner">{error}</div>}

      <div className="lde-grid-2">
        <div className="lde-panel-box">
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Persisted Environments ({environments.length})
          </h2>

          <table className="lde-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Assets</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {environments.map((env) => (
                <tr key={env.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>
                      {env.name}{" "}
                      {env.id === activeEnvironmentId && (
                        <span
                          style={{
                            fontSize: "10px",
                            fontFamily: "var(--font-mono)",
                            color: "var(--status-recovered)",
                          }}
                        >
                          [ACTIVE]
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "var(--text-stone-grey)",
                      }}
                    >
                      {env.description}
                    </div>
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                    {env.environmentType}
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>
                    {env.componentCount ?? 0} / {env.dependencyCount ?? 0} links
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="lde-btn-ghost"
                        onClick={() => onSelectEnvironment(env.id)}
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        className="lde-btn-ghost"
                        onClick={() => {
                          setEditingId(env.id);
                          setName(env.name);
                          setDescription(env.description);
                          setEnvType(env.environmentType);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="lde-btn-danger"
                        onClick={async () => {
                          setBusy(true);
                          setError(null);
                          try {
                            await onDeleteEnvironment(env.id);
                          } catch (err: unknown) {
                            setError(
                              err instanceof Error ? err.message : "Delete failed"
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form className="lde-panel-box" onSubmit={handleSubmit}>
          <h2 className="lde-panel-title" style={{ marginBottom: "12px" }}>
            {editingId ? "Edit Environment" : "Create Custom Environment"}
          </h2>

          <div className="lde-form-row">
            <label className="lde-form-label" htmlFor="env-name">
              Environment Name
            </label>
            <input
              id="env-name"
              className="lde-input"
              required
              minLength={2}
              placeholder="e.g., Central Regional Airport"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="lde-form-row">
            <label className="lde-form-label" htmlFor="env-type">
              Environment Type
            </label>
            <select
              id="env-type"
              className="lde-input"
              value={envType}
              onChange={(e) => setEnvType(e.target.value as EnvironmentType)}
            >
              <option value="university_campus">University Campus</option>
              <option value="hospital">Hospital</option>
              <option value="city">City District</option>
              <option value="industrial">Industrial Area</option>
            </select>
          </div>

          <div className="lde-form-row">
            <label className="lde-form-label" htmlFor="env-desc">
              Description
            </label>
            <textarea
              id="env-desc"
              className="lde-input"
              rows={3}
              placeholder="Scope and modeled infrastructure..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
            <button type="submit" className="lde-btn" disabled={busy || !isAdmin}>
              {editingId ? "Save Changes" : "Create Environment"}
            </button>
            {editingId && (
              <button
                type="button"
                className="lde-btn-ghost"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
          {!isAdmin && (
            <p
              style={{
                fontSize: "11px",
                color: "var(--status-warning)",
                marginTop: "10px",
                marginBottom: 0,
              }}
            >
              Read-only for {currentUser.role.replace("_", " ")} accounts. Sign
              in as an Environment Administrator to create or edit environments.
            </p>
          )}
        </form>
      </div>

      {isAdmin && users.length > 0 && (
        <div className="lde-panel-box">
          <h2 className="lde-panel-title" style={{ marginBottom: "10px" }}>
            Team & Role Permissions (Administrator Only)
          </h2>
          <table className="lde-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.fullName}</td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>
                    {u.email}
                  </td>
                  <td>
                    <select
                      aria-label={`Role for ${u.email}`}
                      className="lde-select-compact"
                      disabled={u.id === currentUser.id}
                      value={u.role}
                      onChange={async (e) => {
                        const nextRole = e.target.value as UserRole;
                        setError(null);
                        try {
                          const updated = await api.updateUserRole(u.id, nextRole);
                          setUsers((prev) =>
                            prev.map((item) =>
                              item.id === u.id ? updated : item
                            )
                          );
                        } catch (err: unknown) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : "Role update failed"
                          );
                        }
                      }}
                    >
                      <option value="admin">Environment Admin</option>
                      <option value="analyst">Analyst / Researcher</option>
                      <option value="decision_maker">Decision Maker</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
