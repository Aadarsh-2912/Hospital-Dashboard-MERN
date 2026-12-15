/** "local" (default): email + password against our own API. "clerk": hosted Clerk widgets. */
export const authMode = import.meta.env.VITE_AUTH_MODE === "clerk" ? "clerk" : "local";
export const showDemoLogins = import.meta.env.VITE_DEMO_LOGINS === "true";
