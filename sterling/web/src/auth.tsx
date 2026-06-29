import React, { useState } from "react";
import { LogIn, UserRound, X, Check, LogOut } from "lucide-react";
import { login, register, getToken, getStoredUser, clearSession } from "./api";

/* A compact account control for the top bar. When signed out it offers sign in
   / create account; when signed in it shows the account and a sign-out action.
   Data sync is handled in storage.ts — here we just manage the session and
   reload so the app re-boots against the right data source. */
export function AccountButton() {
  const [open, setOpen] = useState(false);
  const token = getToken();
  const user = getStoredUser();

  return (
    <>
      <button className="sc-btn sc-btn-ghost sc-btn-sm" onClick={() => setOpen(true)} title="Account">
        {token ? <UserRound size={15} /> : <LogIn size={15} />}
        <span className="sc-acct-label">{token ? (user?.email?.split("@")[0] || "Account") : "Sign in"}</span>
      </button>
      {open && <AuthModal onClose={() => setOpen(false)} signedIn={!!token} user={user} />}
    </>
  );
}

function AuthModal({ onClose, signedIn, user }: { onClose: () => void; signedIn: boolean; user: any }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null); setBusy(true);
    try {
      if (mode === "register") await register(email, password);
      else await login(email, password);
      window.location.reload(); // re-boot and pull synced data
    } catch (e: any) {
      setErr(e.message || "Something went wrong.");
      setBusy(false);
    }
  };

  const signOut = () => { clearSession(); window.location.reload(); };

  return (
    <div className="sc-overlay" onMouseDown={onClose}>
      <div className="sc-modal" style={{ maxWidth: 400 }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sc-modal-head">
          <h3>{signedIn ? "Your account" : mode === "login" ? "Sign in" : "Create account"}</h3>
          <button className="sc-iconbtn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        {signedIn ? (
          <div className="sc-modal-body">
            <div className="sc-acct-row">
              <span className="sc-acct-avatar">{(user?.email?.[0] || "?").toUpperCase()}</span>
              <div>
                <div className="sc-set-label">{user?.email}</div>
                <div className="sc-muted">Your data syncs to this account.</div>
              </div>
            </div>
            <button className="sc-btn sc-btn-danger" style={{ marginTop: 16, width: "100%", justifyContent: "center" }} onClick={signOut}>
              <LogOut size={15} /> Sign out
            </button>
            <p className="sc-muted" style={{ marginTop: 12, fontSize: 12 }}>
              Signing out keeps your data on this device but stops syncing until you sign back in.
            </p>
          </div>
        ) : (
          <div className="sc-modal-body" onKeyDown={(e) => { if (e.key === "Enter") submit(); }}>
            <div className="sc-field" style={{ marginBottom: 12 }}>
              <label>Email</label>
              <input type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="sc-field">
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "register" ? "At least 8 characters" : "••••••••"} />
            </div>
            {err && <div className="sc-auth-err">{err}</div>}
            <button className="sc-btn sc-btn-primary" style={{ marginTop: 16, width: "100%", justifyContent: "center" }} disabled={busy} onClick={submit}>
              <Check size={15} /> {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
            </button>
            <div className="sc-auth-toggle">
              {mode === "login" ? (
                <>New to Sterling? <button onClick={() => { setErr(null); setMode("register"); }}>Create an account</button></>
              ) : (
                <>Already have an account? <button onClick={() => { setErr(null); setMode("login"); }}>Sign in</button></>
              )}
            </div>
            <p className="sc-muted" style={{ marginTop: 10, fontSize: 11.5, textAlign: "center" }}>
              You can use Sterling fully offline without an account — sign in only to sync across devices.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
