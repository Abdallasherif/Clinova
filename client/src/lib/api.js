import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "");

const axiosInstance = axios.create({
  baseURL: API_URL ? `${API_URL}/api` : "/api"
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Request failed. Please check the backend connection."
    );
  }
);

export async function apiRequest(path, options = {}) {
  if (!API_URL && !import.meta.env.DEV) {
    throw new Error("VITE_API_URL is not configured for this deployment");
  }

  if (options.method === "POST" && options.body) {
    return axiosInstance.post(path, JSON.parse(options.body));
  }
  if (options.method === "PUT" && options.body) {
    return axiosInstance.put(path, JSON.parse(options.body));
  }
  if (options.method === "DELETE") {
    return axiosInstance.delete(path);
  }
  return axiosInstance.get(path);
}

export function saveSession(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export function getSessionUser() {
  const rawUser = localStorage.getItem("user");
  return rawUser ? JSON.parse(rawUser) : null;
}

export function getSessionRole() {
  return getSessionUser()?.role || null;
}

export function hasSession() {
  return Boolean(localStorage.getItem("token"));
}
