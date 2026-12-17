import type {
  InfrastructureCategory,
  InfrastructureComponent,
} from "../../types/lde";
import { STATUS_HEX } from "../../scene3d/materials";
import { CategoryIcon } from "../icons/ArchIcons";

interface LeftSidebarProps {
  components: InfrastructureComponent[];
  selectedId: string | null;
  searchQuery: string;
  activeCategory: InfrastructureCategory | "all";
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: InfrastructureCategory | "all") => void;
  onSelectComponent: (id: string) => void;
}

const CATEGORIES: { id: InfrastructureCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "power", label: "Power" },
  { id: "water", label: "Water" },
  { id: "network", label: "Network" },
  { id: "academic", label: "Academic" },
  { id: "medical", label: "Medical" },
  { id: "hostel", label: "Hostel" },
  { id: "transport", label: "Transit" },
  { id: "emergency", label: "Emergency" },
];

export function LeftSidebar({
  components,
  selectedId,
  searchQuery,
  activeCategory,
  onSearchChange,
  onCategoryChange,
  onSelectComponent,
}: LeftSidebarProps) {
  const filtered = components.filter((comp) => {
    const matchesCat =
      activeCategory === "all" || comp.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      q === "" ||
      comp.name.toLowerCase().includes(q) ||
      comp.code.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <aside className="lde-sidebar-left">
      <div className="lde-panel-header">
        <h2 className="lde-panel-title">Asset Explorer</h2>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: "var(--text-warm-grey)",
          }}
        >
          {filtered.length}/{components.length}
        </span>
      </div>

      <div
        style={{
          padding: "10px 12px",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <input
          type="text"
          className="lde-input"
          placeholder="Filter by code or asset name..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "4px",
            marginTop: "9px",
          }}
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`lde-btn-ghost ${activeCategory === cat.id ? "is-active" : ""}`}
              style={{ fontSize: "10px", padding: "3px 7px" }}
              onClick={() => onCategoryChange(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="lde-panel-scroll">
        {filtered.map((comp) => {
          const pct = Math.round(comp.operationalLevel * 100);
          return (
            <button
              key={comp.id}
              type="button"
              className={`lde-comp-item ${selectedId === comp.id ? "is-selected" : ""}`}
              onClick={() => onSelectComponent(comp.id)}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    color: "var(--text-ivory)",
                  }}
                >
                  <span style={{ color: "var(--accent-brass)", display: "inline-flex" }}>
                    <CategoryIcon category={comp.category} size={13} />
                  </span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 500,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {comp.name}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: "5px",
                    gap: "8px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "10px",
                      fontFamily: "var(--font-mono)",
                      color: "var(--text-stone-grey)",
                    }}
                  >
                    {comp.code} · {pct}%
                  </span>

                  {/* 5-pip criticality bar */}
                  <span
                    className="lde-pips"
                    title={`Criticality ${comp.criticality} / 5`}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className={`lde-pip ${n <= comp.criticality ? "is-filled" : ""}`}
                      />
                    ))}
                  </span>
                </div>

                <div className="lde-meter-track" style={{ marginTop: "5px" }}>
                  <div
                    className="lde-meter-fill"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: STATUS_HEX[comp.status],
                    }}
                  />
                </div>
              </div>
              <span className={`status-dot status-${comp.status}`} />
            </button>
          );
        })}

        {filtered.length === 0 && (
          <p
            style={{
              fontSize: "12px",
              color: "var(--text-stone-grey)",
              margin: "12px 4px",
            }}
          >
            No matching infrastructure components.
          </p>
        )}
      </div>
    </aside>
  );
}
