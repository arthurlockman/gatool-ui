// Centralized API base URL — kept in its own module so both the auth
// provider and the HTTP client can import it without creating a cycle.
export const useLocalApiProxy = import.meta.env.VITE_LOCAL_API_PROXY === "true";
export const apiBaseUrl = useLocalApiProxy
  ? "/__gatool_api/v3/"
  : import.meta.env.VITE_API_BASE || "https://api.gatool.org/v3/";
