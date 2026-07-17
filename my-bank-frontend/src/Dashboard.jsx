import { useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:8000";

const money = (n) =>
  Number(n).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function Status({ kind, children }) {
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

export default function Dashboard({ account, token, onAccountUpdate, onLogout }) {
  const [tab, setTab] = useState("info"); // "info" | "deposit" | "withdraw" | "history"
  const [amount, setAmount] = useState("");
  const [transactions, setTransactions] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false); // has the user opened the close-account confirm?
  const [closePassword, setClosePassword] = useState("");

  // every protected request carries the token, like showing a wristband at the door
  const authHeaders = { Authorization: `Bearer ${token}` };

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
      else setError("We couldn't load your transactions. Try again in a moment.");
    } catch {
      setError("We couldn't reach the server.");
    }
  }

  async function handleMoney(e, kind) {
    e.preventDefault();
    setMessage("");
    setError("");
    setBusy(true);

    try {
      const res = await fetch(`${API_BASE}/api/accounts/${account.user_id}/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ amount: Number(amount) }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "That didn't go through. Check the amount and try again.");
        return;
      }

      onAccountUpdate(data);
      setMessage(
        `${kind === "deposit" ? "Deposited" : "Withdrew"} ${money(amount)}. Your new balance is ${money(data.user_balance)}.`
      );
      setAmount("");
    } catch {
      setError("We couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCloseAccount(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const res = await fetch(`${API_BASE}/api/accounts/${account.user_id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ password: closePassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "We couldn't close the account.");
        return;
      }

      onLogout(); // account is gone; end the session
    } catch {
      setError("We couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <h1>Welcome, {account.user_name}</h1>

      <div className="balance-panel">
        <p className="balance-label">Available balance</p>
        <p className="balance-amount">{money(account.user_balance)}</p>
      </div>

      <nav className="tabs" aria-label="Account sections">
        {[
          ["info", "Account details"],
          ["deposit", "Deposit"],
          ["withdraw", "Withdraw"],
          ["history", "Transactions"],
        ].map(([key, label]) => (
          <button key={key} className="tab" aria-pressed={tab === key} onClick={() => switchTab(key)}>
            {label}
          </button>
        ))}
      </nav>

      <div aria-live="polite">
        {message && <Status kind="ok">{message}</Status>}
        {error && <Status kind="err">{error}</Status>}
      </div>

      {tab === "info" && (
        <>
          <div className="card">
            <h2>Account details</h2>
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
                <dt>Email</dt>
                <dd>{account.user_email}</dd>
              </div>
              <div className="detail-row">
                <dt>Username</dt>
                <dd>{account.login_username}</dd>
              </div>
              <div className="detail-row">
                <dt>Opened</dt>
                <dd>{new Date(account.creation_date).toLocaleDateString()}</dd>
              </div>
              <div className="detail-row">
                <dt>Balance</dt>
                <dd className="mono">{money(account.user_balance)}</dd>
              </div>
            </dl>
          </div>

          <div className="danger-card">
            <h2>Close this account</h2>
            {!closing ? (
              <>
                <p>
                  Closing your account permanently deletes it, including your
                  transaction history{account.user_balance > 0 && (
                    <> and your remaining balance of <strong>{money(account.user_balance)}</strong></>
                  )}. This can't be undone.
                </p>
                <button className="btn btn-danger" onClick={() => setClosing(true)}>
                  Close account…
                </button>
              </>
            ) : (
              <form onSubmit={handleCloseAccount}>
                <div className="field">
                  <label htmlFor="close-password">Enter your password to confirm</label>
                  <input
                    id="close-password"
                    type="password"
                    value={closePassword}
                    onChange={(e) => setClosePassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <p className="help">
                    This permanently deletes account {account.user_id}. There is no way back.
                  </p>
                </div>
                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                  <button className="btn btn-danger" type="submit" disabled={busy}>
                    {busy ? "Closing…" : "Permanently close account"}
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => {
                      setClosing(false);
                      setClosePassword("");
                      setError("");
                    }}
                  >
                    Keep my account
                  </button>
                </div>
              </form>
            )}
          </div>
        </>
      )}

      {(tab === "deposit" || tab === "withdraw") && (
        <form className="card" onSubmit={(e) => handleMoney(e, tab)}>
          <h2>{tab === "deposit" ? "Deposit money" : "Withdraw money"}</h2>
          <div className="field">
            <label htmlFor="amount">Amount in dollars</label>
            <input
              id="amount"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            {tab === "withdraw" && (
              <p className="help">You can withdraw up to {money(account.user_balance)}.</p>
            )}
          </div>
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy
              ? "Working…"
              : tab === "deposit"
                ? `Deposit${amount ? ` ${money(amount)}` : ""}`
                : `Withdraw${amount ? ` ${money(amount)}` : ""}`}
          </button>
        </form>
      )}

      {tab === "history" && (
        <div className="card">
          <h2>Transactions</h2>
          {transactions === null && <p className="empty">Loading your transactions…</p>}
          {transactions && transactions.length === 0 && (
            <p className="empty">No transactions yet. Your first deposit will show up here.</p>
          )}
          {transactions &&
            transactions.map((t, i) => {
              const isDeposit = t.type === "Deposit";
              return (
                <div className="txn" key={i}>
                  <span className={`txn-icon ${isDeposit ? "txn-icon-in" : "txn-icon-out"}`} aria-hidden="true">
                    {isDeposit ? "↓" : "↑"}
                  </span>
                  <span className="txn-body">
                    <p className="txn-type">{isDeposit ? "Deposit in" : "Withdrawal out"}</p>
                    <p className="txn-time">{new Date(t.time).toLocaleString()}</p>
                  </span>
                  <span className="txn-amount">
                    {isDeposit ? "+" : "−"}
                    {money(t.amount)}
                  </span>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
