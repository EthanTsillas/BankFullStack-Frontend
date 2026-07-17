import { useState } from "react";
import CreateAccount from "./CreateAccount";
import Login from "./Login";
import Dashboard from "./Dashboard";

function Home({ onCreateAccount, onLogin }) {
  return (
    <div className="page home-hero">
      <h1>Banking that keeps a clear record.</h1>
      <p className="lede">
        Open an account in about a minute, then deposit, withdraw, and review
        every transaction from one place.
      </p>
      <div className="home-actions">
        <button className="btn btn-primary" onClick={onCreateAccount}>
          Open an account
        </button>
        <button className="btn btn-secondary" onClick={onLogin}>
          Log in
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState("home"); // "home" | "login" | "create" | "dashboard"
  const [account, setAccount] = useState(null);
  const [token, setToken] = useState(null); // the JWT proving who we are

  function handleLogin(loggedInAccount, accessToken) {
    setAccount(loggedInAccount);
    setToken(accessToken);
    setView("dashboard");
  }

  function handleLogout() {
    setAccount(null);
    setToken(null); // throwing away the token IS the logout
    setView("home");
  }

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>

      <header className="site-header">
        <button
          className="brand"
          onClick={() => account == null && setView("home")}
          aria-label="Ledger and Co. home"
        >
          <span className="brand-mark" aria-hidden="true">
            §
          </span>
          Ledger &amp; Co.
        </button>

        <div className="header-user">
          {account ? (
            <>
              <span>Signed in as {account.user_name}</span>
              <button className="btn btn-secondary" style={{ borderColor: "#fff", color: "#fff" }} onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            view !== "home" && (
              <button
                className="btn btn-secondary"
                style={{ borderColor: "#fff", color: "#fff" }}
                onClick={() => setView("home")}
              >
                Back to home
              </button>
            )
          )}
        </div>
      </header>

      <main id="main">
        {view === "home" && (
          <Home onCreateAccount={() => setView("create")} onLogin={() => setView("login")} />
        )}
        {view === "create" && <CreateAccount onDone={() => setView("login")} />}
        {view === "login" && <Login onLogin={handleLogin} />}
        {view === "dashboard" && account && (
          <Dashboard account={account} token={token} onAccountUpdate={setAccount} onLogout={handleLogout} />
        )}
      </main>

      <footer className="site-footer">
        Ledger &amp; Co. — a training project. Not a real bank; please don't
        deposit real feelings.
      </footer>
    </div>
  );
}
