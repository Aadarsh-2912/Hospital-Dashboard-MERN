import { useState } from "react";
import { Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import Field from "./Field";
import { errorMessage } from "../lib/api";
import { useLocalAuth } from "../lib/localAuth";
import { showDemoLogins } from "../lib/authMode";

/**
 * Email + password form for local auth.
 * @param {"sign-in"|"sign-up"} mode
 * @param {{label:string,email:string,password:string}[]} [demo] one-click test accounts (when VITE_DEMO_LOGINS=true)
 * @param {(user:object)=>void} onDone called after a successful sign-in / sign-up
 */
const AuthForm = ({ mode, onDone, demo = [], submitLabel }) => {
  const { signIn, signUp } = useLocalAuth();
  const isSignUp = mode === "sign-up";
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const run = async (creds) => {
    setBusy(true);
    setError("");
    try {
      const user = isSignUp ? await signUp(creds) : await signIn(creds.email, creds.password);
      onDone?.(user);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run(form);
  };

  const quick = (account) => {
    setForm((f) => ({ ...f, email: account.email, password: account.password }));
    run({ ...form, email: account.email, password: account.password });
  };

  return (
    <div className="auth-form-wrap">
      <form className="auth-card float" onSubmit={submit} noValidate={false}>
        {isSignUp && (
          <div className="form-row">
            <Field label="First name" value={form.firstName} onChange={set("firstName")} autoComplete="given-name" required />
            <Field label="Last name" value={form.lastName} onChange={set("lastName")} autoComplete="family-name" required />
          </div>
        )}
        <Field label="Email" type="email" value={form.email} onChange={set("email")} autoComplete="email" required />
        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <div className="pw-wrap">
            <input
              id="auth-password"
              type={show ? "text" : "password"}
              value={form.password}
              onChange={set("password")}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              minLength={isSignUp ? 8 : undefined}
              required
            />
            <button type="button" className="pw-toggle" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {isSignUp && <p className="field-hint">At least 8 characters.</p>}
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}

        <button className="btn btn-dark auth-submit" disabled={busy}>
          {busy ? "Please wait…" : (
            <>
              {isSignUp ? <UserPlus size={17} /> : <LogIn size={17} />}
              {submitLabel || (isSignUp ? "Create account" : "Sign in")}
            </>
          )}
        </button>
      </form>

      {showDemoLogins && !isSignUp && demo.length > 0 && (
        <div className="demo-box" aria-label="Demo accounts">
          <span className="demo-title">Test accounts — click to sign in</span>
          <div className="demo-list">
            {demo.map((d) => (
              <button key={d.email} type="button" className="demo-chip" disabled={busy} onClick={() => quick(d)}>
                <strong>{d.label}</strong>
                <span>{d.email}</span>
              </button>
            ))}
          </div>
          <span className="demo-pw">Password for all: <code>{demo[0].password}</code></span>
        </div>
      )}
    </div>
  );
};

export default AuthForm;
