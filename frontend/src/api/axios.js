import axios from "axios";
import { getActiveLang } from "../i18n/activeLang";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Ask the server for the chosen language (modules, stories, quizzes, answers, articles)
  const lang = getActiveLang();
  if (lang && lang !== "en") config.params = { ...(config.params || {}), lang };
  return config;
});

export default api;