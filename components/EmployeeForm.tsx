"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Entry = {
  id: string;
  date: string;
  category: string;
  location: string;
  hours: number;
};

const DAY_TYPES = [
  { value: "", label: "— worked normally —" },
  { value: "FT", label: "FT — public holiday" },
  { value: "SA", label: "SA — Saturday" },
  { value: "SO", label: "SO — Sunday" },
  { value: "K", label: "K — sick day" },
  { value: "FE", label: "FE — vacation" },
];

export default function EmployeeForm({ userId, userName }: { userId: string; userName: string }) {
  const router = useRouter();
  const [categories, setCategories] = useState<Record<string, string[]>>({});
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [locationPickerOpen, setLocationPickerOpen] = useState(true);
  const [hours, setHours] = useState(8);
  const [notes, setNotes] = useState("");
  const [dayType, setDayType] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [showStats, setShowStats] = useState(false);

  // Antunes' account is the only one with day-type codes in the seed data;
  // in a real deployment this would come from a field on the user record.
  const showDayType = userName.includes("Antunes");

  async function reloadEntries() {
    const entriesRes = await fetch("/api/entries");
    setEntries(await entriesRes.json());
  }

  useEffect(() => {
    (async () => {
      const empRes = await fetch("/api/employees");
      const list = await empRes.json();
      const me = list[0];

      if (!me) {
        // The session cookie points at a user id that no longer exists
        // (e.g. the database was reset/reseeded after this browser logged
        // in). Force a clean re-login instead of crashing.
        await fetch("/api/logout", { method: "POST" });
        router.push("/login");
        return;
      }

      setCategories(me.categories);
      const firstCat = Object.keys(me.categories)[0];
      setCategory(firstCat);
      setLocation(me.categories[firstCat]?.[0] || "");

      await reloadEntries();
      setLoading(false);
    })();
  }, []);

  // Auto-dismiss the "Entry saved" confirmation after a few seconds.
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(t);
  }, [saved]);

  function selectCategory(cat: string) {
    setCategory(cat);
    setLocationSearch("");
    setLocation(categories[cat]?.[0] || "");
    setLocationPickerOpen(true);
  }

  function pickLocation(l: string) {
    setLocation(l);
    setLocationSearch("");
    setLocationPickerOpen(false);
  }

  const filteredLocations = (categories[category] || []).filter((l) =>
    l.toLowerCase().includes(locationSearch.toLowerCase())
  );

  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
  const weekTotal = entries.filter((e) => e.date >= weekAgo).reduce((s, e) => s + e.hours, 0);
  const todayTotal = entries.filter((e) => e.date === today).reduce((s, e) => s + e.hours, 0);

  async function submit() {
    setError("");
    const res = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        categoryName: category,
        locationName: location,
        hours,
        notes,
        dayType: showDayType ? dayType : undefined,
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not save this entry.");
      return;
    }
    setSaved(true);
    await reloadEntries();
  }

  async function editEntry(entry: Entry) {
    const val = prompt(`Adjust hours for ${entry.location} on ${entry.date}`, String(entry.hours));
    if (val === null) return;
    const num = parseFloat(val);
    if (isNaN(num) || num < 0 || num > 24) return;
    await fetch(`/api/entries/${entry.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hours: num }),
    });
    await reloadEntries();
  }

  async function deleteEntry(id: string) {
    if (!confirm("Delete this entry?")) return;
    await fetch(`/api/entries/${id}`, { method: "DELETE" });
    await reloadEntries();
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (loading) return <div style={{ maxWidth: 1000, margin: "0 auto", padding: 24 }}>Loading…</div>;

  return (
    <div className="employee-page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <p style={{ fontSize: 12, color: "var(--text-2)", margin: 0 }}>Hi,</p>
          <p className="display" style={{ fontSize: 20, margin: 0 }}>{userName}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setShowStats((s) => !s)}>{showStats ? "Back to form" : "My statistics"}</button>
          <button onClick={logout}>Sign out</button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
        <div style={{ background: "var(--bg)", borderRadius: 8, padding: 16 }}>
          <p style={{ fontSize: 12, color: "var(--text-2)", margin: "0 0 4px" }}>This week</p>
          <p style={{ fontSize: 22, fontWeight: 500, margin: 0 }}>{weekTotal.toFixed(2).replace(/\.?0+$/, "")} h</p>
        </div>
        <div style={{ background: "var(--bg)", borderRadius: 8, padding: 16 }}>
          <p style={{ fontSize: 12, color: "var(--text-2)", margin: "0 0 4px" }}>Today</p>
          <p style={{ fontSize: 22, fontWeight: 500, margin: 0 }}>{todayTotal.toFixed(2).replace(/\.?0+$/, "")} h</p>
        </div>
      </div>

      {showStats ? (
        <StatsView entries={entries} onEdit={editEntry} onDelete={deleteEntry} />
      ) : (
      <div className="employee-content">
      <div>
      <div className="card" style={{ padding: 20 }}>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Category</label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
            {Object.keys(categories).map((c, i) => (
              <button
                key={c}
                type="button"
                onClick={() => selectCategory(c)}
                className={`category-pill ${c === category ? "active" : ""}`}
                style={{
                  ["--pill-color" as any]: `var(--cat-${(i % 4) + 1})`,
                  ["--pill-bg" as any]: `var(--cat-${(i % 4) + 1}-bg)`,
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {showDayType && (
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Day type (optional)</label>
            <p style={{ fontSize: 12, color: "var(--text-3)", margin: "-4px 0 8px" }}>Only set this if today isn't a normal work day.</p>
            <select value={dayType} onChange={(e) => setDayType(e.target.value)}>
              {DAY_TYPES.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Location</label>
          {locationPickerOpen ? (
            <>
              <input
                type="text"
                autoFocus
                placeholder="Search location..."
                value={locationSearch}
                onChange={(e) => setLocationSearch(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <div className="table-wrap" style={{ maxHeight: 190, overflowY: "auto" }}>
                {filteredLocations.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => pickLocation(l)}
                    style={{
                      display: "block", width: "100%", textAlign: "left", height: "auto",
                      padding: "10px 12px", border: "none", borderRadius: 0,
                      borderBottom: "1px solid var(--border)",
                      background: l === location ? "var(--accent-bg)" : "var(--surface)",
                      color: l === location ? "var(--accent-2)" : "var(--text)",
                      fontWeight: l === location ? 700 : 500,
                    }}
                  >
                    {l}
                  </button>
                ))}
                {filteredLocations.length === 0 && (
                  <p style={{ padding: "10px 12px", fontSize: 13, color: "var(--text-3)", margin: 0 }}>No matching location.</p>
                )}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setLocationPickerOpen(true)}
              style={{
                width: "100%", justifyContent: "space-between", height: 42,
                display: "flex", alignItems: "center", background: "var(--accent-bg)",
                borderColor: "var(--accent)", color: "var(--accent-2)", fontWeight: 700,
              }}
            >
              <span>{location || "Choose a location"}</span>
              <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)" }}>Change</span>
            </button>
          )}
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Hours</label>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button type="button" style={{ width: 48, height: 48, fontSize: 18 }}
              onClick={() => setHours((h) => Math.max(0, Math.round((h - 0.25) * 4) / 4))}>−</button>
            <div style={{ flex: 1, textAlign: "center" }}>
              <span style={{ fontSize: 26, fontWeight: 500 }}>{hours.toFixed(2).replace(/\.?0+$/, "")}</span> h
            </div>
            <button type="button" style={{ width: 48, height: 48, fontSize: 18 }}
              onClick={() => setHours((h) => Math.min(24, Math.round((h + 0.25) * 4) / 4))}>+</button>
          </div>
          <input type="range" min={0} max={24} step={0.25} value={hours}
            onChange={(e) => setHours(parseFloat(e.target.value))} style={{ marginTop: 8 }} />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Notes (optional)</label>
          <textarea rows={2} placeholder="Anything extra that was needed" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <button className="primary" style={{ width: "100%" }} onClick={submit}>Save entry</button>
        {error && <p style={{ color: "var(--danger)", fontSize: 13, marginTop: 10 }}>{error}</p>}
        {saved && (
          <p style={{
            display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--success)",
            background: "var(--success-bg)", borderRadius: 8, padding: "10px 14px", marginTop: 12,
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="var(--success)" />
              <path d="M7 12.5L10.5 16L17 8.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Entry saved — {location}, {hours.toFixed(2).replace(/\.?0+$/, "")} h on {date}.
          </p>
        )}
      </div>
      </div>

      <div>
      <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 0 }}>Recent entries</p>
      <div className="table-wrap">
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--bg)" }}>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Date</th>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Category</th>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Location</th>
              <th style={{ textAlign: "right", padding: "8px 10px" }}>Hours</th>
              <th style={{ textAlign: "right", padding: "8px 10px" }}>Fix</th>
            </tr>
          </thead>
          <tbody>
            {entries.slice(0, 6).map((e) => (
              <tr key={e.id} style={{ borderTop: "0.5px solid var(--border)" }}>
                <td style={{ padding: "8px 10px" }}>{e.date}</td>
                <td style={{ padding: "8px 10px" }}>{e.category}</td>
                <td style={{ padding: "8px 10px" }}>{e.location}</td>
                <td style={{ padding: "8px 10px", textAlign: "right" }}>{e.hours}</td>
                <td style={{ padding: "8px 10px", textAlign: "right", whiteSpace: "nowrap" }}>
                  <button style={{ width: 30, height: 30, padding: 0, marginRight: 4 }} onClick={() => editEntry(e)} aria-label="Edit hours">✎</button>
                  <button style={{ width: 30, height: 30, padding: 0, color: "var(--danger)" }} onClick={() => deleteEntry(e.id)} aria-label="Delete entry">✕</button>
                </td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr><td colSpan={5} style={{ padding: "8px 10px", color: "var(--text-3)" }}>No entries yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      </div>
      </div>
      )}
    </div>
  );
}

function StatsView({ entries, onEdit, onDelete }: {
  entries: Entry[];
  onEdit: (e: Entry) => void;
  onDelete: (id: string) => void;
}) {
  const dayRows = entries.slice().sort((a, b) => a.date.localeCompare(b.date));
  const byCategory: Record<string, number> = {};
  entries.forEach((e) => (byCategory[e.category] = (byCategory[e.category] || 0) + e.hours));
  const totalHours = entries.reduce((s, e) => s + e.hours, 0);
  const fmt = (n: number) => (Math.round(n * 100) / 100).toString();

  return (
    <div>
      <p style={{ fontSize: 13, fontWeight: 500, margin: "0 0 8px" }}>Hours by category</p>
      <div className="table-wrap" style={{ marginBottom: 20 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--bg)" }}>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Category</th>
              <th style={{ textAlign: "right", padding: "8px 10px" }}>Hours</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(byCategory).map(([c, h]) => (
              <tr key={c} style={{ borderTop: "0.5px solid var(--border)" }}>
                <td style={{ padding: "8px 10px" }}>Total {c}</td>
                <td style={{ padding: "8px 10px", textAlign: "right" }}>{fmt(h)}</td>
              </tr>
            ))}
            {Object.keys(byCategory).length === 0 && (
              <tr><td colSpan={2} style={{ padding: "8px 10px", color: "var(--text-3)" }}>No entries yet.</td></tr>
            )}
            <tr style={{ borderTop: "0.5px solid var(--border)", background: "var(--bg)" }}>
              <td style={{ padding: "8px 10px", fontWeight: 500 }}>Total hours</td>
              <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 500 }}>{fmt(totalHours)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p style={{ fontSize: 13, fontWeight: 500, margin: "0 0 8px" }}>All days worked</p>
      <div className="table-wrap">
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--bg)" }}>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Date</th>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Category</th>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Location</th>
              <th style={{ textAlign: "right", padding: "8px 10px" }}>Hours</th>
              <th style={{ textAlign: "right", padding: "8px 10px" }}>Fix</th>
            </tr>
          </thead>
          <tbody>
            {dayRows.map((e) => (
              <tr key={e.id} style={{ borderTop: "0.5px solid var(--border)" }}>
                <td style={{ padding: "8px 10px" }}>{e.date}</td>
                <td style={{ padding: "8px 10px" }}>{e.category}</td>
                <td style={{ padding: "8px 10px" }}>{e.location}</td>
                <td style={{ padding: "8px 10px", textAlign: "right" }}>{fmt(e.hours)}</td>
                <td style={{ padding: "8px 10px", textAlign: "right", whiteSpace: "nowrap" }}>
                  <button style={{ width: 30, height: 30, padding: 0, marginRight: 4 }} onClick={() => onEdit(e)} aria-label="Edit hours">✎</button>
                  <button style={{ width: 30, height: 30, padding: 0, color: "var(--danger)" }} onClick={() => onDelete(e.id)} aria-label="Delete entry">✕</button>
                </td>
              </tr>
            ))}
            {dayRows.length === 0 && (
              <tr><td colSpan={5} style={{ padding: "8px 10px", color: "var(--text-3)" }}>No entries yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}