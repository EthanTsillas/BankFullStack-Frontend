import { useState } from "react";

const API_BASE = "http://127.0.0.1:8000";
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.com$/;

export default function CreateAccount() {
  const [form, setForm] = useState({
    user_name: "",
    user_email: "",
    login_username: "",
    password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [account, setAccount] = useState(null); // set on success

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function validate() {
    if (!form.user_name.trim()) return "Enter your full name.";
    if (!EMAIL_PATTERN.test(form.user_email)) return "Enter a valid email.";
    if (!form.login_username.trim()) return "Choose a username.";
    if (!PASSWORD_PATTERN.test(form.password))
      return "Password needs 8+ chars with upper, lower, number, and symbol.";
    if (form.password !== form.confirm_password) return "Passwords don't match.";
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);
    setError("");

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
        setError(typeof data.detail === "string" ? data.detail : "Please check your details.");
        return;
      }
      setAccount(data);
    } catch {
      setError("Could not reach the server. Is it running?");
    }
  }

  // ---- success view ----
  if (account) {
    return (
      <div style={styles.wrapper}>
        <div style={styles.form}>
          <h2 style={styles.title}>Account created ✓</h2>
          <p>Your account number is:</p>
          <p style={styles.accountId}>{account.user_id}</p>
          <p style={styles.hint}>Save this — you'll use it to look up your account.</p>
        </div>
      </div>
    );
  }

  // ---- form view ----
  return (
    <div style={styles.wrapper}>
      <form onSubmit={handleSubmit} style={styles.form}>
        <h2 style={styles.title}>Open a new account</h2>

        {error && <p style={styles.error}>{error}</p>}

        <label style={styles.label}>
          Full name
          <input style={styles.input} name="user_name" value={form.user_name} onChange={handleChange} />
        </label>

        <label style={styles.label}>
          Email
          <input style={styles.input} name="user_email" type="email" value={form.user_email} onChange={handleChange} />
        </label>

        <label style={styles.label}>
          Username
          <input style={styles.input} name="login_username" value={form.login_username} onChange={handleChange} />
        </label>

        <label style={styles.label}>
          Password
          <input style={styles.input} name="password" type="password" value={form.password} onChange={handleChange} />
        </label>

        <label style={styles.label}>
          Confirm password
          <input style={styles.input} name="confirm_password" type="password" value={form.confirm_password} onChange={handleChange} />
        </label>

        <p style={styles.hint}>Needs an uppercase letter, lowercase letter, number, and symbol.</p>

        <button type="submit" style={styles.button}>Open account</button>
      </form>
    </div>
  );
}

const styles = {
  wrapper: { display: "flex", justifyContent: "center", alignItems: "center", minHeight: "80vh" },
  form: { width: "100%", maxWidth: 340, display: "flex", flexDirection: "column", gap: "1.1rem" },
  title: { fontFamily: "Fraunces, serif", color: "#0b3d2e", margin: 0 },
  label: { display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.85rem", color: "#6b6455", fontWeight: 600 },
  input: { border: "none", borderBottom: "1.5px solid #d8d2c2", background: "transparent", padding: "0.5rem 0.1rem", fontSize: "1rem", outline: "none", color: "#1c1c1c" },
  button: { marginTop: "0.5rem", padding: "0.8rem", border: "none", borderRadius: 6, background: "#0b3d2e", color: "#faf8f2", fontWeight: 600, fontSize: "0.95rem", cursor: "pointer" },
  hint: { fontSize: "0.78rem", color: "#7a7364", margin: 0 },
  error: { background: "#fbeceb", border: "1px solid #f0c7c4", color: "#b3261e", fontSize: "0.85rem", padding: "0.6rem 0.8rem", borderRadius: 6, margin: 0 },
  accountId: { fontFamily: "monospace", fontSize: "1.6rem", fontWeight: 600, color: "#0b3d2e", margin: 0 },
};
