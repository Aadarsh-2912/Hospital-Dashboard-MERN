import { createContext, useContext, useEffect, useState } from "react";
import { ClerkProvider, useAuth } from "@clerk/react";
import { useNavigate } from "react-router-dom";
import { api, errorMessage, setTokenGetter } from "./api";
import { authMode } from "./authMode";
import { LocalAuthProvider, useLocalAuth } from "./localAuth";
import { PORTAL } from "./portal";
import { useTheme } from "./ui";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

export const clerkEnabled =
  authMode === "clerk" && Boolean(publishableKey && publishableKey.startsWith("pk_") && !publishableKey.includes("placeholder"));

/**
 * status: "loading" | "signed-out" | "forbidden" | "error" | "admin" | "doctor" | "unconfigured"
 */
const AdminContext = createContext({ status: "loading", admin: null, doctor: null, error: "" });
export const useAdmin = () => useContext(AdminContext);

const roleStatus = (role) => (role === "ADMIN" ? "admin" : role === "DOCTOR" ? "doctor" : "forbidden");

/* ── Local (email + password) ───────────────────────────────────── */

const LocalBridge = ({ children }) => {
  const { status, user, doctor, error, signOut, retry } = useLocalAuth();
  const value = {
    status: status === "signed-in" ? roleStatus(user?.role) : status,
    admin: user,
    doctor,
    error,
    signOut,
    retry,
  };
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
};

/* ── Clerk ──────────────────────────────────────────────────────── */

const appearance = (theme) => {
  const dark = theme === "dark";
  return {
    variables: {
      colorPrimary: dark ? "#3fcf9a" : "#0b6e55",
      colorText: dark ? "#f1f0ea" : "#151714",
      colorTextSecondary: dark ? "#8b8d85" : "#6c6e67",
      colorBackground: dark ? "#121410" : "#ffffff",
      colorInputBackground: dark ? "#0c0d0b" : "#f6f5f1",
      colorInputText: dark ? "#f1f0ea" : "#151714",
      colorNeutral: dark ? "#f1f0ea" : "#151714",
      colorTextOnPrimaryBackground: dark ? "#06150d" : "#ffffff",
      borderRadius: "12px",
      fontFamily: '"Geist", system-ui, sans-serif',
      fontSize: "14px",
    },
    elements: {
      rootBox: { width: "100%" },
      cardBox: { width: "100%", boxShadow: "none", border: `1px solid ${dark ? "#22251f" : "#e3e1d9"}`, borderRadius: "18px" },
      card: { boxShadow: "none" },
      headerTitle: { fontFamily: '"Instrument Serif", Georgia, serif', fontWeight: 400, fontSize: "28px", letterSpacing: "-0.01em" },
      formButtonPrimary: { textTransform: "none", boxShadow: "none", height: "44px", borderRadius: "999px" },
    },
  };
};

const ClerkAdminBridge = ({ children }) => {
  const { isLoaded, isSignedIn, getToken, signOut, userId } = useAuth();
  const [state, setState] = useState({ status: "loading", admin: null, error: "" });

  setTokenGetter(isSignedIn ? () => getToken() : null);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setState({ status: "signed-out", admin: null, error: "" });
      return;
    }
    let cancelled = false;
    setState((s) => ({ ...s, status: "loading" }));
    api
      .get("/me")
      .then(({ data }) => {
        if (cancelled) return;
        setState({ status: roleStatus(data.user.role), doctor: data.doctor, admin: data.user, error: "" });
      })
      .catch((err) => {
        if (cancelled) return;
        const status = err?.response?.status === 403 ? "forbidden" : "error";
        setState({ status, admin: null, error: errorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, userId]);

  return <AdminContext.Provider value={{ ...state, signOut }}>{children}</AdminContext.Provider>;
};

export const AuthProvider = ({ children }) => {
  const [theme] = useTheme();
  const navigate = useNavigate();

  if (authMode === "local") {
    return (
      <LocalAuthProvider portal={PORTAL}>
        <LocalBridge>{children}</LocalBridge>
      </LocalAuthProvider>
    );
  }
  if (!clerkEnabled) {
    return (
      <AdminContext.Provider value={{ status: "unconfigured", admin: null, error: "" }}>
        {children}
      </AdminContext.Provider>
    );
  }
  return (
    <ClerkProvider
      publishableKey={publishableKey}
      appearance={appearance(theme)}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      afterSignOutUrl="/sign-in"
      signInFallbackRedirectUrl="/"
    >
      <ClerkAdminBridge>{children}</ClerkAdminBridge>
    </ClerkProvider>
  );
};
