import { useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:8000";
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.com$/;

export default function CreateAccount({ onDone }) {
  const [form, setForm] = useState({
    user_name: "",
    user_email: "",
    login_username: "",
    password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [account, setAccount] = useState(null); // set on success

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function validate() {
    if (!form.user_name.trim()) return "Enter your full name.";
    if (!EMAIL_PATTERN.test(form.user_email)) return "Enter a valid email address, like name@example.com.";
    if (!form.login_username.trim()) return "Choose a username.";
    if (!PASSWORD_PATTERN.test(form.password))
      return "Your password needs at least 8 characters, with an uppercase letter, a lowercase letter, a number, and a symbol.";
    if (form.password !== form.confirm_password) return "The two passwords don't match.";
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);
    setError("");
    setBusy(true);

    try {
      const res = await fetch(`${API_BASE}/api/accounts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_name: form.user_name,
          user_email: form.user_email,
          login_username: form.login_username,
          password: form.password,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Check your details, then try again.");
        return;
      }
      setAccount(data);
    } catch {
      setError("We couldn't reach the server. Check that it's running, then try again.");
    } finally {
      setBusy(false);
    }
  }

  if (account) {
    return (
      <div className="page page-narrow">
        <h1>Your account is open</h1>
        <p className="lede">Keep your account number somewhere safe — it identifies your account.</p>

        <div className="card">
          <dl className="detail-list">
            <div className="detail-row">
              <dt>Account number</dt>
              <dd className="mono">{account.user_id}</dd>
            </div>
            <div className="detail-row">
              <dt>Name</dt>
              <dd>{account.user_name}</dd>
            </div>
            <div className="detail-row">
              <dt>Username</dt>
              <dd>{account.login_username}</dd>
            </div>
          </dl>
        </div>

        <p style={{ marginTop: "1.25rem" }}>
          <button className="btn btn-primary" onClick={onDone}>
            Continue to log in
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <h1>Open an account</h1>
      <p className="lede">A few details and you're set. Everything can be reviewed later from your dashboard.</p>

      {error && (
        <p className="status status-err" role="alert">
          <span className="status-icon" aria-hidden="true">✕</span>
          <span>
            <strong>Error: </strong>
            {error}
          </span>
        </p>
      )}

      <form className="card" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="ca-name">Full name</label>
          <input
            id="ca-name"
            name="user_name"
            type="text"
            value={form.user_name}
            onChange={handleChange}
            autoComplete="name"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="ca-email">Email</label>
          <input
            id="ca-email"
            name="user_email"
            type="email"
            value={form.user_email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="ca-username">Username</label>
          <input
            id="ca-username"
            name="login_username"
            type="text"
            value={form.login_username}
            onChange={handleChange}
            autoComplete="username"
            required
          />
          <p className="help">You'll use this to log in.</p>
        </div>

        <div className="field">
          <label htmlFor="ca-password">Password</label>
          <input
            id="ca-password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            autoComplete="new-password"
            aria-describedby="ca-password-help"
            required
          />
          <p className="help" id="ca-password-help">
            At least 8 characters, including an uppercase letter, a lowercase
            letter, a number, and a symbol.
          </p>
        </div>

        <div className="field">
          <label htmlFor="ca-confirm">Confirm password</label>
          <input
            id="ca-confirm"
            name="confirm_password"
            type="password"
            value={form.confirm_password}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />
        </div>

        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? "Opening your account…" : "Open account"}
        </button>
      </form>
    </div>
  );
}
