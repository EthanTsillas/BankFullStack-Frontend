import { useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:8000";

function Status({ kind, children }) {
  // Icon + word + color together, so no state relies on color alone
  const ok = kind === "ok";
  return (
    <p className={`status ${ok ? "status-ok" : "status-err"}`} role={ok ? "status" : "alert"}>
      <span className="status-icon" aria-hidden="true">{ok ? "✓" : "✕"}</span>
      <span>
        <strong>{ok ? "Success: " : "Error: "}</strong>
        {children}
      </span>
    </p>
  );
}

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login"); // "login" | "forgot"
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function switchMode(next) {
    setMode(next);
    setError("");
    setMessage("");
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);

    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login_username: username, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Check your username and password, then try again.");
        return;
      }
      onLogin(data.account, data.access_token);
    } catch {
      setError("We couldn't reach the server. Check that it's running, then try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);

    try {
      const res = await fetch(`${API_BASE}/api/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_email: email, new_password: newPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "We couldn't reset that password.");
        return;
      }
      setMessage("Your password is updated. Log in with it below.");
      setMode("login");
      setEmail("");
      setNewPassword("");
    } catch {
      setError("We couldn't reach the server. Check that it's running, then try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page page-narrow">
      {mode === "login" ? (
        <>
          <h1>Log in</h1>
          <p className="lede">Welcome back. Enter your details to open your account.</p>

          {message && <Status kind="ok">{message}</Status>}
          {error && <Status kind="err">{error}</Status>}

          <form className="card" onSubmit={handleLogin}>
            <div className="field">
              <label htmlFor="login-username">Username</label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="input-row">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-pressed={showPassword}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? "Logging in…" : "Log in"}
            </button>

            <button type="button" className="btn-quiet" onClick={() => switchMode("forgot")}>
              Forgot your password?
            </button>
          </form>
        </>
      ) : (
        <>
          <h1>Reset your password</h1>
          <p className="lede">Enter the email on your account and choose a new password.</p>

          {error && <Status kind="err">{error}</Status>}

          <form className="card" onSubmit={handleReset}>
            <div className="field">
              <label htmlFor="reset-email">Account email</label>
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reset-password">New password</label>
              <input
                id="reset-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              <p className="help">
                At least 8 characters, including an uppercase letter, a lowercase
                letter, a number, and a symbol.
              </p>
            </div>

            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Set new password"}
            </button>

            <button type="button" className="btn-quiet" onClick={() => switchMode("login")}>
              Back to log in
            </button>
          </form>
        </>
      )}
    </div>
  );
}
