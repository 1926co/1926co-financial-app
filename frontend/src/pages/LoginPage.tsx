import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { COUNTRIES, detectCountry } from "../utils/countries";

export function LoginPage() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState(detectCountry());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") await signup(email, password, country);
      else await login(email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="logo" style={{ padding: 0, marginBottom: 20 }}>
          Finance<span>Track</span>
        </div>
        <div className="auth-title">{mode === "signup" ? "Create your account" : "Welcome back"}</div>
        <div className="auth-sub">
          {mode === "signup" ? "Starts your 3-month free trial automatically." : "Log in to your finance tracker."}
        </div>
        {error && <div className="auth-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
            <input
              className="field"
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              className="field"
              type="password"
              placeholder="Password (min. 8 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
            {mode === "signup" && (
              <select className="field" value={country} onChange={(e) => setCountry(e.target.value)}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label} ({c.currency})
                  </option>
                ))}
              </select>
            )}
          </div>
          <button className="btn prim" type="submit" style={{ width: "100%" }} disabled={busy}>
            {busy ? "Please wait..." : mode === "signup" ? "Start free trial" : "Log in"}
          </button>
        </form>
        <div className="auth-switch">
          {mode === "signup" ? (
            <>
              Already have an account? <button onClick={() => setMode("login")}>Log in</button>
            </>
          ) : (
            <>
              New here? <button onClick={() => setMode("signup")}>Create an account</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
