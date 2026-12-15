import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1",
});

// Set by the auth provider on every render so requests always carry the current session token.
let tokenGetter = null;
export const setTokenGetter = (fn) => {
  tokenGetter = fn;
};

// Called when the API rejects a token we sent (expired / revoked): the provider signs the user out.
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (fn) => {
  unauthorizedHandler = fn;
};

api.interceptors.request.use(async (config) => {
  if (tokenGetter) {
    // Clerk Core 3: getToken() throws ClerkOfflineError when offline (it used to return null).
    // Send the request without a token; the API answers 401 and the UI shows its normal error.
    let token = null;
    try {
      token = await tokenGetter();
    } catch {
      token = null;
    }
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && tokenGetter && unauthorizedHandler) unauthorizedHandler();
    return Promise.reject(error);
  }
);

export const errorMessage = (error, fallback = "Something went wrong. Please try again.") =>
  error?.response?.data?.message || (error?.code === "ERR_NETWORK" ? "Can't reach the server right now." : fallback);
