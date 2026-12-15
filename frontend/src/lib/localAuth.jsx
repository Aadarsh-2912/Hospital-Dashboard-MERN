import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, errorMessage, setTokenGetter, setUnauthorizedHandler } from "./api";

/**
 * Email + password session for AUTH_MODE=local.
 * The JWT lives in localStorage (one key per portal) and is attached to every API call.
 * status: "loading" | "signed-out" | "signed-in" | "error"
 */
const LocalAuthContext = createContext(null);
export const useLocalAuth = () => useContext(LocalAuthContext);

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* storage unavailable: session lasts until reload */
  }
};

export const LocalAuthProvider = ({ portal, children }) => {
  const storageKey = `zeecare-${portal}-token`;
  const [token, setToken] = useState(() => read(storageKey));
  const [profile, setProfile] = useState(null); // { user, doctor }
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Assigned during render (not in an effect) so child effects that fetch on mount already have it.
  setTokenGetter(token ? () => token : null);

  const clear = useCallback(() => {
    write(storageKey, null);
    setToken(null);
    setProfile(null);
    setError("");
    setLoading(false);
  }, [storageKey]);

  useEffect(() => {
    setUnauthorizedHandler(clear);
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  // Page reload with a saved token: restore the profile.
  useEffect(() => {
    if (!token || profile) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get("/me")
      .then(({ data }) => !cancelled && setProfile({ user: data.user, doctor: data.doctor }))
      .catch((err) => {
        if (cancelled) return;
        if (err?.response?.status === 401) clear();
        else setError(errorMessage(err));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [token, profile, attempt, clear]);

  const start = useCallback(
    (data) => {
      write(storageKey, data.token);
      setToken(data.token);
      setProfile({ user: data.user, doctor: data.doctor });
      setLoading(false);
      setError("");
      return data.user;
    },
    [storageKey]
  );

  const signIn = useCallback(
    async (email, password) => start((await api.post("/auth/login", { email, password, portal })).data),
    [portal, start]
  );
  const signUp = useCallback(
    async (fields) => start((await api.post("/auth/register", fields)).data),
    [start]
  );
  const refresh = useCallback(async () => {
    const { data } = await api.get("/me");
    setProfile({ user: data.user, doctor: data.doctor });
  }, []);

  const value = useMemo(
    () => ({
      status: loading ? "loading" : error ? "error" : token && profile ? "signed-in" : "signed-out",
      error,
      user: profile?.user ?? null,
      doctor: profile?.doctor ?? null,
      signIn,
      signUp,
      signOut: clear,
      refresh,
      retry: () => setAttempt((n) => n + 1),
    }),
    [loading, error, token, profile, signIn, signUp, clear, refresh]
  );

  return <LocalAuthContext.Provider value={value}>{children}</LocalAuthContext.Provider>;
};
