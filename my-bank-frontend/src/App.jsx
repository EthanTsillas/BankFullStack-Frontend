import { useState } from "react";
import CreateAccount from "./CreateAccount";
import Login from "./Login";
import Dashboard from "./Dashboard";
import "./App.css";

function Home({ onCreateAccount, onLogin }) {
  return (
    <div className="home">
      <h1>Ledger &amp; Co.</h1>
      <p>Simple banking, done right.</p>
      <div className="home-buttons">
        <button onClick={onCreateAccount}>Create Account</button>
        <button className="secondary" onClick={onLogin}>Login</button>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState("home"); // "home" | "login" | "create" | "dashboard"
  const [account, setAccount] = useState(null); // the logged-in account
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
    <div className="app-shell">
      {view !== "home" && view !== "dashboard" && (
        <button className="back-btn" onClick={() => setView("home")}>
          ← Back
        </button>
      )}

      {view === "home" && (
        <Home
          onCreateAccount={() => setView("create")}
          onLogin={() => setView("login")}
        />
      )}
      {view === "create" && <CreateAccount />}
      {view === "login" && <Login onLogin={handleLogin} />}
      {view === "dashboard" && account && (
        <Dashboard
          account={account}
          token={token}
          onLogout={handleLogout}
          onAccountUpdate={setAccount}
        />
      )}
    </div>
  );
}
