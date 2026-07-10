"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Entry = {
  id: string;
  userId: string;
  userName: string;
  date: string;
  category: string;
  location: string;
  hours: number;
};
type Employee = { id: string; name: string; categories: Record<string, string[]> };

const COLORS = ["#2a78d6", "#1baf7a", "#eda100", "#4a3aa7", "#e34948", "#e87ba4"];

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<"dashboard" | "ledger" | "reports" | "employees">("dashboard");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [empFilter, setEmpFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    const [empRes, entRes] = await Promise.all([fetch("/api/employees"), fetch("/api/entries")]);
    setEmployees(await empRes.json());
    setEntries(await entRes.json());
    setLoading(false);
  }
  useEffect(() => { loadAll(); }, []);

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (loading) return <div style={{ maxWidth: 1000, margin: "0 auto", padding: 24 }}>Loading…</div>;

  return (
    <div className="admin-page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <p style={{ fontSize: 12, color: "var(--text-2)", margin: 0 }}>Signed in as</p>
          <p className="display" style={{ fontSize: 20, margin: 0 }}>Admin</p>
        </div>
        <button onClick={logout}>Sign out</button>
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 20, borderBottom: "0.5px solid var(--border)" }}>
        {(["dashboard", "ledger", "reports", "employees"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              border: "none", background: "none", height: 40, borderRadius: 0,
              borderBottom: t === tab ? "2px solid var(--accent)" : "2px solid transparent",
              color: t === tab ? "var(--text)" : "var(--text-2)",
              fontWeight: t === tab ? 500 : 400,
            }}
          >
            {t === "dashboard" ? "Dashboard" : t === "ledger" ? "Time entries" : t === "reports" ? "Reports" : "Employees"}
          </button>
        ))}
      </div>

      {tab === "dashboard" && (
        <DashboardTab employees={employees} entries={entries} empFilter={empFilter} setEmpFilter={setEmpFilter} />
      )}
      {tab === "ledger" && (
        <LedgerTab employees={employees} entries={entries} empFilter={empFilter} setEmpFilter={setEmpFilter} reload={loadAll} />
      )}
      {tab === "reports" && <ReportsTab employees={employees} entries={entries} />}
      {tab === "employees" && <EmployeesTab employees={employees} reload={loadAll} />}
    </div>
  );
}

function fmt(n: number) { return (Math.round(n * 100) / 100).toString(); }

