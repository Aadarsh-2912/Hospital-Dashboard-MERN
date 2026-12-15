import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, X } from "lucide-react";

/** Shows a login (email + one-time password) after an admin creates or resets an account. */
const CredentialsModal = ({ title = "Login details", email, password, note, onClose }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Email: ${email}\nPassword: ${password}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the text is selectable */
    }
  };

  return createPortal(
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card float" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <p className="muted small">{note || "Share these with them securely. The password is shown only once."}</p>
        <dl className="cred">
          <dt>Email</dt>
          <dd>{email}</dd>
          <dt>Temporary password</dt>
          <dd><code>{password}</code></dd>
        </dl>
        <div className="form-actions">
          <button className="btn btn-primary" onClick={copy}>
            {copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy details</>}
          </button>
          <button className="btn btn-ghost" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CredentialsModal;
