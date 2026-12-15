import { useState } from "react";
import { toast } from "sonner";
import Field from "./Field";
import { api, errorMessage } from "../lib/api";

const ChangePasswordForm = ({ onDone }) => {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.newPassword !== form.confirm) return setError("The new passwords don't match.");
    setBusy(true);
    try {
      await api.post("/auth/change-password", { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success("Password updated");
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
      onDone?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit}>
      <Field label="Current password" type="password" value={form.currentPassword} onChange={set("currentPassword")} autoComplete="current-password" required />
      <Field label="New password" type="password" value={form.newPassword} onChange={set("newPassword")} autoComplete="new-password" minLength={8} hint="At least 8 characters." required />
      <Field label="Confirm new password" type="password" value={form.confirm} onChange={set("confirm")} autoComplete="new-password" minLength={8} required />
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="btn btn-dark" disabled={busy}>{busy ? "Saving…" : "Update password"}</button>
      </div>
    </form>
  );
};

export default ChangePasswordForm;