function DashboardTab({ employees, entries, empFilter, setEmpFilter }: {
  employees: Employee[]; entries: Entry[]; empFilter: string; setEmpFilter: (v: string) => void;
}) {
  const filtered = empFilter === "all" ? entries : entries.filter((e) => e.userId === empFilter);
  const totalHours = filtered.reduce((s, e) => s + e.hours, 0);
  const today = new Date().toISOString().slice(0, 10);
  const activeToday = new Set(entries.filter((e) => e.date === today).map((e) => e.userId)).size;
  const days = new Set(filtered.map((e) => e.date)).size || 1;

  const byEmp: Record<string, number> = {};
  employees.forEach((e) => (byEmp[e.name] = 0));
  entries.forEach((e) => (byEmp[e.userName] = (byEmp[e.userName] || 0) + e.hours));
  const maxEmp = Math.max(1, ...Object.values(byEmp));

  const byCat: Record<string, number> = {};
  filtered.forEach((e) => (byCat[e.category] = (byCat[e.category] || 0) + e.hours));
  const catTotal = Object.values(byCat).reduce((a, b) => a + b, 0) || 1;

  return (
    <div>
      <div style={{ maxWidth: 280, marginBottom: 20 }}>
        <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Viewing</label>
        <select value={empFilter} onChange={(e) => setEmpFilter(e.target.value)}>
          <option value="all">All employees</option>
          {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </div>

      <div className="metric-grid-4" style={{ marginBottom: 24 }}>
        <Metric label="Total hours" value={fmt(totalHours)} />
        <Metric label="Active today" value={`${activeToday} of ${employees.length}`} />
        <Metric label="Days logged" value={String(days)} />
        <Metric label="Avg hours/day" value={fmt(totalHours / days)} />
      </div>

      <div className="dashboard-charts-grid">
        <div>
          <p style={{ fontSize: 13, fontWeight: 500, margin: "0 0 12px" }}>Hours by employee</p>
          {Object.entries(byEmp).map(([name, h], i) => (
            <div key={name} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-2)", marginBottom: 4 }}>
                <span>{name}</span><span>{fmt(h)} h</span>
              </div>
              <div style={{ background: "var(--bg)", borderRadius: 4, height: 10 }}>
                <div style={{ width: `${(h / maxEmp) * 100}%`, background: COLORS[i % COLORS.length], height: 10, borderRadius: 4 }} />
              </div>
            </div>
          ))}
        </div>
        <div>
          <p style={{ fontSize: 13, fontWeight: 500, margin: "0 0 12px" }}>Hours by category</p>
          {Object.keys(byCat).length === 0 && <p style={{ fontSize: 13, color: "var(--text-3)" }}>No data yet.</p>}
          {Object.entries(byCat).map(([cat, h], i) => (
            <div key={cat} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, fontSize: 12, color: "var(--text-2)" }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: COLORS[i % COLORS.length], flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{cat}</span>
              <span>{Math.round((h / catTotal) * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: "var(--bg)", borderRadius: 8, padding: 16 }}>
      <p style={{ fontSize: 12, color: "var(--text-2)", margin: "0 0 4px" }}>{label}</p>
      <p style={{ fontSize: 22, fontWeight: 500, margin: 0 }}>{value}</p>
    </div>
  );
}

function LedgerTab({ employees, entries, empFilter, setEmpFilter, reload }: {
  employees: Employee[]; entries: Entry[]; empFilter: string; setEmpFilter: (v: string) => void; reload: () => void;
}) {
  const rows = (empFilter === "all" ? entries : entries.filter((e) => e.userId === empFilter))
    .slice().sort((a, b) => b.date.localeCompare(a.date));

  async function editEntry(entry: Entry) {
    const val = prompt(`Adjust hours for ${entry.location} on ${entry.date}`, String(entry.hours));
    if (val === null) return;
    const num = parseFloat(val);
    if (isNaN(num) || num < 0 || num > 24) return;
    await fetch(`/api/entries/${entry.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hours: num }),
    });
    reload();
  }
  async function deleteEntry(id: string) {
    await fetch(`/api/entries/${id}`, { method: "DELETE" });
    reload();
  }

  return (
    <div>
      <div style={{ maxWidth: 280, marginBottom: 16 }}>
        <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Employee</label>
        <select value={empFilter} onChange={(e) => setEmpFilter(e.target.value)}>
          <option value="all">All employees</option>
          {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </div>
      <div className="table-wrap">
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--bg)" }}>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Date</th>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Employee</th>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Category</th>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Location</th>
              <th style={{ textAlign: "right", padding: "8px 10px" }}>Hours</th>
              <th style={{ textAlign: "right", padding: "8px 10px" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} style={{ borderTop: "0.5px solid var(--border)" }}>
                <td style={{ padding: "8px 10px" }}>{e.date}</td>
                <td style={{ padding: "8px 10px" }}>{e.userName}</td>
                <td style={{ padding: "8px 10px" }}>{e.category}</td>
                <td style={{ padding: "8px 10px" }}>{e.location}</td>
                <td style={{ padding: "8px 10px", textAlign: "right" }}>{fmt(e.hours)}</td>
                <td style={{ padding: "8px 10px", textAlign: "right" }}>
                  <button style={{ width: 30, height: 30, padding: 0, marginRight: 4 }} onClick={() => editEntry(e)} aria-label="Edit">✎</button>
                  <button style={{ width: 30, height: 30, padding: 0, color: "var(--danger)" }} onClick={() => deleteEntry(e.id)} aria-label="Delete">✕</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} style={{ padding: "8px 10px", color: "var(--text-3)" }}>No entries.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReportsTab({ employees, entries }: { employees: Employee[]; entries: Entry[] }) {
  const [from, setFrom] = useState(new Date(Date.now() - 9 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [empFilter, setEmpFilter] = useState("all");
  const [email, setEmail] = useState("admin@sbi-ag.ch");
  const [sent, setSent] = useState(false);

  const rangeRows = entries.filter((e) => e.date >= from && e.date <= to);
  const filteredRows = empFilter === "all" ? rangeRows : rangeRows.filter((e) => e.userId === empFilter);

  function triggerDownload(csv: string, filename: string) {
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Full detail: every entry — respects the employee filter above.
  function downloadDetailed() {
    const rows = filteredRows.slice().sort((a, b) =>
      a.userId === b.userId ? a.date.localeCompare(b.date) : a.userName.localeCompare(b.userName)
    );
    let csv = "Date,Employee,Category,Location,Hours\n";
    rows.forEach((e) => { csv += `${e.date},${e.userName},"${e.category}","${e.location}",${e.hours}\n`; });
    triggerDownload(csv, "work-hours-detailed.csv");
  }

  // Summary: one row per employee, just name + total hours — always all employees, ignores the filter above.
  function downloadSummary() {
    let csv = "Employee,Total hours\n";
    employees.forEach((emp) => {
      const total = rangeRows.filter((e) => e.userId === emp.id).reduce((s, e) => s + e.hours, 0);
      csv += `${emp.name},${fmt(total)}\n`;
    });
    triggerDownload(csv, "work-hours-summary.csv");
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20, alignItems: "flex-end" }}>
        <div><label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <div style={{ minWidth: 200 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Employee</label>
          <select value={empFilter} onChange={(e) => setEmpFilter(e.target.value)}>
            <option value="all">All employees</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}><label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Send to</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      </div>

      {empFilter === "all" ? (
        <AllEmployeesTable employees={employees} rows={filteredRows} />
      ) : (
        <SingleEmployeeReport employee={employees.find((e) => e.id === empFilter)!} rows={filteredRows} />
      )}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
        <button className="primary" style={{ flex: 1, minWidth: 180 }} onClick={() => setSent(true)}>Send table to email</button>
        <button onClick={downloadDetailed}>Download CSV — detailed</button>
        <button onClick={downloadSummary}>Download CSV — name + hours</button>
      </div>
      {sent && (
        <p style={{ fontSize: 13, color: "var(--success)", background: "var(--success-bg)", borderRadius: 8, padding: "10px 14px", marginTop: 12 }}>
          Report sent to {email}.
          <br /><span style={{ color: "var(--text-3)", fontSize: 12 }}>
            (Wire this button up to Resend or Nodemailer in an API route to actually send it — see README.)
          </span>
        </p>
      )}
    </div>
  );
}

function AllEmployeesTable({ employees, rows }: { employees: Employee[]; rows: Entry[] }) {
  let grandTotal = 0;
  return (
    <div className="table-wrap">
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr style={{ background: "var(--bg)" }}>
            <th style={{ textAlign: "left", padding: "8px 10px" }}>Employee</th>
            <th style={{ textAlign: "left", padding: "8px 10px" }}>Location breakdown</th>
            <th style={{ textAlign: "right", padding: "8px 10px" }}>Total hours</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((emp) => {
            const empRows = rows.filter((e) => e.userId === emp.id);
            const byLoc: Record<string, number> = {};
            empRows.forEach((e) => (byLoc[e.location] = (byLoc[e.location] || 0) + e.hours));
            const total = empRows.reduce((s, e) => s + e.hours, 0);
            grandTotal += total;
            const breakdown = Object.entries(byLoc).map(([l, h]) => `${l} ${fmt(h)}`).join(", ") || "—";
            return (
              <tr key={emp.id} style={{ borderTop: "0.5px solid var(--border)" }}>
                <td style={{ padding: "8px 10px" }}>{emp.name}</td>
                <td style={{ padding: "8px 10px", color: "var(--text-2)" }}>{breakdown}</td>
                <td style={{ padding: "8px 10px", textAlign: "right" }}>{fmt(total)}</td>
              </tr>
            );
          })}
          <tr style={{ borderTop: "0.5px solid var(--border)", background: "var(--bg)" }}>
            <td style={{ padding: "8px 10px", fontWeight: 500 }}>Total</td><td></td>
            <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 500 }}>{fmt(grandTotal)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// Single-employee view: day-by-day list + category totals, mirroring the
// "Summary" block found in the source Excel files.
function SingleEmployeeReport({ employee, rows }: { employee: Employee; rows: Entry[] }) {
  const dayRows = rows.slice().sort((a, b) => a.date.localeCompare(b.date));
  const byCategory: Record<string, number> = {};
  rows.forEach((e) => (byCategory[e.category] = (byCategory[e.category] || 0) + e.hours));
  const totalHours = rows.reduce((s, e) => s + e.hours, 0);

  return (
    <div>
      <p style={{ fontSize: 13, fontWeight: 500, margin: "0 0 8px" }}>Days worked — {employee.name}</p>
      <div className="table-wrap" style={{ marginBottom: 20 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--bg)" }}>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Date</th>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Category</th>
              <th style={{ textAlign: "left", padding: "8px 10px" }}>Location</th>
              <th style={{ textAlign: "right", padding: "8px 10px" }}>Hours</th>
            </tr>
          </thead>
          <tbody>
            {dayRows.map((e) => (
              <tr key={e.id} style={{ borderTop: "0.5px solid var(--border)" }}>
                <td style={{ padding: "8px 10px" }}>{e.date}</td>
                <td style={{ padding: "8px 10px" }}>{e.category}</td>
                <td style={{ padding: "8px 10px" }}>{e.location}</td>
                <td style={{ padding: "8px 10px", textAlign: "right" }}>{fmt(e.hours)}</td>
              </tr>
            ))}
            {dayRows.length === 0 && (
              <tr><td colSpan={4} style={{ padding: "8px 10px", color: "var(--text-3)" }}>No entries in this range.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <p style={{ fontSize: 13, fontWeight: 500, margin: "0 0 8px" }}>Summary</p>
      <div className="table-wrap">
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
            <tr style={{ borderTop: "0.5px solid var(--border)", background: "var(--bg)" }}>
              <td style={{ padding: "8px 10px", fontWeight: 500 }}>Total hours</td>
              <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 500 }}>{fmt(totalHours)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Admin: create new employee accounts with their own categories/locations.
function EmployeesTab({ employees, reload }: { employees: Employee[]; reload: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cats, setCats] = useState<{ name: string; locations: string }[]>([{ name: "", locations: "" }]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  function updateCat(i: number, field: "name" | "locations", value: string) {
    setCats((prev) => prev.map((c, idx) => (idx === i ? { ...c, [field]: value } : c)));
  }
  function addCatRow() { setCats((prev) => [...prev, { name: "", locations: "" }]); }
  function removeCatRow(i: number) { setCats((prev) => prev.filter((_, idx) => idx !== i)); }

  async function submit() {
    setError(""); setSuccess("");
    if (!name.trim() || !email.trim() || !password) {
      setError("Name, email and password are required.");
      return;
    }
    const categories: Record<string, string[]> = {};
    cats.forEach((c) => {
      if (!c.name.trim()) return;
      categories[c.name.trim()] = c.locations.split(",").map((l) => l.trim()).filter(Boolean);
    });

    setSaving(true);
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, categories }),
    });
    setSaving(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not create this account.");
      return;
    }
    setSuccess(`Account created for ${name}.`);
    setName(""); setEmail(""); setPassword(""); setCats([{ name: "", locations: "" }]);
    reload();
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 24 }}>
      <div>
        <p style={{ fontSize: 13, fontWeight: 500, margin: "0 0 12px" }}>Current employees</p>
        <div className="table-wrap">
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "var(--bg)" }}>
                <th style={{ textAlign: "left", padding: "8px 10px" }}>Name</th>
                <th style={{ textAlign: "left", padding: "8px 10px" }}>Categories</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id} style={{ borderTop: "0.5px solid var(--border)" }}>
                  <td style={{ padding: "8px 10px" }}>{e.name}</td>
                  <td style={{ padding: "8px 10px", color: "var(--text-2)" }}>{Object.keys(e.categories).join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ padding: 20, maxWidth: 520 }}>
        <p style={{ fontSize: 13, fontWeight: 500, margin: "0 0 16px" }}>Add a new employee</p>

        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Full name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maria Rossi" />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@sbi-ag.ch" />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Temporary password</label>
          <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
        </div>

        <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Categories &amp; locations</label>
        <p style={{ fontSize: 12, color: "var(--text-3)", margin: "-2px 0 8px" }}>
          One row per category. List locations separated by commas. Using an existing category name reuses its locations too.
        </p>
        {cats.map((c, i) => (
          <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input
              value={c.name}
              onChange={(e) => updateCat(i, "name", e.target.value)}
              placeholder="Category name"
              style={{ flex: 1 }}
            />
            <input
              value={c.locations}
              onChange={(e) => updateCat(i, "locations", e.target.value)}
              placeholder="Location A, Location B, ..."
              style={{ flex: 2 }}
            />
            {cats.length > 1 && (
              <button type="button" onClick={() => removeCatRow(i)} style={{ width: 40, padding: 0, color: "var(--danger)" }} aria-label="Remove category">✕</button>
            )}
          </div>
        ))}
        <button type="button" onClick={addCatRow} style={{ marginBottom: 16 }}>+ Add category</button>

        <button className="primary" style={{ width: "100%" }} onClick={submit} disabled={saving}>
          {saving ? "Creating…" : "Create account"}
        </button>
        {error && <p style={{ color: "var(--danger)", fontSize: 13, marginTop: 10 }}>{error}</p>}
        {success && (
          <p style={{ fontSize: 13, color: "var(--success)", background: "var(--success-bg)", borderRadius: 8, padding: "10px 14px", marginTop: 12 }}>
            {success}
          </p>
        )}
      </div>
    </div>
  );
}
