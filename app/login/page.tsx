"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Wrong email or password.");
      return;
    }
    const body = await res.json();
    router.push(body.role === "ADMIN" ? "/admin" : "/employee");
    router.refresh();
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div className="card" style={{ width: 360, borderRadius: "var(--radius-lg)", padding: "2.25rem", position: "relative", zIndex: 1 }}>
        <div
          aria-hidden="true"
          style={{
            width: 44, height: 44, borderRadius: 12, background: "var(--accent)",
            display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20,
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M3 18L8.5 10.5L12.5 15L21 4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <p className="display" style={{ fontSize: 24, margin: "0 0 4px" }}>SBI AG</p>
        <p style={{ fontSize: 13, color: "var(--text-2)", margin: "0 0 28px" }}>Sign in to track your work hours</p>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@sbi-ag.ch"
            autoComplete="username"
          />
        </div>
        <div style={{ marginBottom: 24 }}>
          <label style={{ fontSize: 12, color: "var(--text-2)", display: "block", marginBottom: 6 }}>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </div>

        <button className="primary" style={{ width: "100%" }} onClick={submit} disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
        {error && <p style={{ color: "var(--danger)", fontSize: 13, marginTop: 10 }}>{error}</p>}
      </div>

      <p style={{ position: "absolute", bottom: 20, left: 0, right: 0, textAlign: "center", fontSize: 12, color: "var(--text-3)", zIndex: 1 }}>
        Demo accounts: admin@sbi-ag.ch (admin123) · antunes / natascia / tetiana @sbi-ag.ch (pass123)
      </p>
    </div>
  );
}