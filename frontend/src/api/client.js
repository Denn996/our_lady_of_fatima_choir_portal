import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "/api";

const TOKEN_KEYS = {
  access: "fatima_choir_access",
  refresh: "fatima_choir_refresh",
};

export function getStoredTokens() {
  return {
    access: localStorage.getItem(TOKEN_KEYS.access),
    refresh: localStorage.getItem(TOKEN_KEYS.refresh),
  };
}

export function setStoredTokens({ access, refresh }) {
  if (access) localStorage.setItem(TOKEN_KEYS.access, access);
  if (refresh) localStorage.setItem(TOKEN_KEYS.refresh, refresh);
}

export function clearStoredTokens() {
  localStorage.removeItem(TOKEN_KEYS.access);
  localStorage.removeItem(TOKEN_KEYS.refresh);
}

export const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const { access } = getStoredTokens();
  if (access) {
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

let isRefreshing = false;
let pendingQueue = [];

function processQueue(error, newAccess = null) {
  pendingQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(newAccess);
  });
  pendingQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login/") &&
      !originalRequest.url?.includes("/auth/refresh/")
    ) {
      const { refresh } = getStoredTokens();
      if (!refresh) {
        clearStoredTokens();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(`${API_BASE_URL}/auth/refresh/`, { refresh });
        const newTokens = {
          access: res.data.access,
          refresh: res.data.refresh || refresh,
        };
        setStoredTokens(newTokens);
        processQueue(null, newTokens.access);
        originalRequest.headers.Authorization = `Bearer ${newTokens.access}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearStoredTokens();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Helper to trigger authenticated file downloads with JWT headers and increment backend counters.
 */
export async function downloadProtectedFile(endpointPath, fallbackFilename) {
  const response = await api.get(endpointPath, { responseType: "blob" });
  const disposition = response.headers["content-disposition"] || "";
  let filename = fallbackFilename || "download";
  const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";\n]+)/i);
  if (match && match[1]) {
    filename = decodeURIComponent(match[1].replace(/"/g, "").trim());
  }

  const blobUrl = window.URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

/**
 * Normalizes DRF paginated ({ results: [...] }) or unpaginated ([...]) responses.
 */
export function unwrapResults(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

/**
 * Extracts a human-readable error message from DRF responses.
 */
export function extractErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data;
  if (!data) {
    if (err?.code === "ERR_NETWORK") {
      return "Cannot reach the server. Please check your connection and try again.";
    }
    return err?.message || fallback;
  }
  if (typeof data === "string") {
    if (data.includes("<title>Bad Request (400)") || data.includes("Bad Request")) {
      return `Upload rejected by the server (${err?.response?.status || 400}). Refresh the page, sign in again, and retry.`;
    }
    return data;
  }
  if (data.detail) return data.detail;
  if (data.non_field_errors?.length) return data.non_field_errors[0];
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    const text = Array.isArray(val)
      ? val.map((item) => (typeof item === "string" ? item : JSON.stringify(item))).join(" ")
      : typeof val === "string"
        ? val
        : JSON.stringify(val);
    return `${firstKey.replace(/_/g, " ")}: ${text}`;
  }
  return fallback;
}
