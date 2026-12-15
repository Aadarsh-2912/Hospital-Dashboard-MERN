import { createContext, useContext } from "react";
import { ClerkProvider, useAuth, useUser } from "@clerk/react";
import { useNavigate } from "react-router-dom";
import { setTokenGetter } from "./api";
import { authMode } from "./authMode";
import { LocalAuthProvider, useLocalAuth } from "./localAuth";
import { useTheme } from "./ui";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

export const clerkEnabled =
  authMode === "clerk" && Boolean(publishableKey && publishableKey.startsWith("pk_") && !publishableKey.includes("placeholder"));

const SessionContext = createContext({ enabled: false, isLoaded: true, isSignedIn: false, user: null });

export const useSession = () => useContext(SessionContext);

export const clerkAppearance = (theme) => {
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
      fontSize: "15px",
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

const ClerkBridge = ({ children }) => {
  const { isLoaded, isSignedIn, getToken, signOut } = useAuth();
  const { user } = useUser();

  // Assigned during render (not in an effect) so child effects that fetch on mount already have it.
  setTokenGetter(isSignedIn ? () => getToken() : null);

  const value = {
    enabled: true,
    isLoaded,
    isSignedIn: Boolean(isSignedIn),
    user: user
      ? {
          firstName: user.firstName || "",
          lastName: user.lastName || "",
          email: user.primaryEmailAddress?.emailAddress || "",
          imageUrl: user.imageUrl,
        }
      : null,
    signOut,
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

/** Maps the email + password session onto the same shape the Clerk bridge provides. */
const LocalBridge = ({ children }) => {
  const { status, user, signOut } = useLocalAuth();
  const value = {
    enabled: true,
    isLoaded: status !== "loading",
    isSignedIn: status === "signed-in",
    user: user ? { firstName: user.firstName || "", lastName: user.lastName || "", email: user.email } : null,
    signOut,
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const [theme] = useTheme();

  if (authMode === "local") {
    return (
      <LocalAuthProvider portal="patient">
        <LocalBridge>{children}</LocalBridge>
      </LocalAuthProvider>
    );
  }

  if (!clerkEnabled) {
    return (
      <SessionContext.Provider value={{ enabled: false, isLoaded: true, isSignedIn: false, user: null }}>
        {children}
      </SessionContext.Provider>
    );
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      appearance={clerkAppearance(theme)}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
    >
      <ClerkBridge>{children}</ClerkBridge>
    </ClerkProvider>
  );
};
