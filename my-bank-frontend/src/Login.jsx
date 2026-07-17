import { useState } from "react";

const API_BASE = "http://127.0.0.1:8000";

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login"); // "login" | "forgot"

  // login fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // forgot-password fields
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login_username: username, password: password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Login failed.");
        return;
      }

      // server now returns { access_token, token_type, account }
      onLogin(data.account, data.access_token);
    } catch {
      setError("Could not reach the server. Is it running?");
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      const res = await fetch(`${API_BASE}/api/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_email: email, new_password: newPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Reset failed.");
        return;
      }

      setMessage("Password updated. You can log in with it now.");
      setMode("login");
      setEmail("");
      setNewPassword("");
    } catch {
      setError("Could not reach the server. Is it running?");
    }
  }

  return (
    <div style={styles.wrapper}>
      {mode === "login" ? (
        <form onSubmit={handleLogin} style={styles.form}>
          <h2 style={styles.title}>Log in</h2>

          {message && <p style={styles.success}>{message}</p>}
          {error && <p style={styles.error}>{error}</p>}

          <label style={styles.label}>
            Username
            <input
              style={styles.input}
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>

          <label style={styles.label}>
            Password
            <input
              style={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <button type="submit" style={styles.button}>
            Log in
          </button>

          <button
            type="button"
            style={styles.linkButton}
            onClick={() => {
              setMode("forgot");
              setError("");
              setMessage("");
            }}
          >
            Forgot password?
          </button>
        </form>
      ) : (
        <form onSubmit={handleReset} style={styles.form}>
          <h2 style={styles.title}>Reset password</h2>

          {error && <p style={styles.error}>{error}</p>}

          <label style={styles.label}>
            Account email
            <input
              style={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label style={styles.label}>
            New password
            <input
              style={styles.input}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8+ chars, upper, lower, number, symbol"
            />
          </label>

          <button type="submit" style={styles.button}>
            Set new password
          </button>

          <button
            type="button"
            style={styles.linkButton}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Back to log in
          </button>
        </form>
      )}
    </div>
  );
}

const styles = {
  wrapper: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "80vh",
  },
  form: {
    width: "100%",
    maxWidth: 340,
    display: "flex",
    flexDirection: "column",
    gap: "1.1rem",
  },
  title: {
    fontFamily: "Fraunces, serif",
    color: "#0b3d2e",
    margin: 0,
  },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "0.35rem",
    fontSize: "0.85rem",
    color: "#6b6455",
    fontWeight: 600,
  },
  input: {
    border: "none",
    borderBottom: "1.5px solid #d8d2c2",
    background: "transparent",
    padding: "0.5rem 0.1rem",
    fontSize: "1rem",
    outline: "none",
    color: "#1c1c1c", // black text so it's visible on the light background
  },
  button: {
    marginTop: "0.5rem",
    padding: "0.8rem",
    border: "none",
    borderRadius: 6,
    background: "#0b3d2e",
    color: "#faf8f2",
    fontWeight: 600,
    fontSize: "0.95rem",
    cursor: "pointer",
  },
  linkButton: {
    background: "none",
    border: "none",
    color: "#0b3d2e",
    fontSize: "0.85rem",
    textDecoration: "underline",
    cursor: "pointer",
    padding: 0,
  },
  error: {
    background: "#fbeceb",
    border: "1px solid #f0c7c4",
    color: "#b3261e",
    fontSize: "0.85rem",
    padding: "0.6rem 0.8rem",
    borderRadius: 6,
    margin: 0,
  },
  success: {
    background: "#eaf3ee",
    border: "1px solid #bcd8c7",
    color: "#0b3d2e",
    fontSize: "0.85rem",
    padding: "0.6rem 0.8rem",
    borderRadius: 6,
    margin: 0,
  },
};
