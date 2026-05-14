import axios, { type AxiosError } from "axios";

const backendBase =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/?$/, "") ?? "";

/**
 * Django / external REST API. Tokens are httpOnly on this origin; attach
 * Authorization in a Next.js Route Handler (BFF) when the backend cannot
 * accept cross-site cookies.
 */
export const backendApi = axios.create({
  baseURL: backendBase,
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

/** Same-origin Next.js `app/api/*` routes (AI, auth cookie session, etc.). */
export const nextApi = axios.create({
  baseURL: "",
  timeout: 120_000,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

backendApi.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    if (isBrowser() && err.response?.status === 401) {
      window.location.href = "/login";
    }
    return Promise.reject(err);
  },
);

nextApi.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    if (isBrowser() && err.response?.status === 401) {
      window.location.href = "/login";
    }
    return Promise.reject(err);
  },
);
