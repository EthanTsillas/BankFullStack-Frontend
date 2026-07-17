import { useState } from "react";

const API_BASE = "http://127.0.0.1:8000";

export default function Dashboard({ account, token, onLogout, onAccountUpdate }) {
  // every protected request must carry the token, like showing a wristband at the door
  const authHeaders = { Authorization: `Bearer ${token}` };
  const [tab, setTab] = useState("info"); // "info" | "deposit" | "withdraw" | "history"
  const [amount, setAmount] = useState("");
  const [transactions, setTransactions] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function switchTab(next) {
    setTab(next);
    setAmount("");
    setMessage("");
    setError("");
    if (next === "history") loadTransactions();
  }

  async function loadTransactions() {
    try {
      const res = await fetch(`${API_BASE}/api/accounts/${account.user_id}/transactions`, {
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok) setTransactions(data.transactions);
      else setError("Could not load transactions.");
    } catch {
      setError("Could not reach the server.");
    }
  }

  async function handleMoney(e, kind) {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const res = await fetch(`${API_BASE}/api/accounts/${account.user_id}/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ amount: Number(amount) }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Request failed.");
        return;
      }

      onAccountUpdate(data); // updated balance comes back from the server
      setMessage(`${kind === "deposit" ? "Deposited" : "Withdrew"} $${amount}. New balance: $${data.user_balance}`);
      setAmount("");
    } catch {
      setError("Could not reach the server.");
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Welcome, {account.user_name}</h2>
          <p style={styles.balance}>Balance: ${account.user_balance}</p>
        </div>
        <button style={styles.logout} onClick={onLogout}>
          Log off
        </button>
      </div>

      <div style={styles.tabs}>
        <button style={tab === "info" ? styles.tabActive : styles.tab} onClick={() => switchTab("info")}>
          Account Info
        </button>
        <button style={tab === "deposit" ? styles.tabActive : styles.tab} onClick={() => switchTab("deposit")}>
          Deposit
        </button>
        <button style={tab === "withdraw" ? styles.tabActive : styles.tab} onClick={() => switchTab("withdraw")}>
          Withdraw
        </button>
        <button style={tab === "history" ? styles.tabActive : styles.tab} onClick={() => switchTab("history")}>
          Transactions
        </button>
      </div>

      {message && <p style={styles.success}>{message}</p>}
      {error && <p style={styles.error}>{error}</p>}

      {tab === "info" && (
        <div style={styles.card}>
          <Row label="Account No." value={account.user_id} />
          <Row label="Name" value={account.user_name} />
          <Row label="Email" value={account.user_email} />
          <Row label="Username" value={account.login_username} />
          <Row label="Opened" value={account.creation_date} />
          <Row label="Balance" value={`$${account.user_balance}`} />
        </div>
      )}

      {(tab === "deposit" || tab === "withdraw") && (
        <form style={styles.card} onSubmit={(e) => handleMoney(e, tab)}>
          <label style={styles.label}>
            Amount to {tab}
            <input
              style={styles.input}
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </label>
          <button type="submit" style={styles.button}>
            {tab === "deposit" ? "Deposit" : "Withdraw"}
          </button>
        </form>
      )}

      {tab === "history" && (
        <div style={styles.card}>
          {transactions === null && <p>Loading…</p>}
          {transactions && transactions.length === 0 && <p>No transactions yet.</p>}
          {transactions &&
            transactions.map((t, i) => (
              <Row
                key={i}
                label={t.type}
                value={`$${t.amount} — ${new Date(t.time).toLocaleString()}`}
              />
            ))}
        </div>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div style={styles.row}>
      <span style={styles.rowLabel}>{label}</span>
      <span style={styles.rowValue}>{String(value)}</span>
    </div>
  );
}

const styles = {
  wrapper: {
    maxWidth: 560,
    margin: "0 auto",
    padding: "1rem 1.5rem 3rem",
    color: "#1c1c1c",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "1.5rem",
  },
  title: {
    fontFamily: "Fraunces, serif",
    color: "#0b3d2e",
    margin: "0 0 0.25rem",
  },
  balance: {
    margin: 0,
    color: "#6b6455",
    fontWeight: 600,
  },
  logout: {
    background: "transparent",
    border: "1.5px solid #0b3d2e",
    color: "#0b3d2e",
    borderRadius: 6,
    padding: "0.5rem 1rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  tabs: {
    display: "flex",
    gap: "0.5rem",
    marginBottom: "1.25rem",
    flexWrap: "wrap",
  },
  tab: {
    background: "transparent",
    border: "1px solid #d8d2c2",
    borderRadius: 999,
    padding: "0.45rem 0.9rem",
    fontSize: "0.85rem",
    cursor: "pointer",
    color: "#1c1c1c",
  },
  tabActive: {
    background: "#0b3d2e",
    border: "1px solid #0b3d2e",
    borderRadius: 999,
    padding: "0.45rem 0.9rem",
    fontSize: "0.85rem",
    cursor: "pointer",
    color: "#faf8f2",
    fontWeight: 600,
  },
  card: {
    background: "#fff",
    border: "1px solid #d8d2c2",
    borderRadius: 10,
    padding: "1.25rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    gap: "1rem",
    borderBottom: "1px solid #eee8da",
    paddingBottom: "0.5rem",
  },
  rowLabel: {
    fontSize: "0.8rem",
    fontWeight: 600,
    color: "#6b6455",
    textTransform: "uppercase",
  },
  rowValue: {
    fontSize: "0.95rem",
    textAlign: "right",
    color: "#1c1c1c",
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
    color: "#1c1c1c",
  },
  button: {
    padding: "0.8rem",
    border: "none",
    borderRadius: 6,
    background: "#0b3d2e",
    color: "#faf8f2",
    fontWeight: 600,
    fontSize: "0.95rem",
    cursor: "pointer",
  },
  error: {
    background: "#fbeceb",
    border: "1px solid #f0c7c4",
    color: "#b3261e",
    fontSize: "0.85rem",
    padding: "0.6rem 0.8rem",
    borderRadius: 6,
  },
  success: {
    background: "#eaf3ee",
    border: "1px solid #bcd8c7",
    color: "#0b3d2e",
    fontSize: "0.85rem",
    padding: "0.6rem 0.8rem",
    borderRadius: 6,
  },
};
