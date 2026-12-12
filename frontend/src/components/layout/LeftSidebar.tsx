import type {
  InfrastructureCategory,
  InfrastructureComponent,
} from "../../types/lde";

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
        <h2 className="lde-panel-title">Environment Explorer</h2>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: "var(--text-stone-grey)",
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
          placeholder="Search code or component..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "4px",
            marginTop: "8px",
          }}
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`lde-btn-ghost ${activeCategory === cat.id ? "is-active" : ""}`}
              style={{
                fontSize: "10px",
                padding: "3px 6px",
                color:
                  activeCategory === cat.id
                    ? "var(--text-ivory)"
                    : "var(--text-stone-grey)",
                backgroundColor:
                  activeCategory === cat.id
                    ? "var(--surface-elevated)"
                    : "transparent",
              }}
              onClick={() => onCategoryChange(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="lde-panel-scroll">
        {filtered.map((comp) => (
          <button
            key={comp.id}
            type="button"
            className={`lde-comp-item ${selectedId === comp.id ? "is-selected" : ""}`}
            onClick={() => onSelectComponent(comp.id)}
          >
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 500,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {comp.name}
              </div>
              <div
                style={{
                  fontSize: "10px",
                  fontFamily: "var(--font-mono)",
                  color: "var(--text-stone-grey)",
                  marginTop: "2px",
                }}
              >
                {comp.code} · {comp.category.toUpperCase()} · Crit{" "}
                {comp.criticality}/5
              </div>
            </div>
            <span className={`status-dot status-${comp.status}`} />
          </button>
        ))}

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
