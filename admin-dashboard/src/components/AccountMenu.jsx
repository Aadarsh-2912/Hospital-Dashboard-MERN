import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { UserButton } from "@clerk/react";
import { KeyRound, LogOut, X } from "lucide-react";
import ChangePasswordForm from "./ChangePasswordForm";
import { authMode } from "../lib/authMode";
import { useLocalAuth } from "../lib/localAuth";

const LocalMenu = ({ up = false }) => {
  const { user, signOut } = useLocalAuth();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState(false);
  const root = useRef(null);

  useEffect(() => {
    if (!open) return;
    const away = (e) => !root.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  useEffect(() => {
    if (!dialog) return;
    const esc = (e) => e.key === "Escape" && setDialog(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [dialog]);

  if (!user) return null;
  const initials = `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || user.email[0].toUpperCase();
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;

  return (
    <div className="acct" ref={root}>
      <button className="acct-btn" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu">
        {initials}
      </button>
      {open && (
        <div className={`acct-pop ${up ? "up" : ""}`} role="menu">
          <div className="acct-who">
            <strong>{name}</strong>
            <span>{user.email}</span>
          </div>
          <button role="menuitem" className="acct-item" onClick={() => (setOpen(false), setDialog(true))}>
            <KeyRound size={16} /> Change password
          </button>
          <button role="menuitem" className="acct-item" onClick={signOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
      {dialog &&
        createPortal(
          <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && setDialog(false)}>
            <div className="modal-card float" role="dialog" aria-modal="true" aria-label="Change password">
              <div className="modal-head">
                <h2>Change password</h2>
                <button className="icon-btn" onClick={() => setDialog(false)} aria-label="Close"><X size={18} /></button>
              </div>
              <ChangePasswordForm onDone={() => setDialog(false)} />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

/** Avatar menu: Clerk's UserButton in clerk mode, our own menu in local mode. */
const AccountMenu = (props) => (authMode === "clerk" ? <UserButton /> : <LocalMenu {...props} />);

export default AccountMenu;
