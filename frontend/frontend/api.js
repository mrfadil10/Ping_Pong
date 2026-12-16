import axios from "axios";
import { toast } from "react-toastify";
import { markSignedOut } from "./auth";

// The access/refresh tokens travel as httpOnly cookies on same-origin requests.
const api = axios.create({
    baseURL: `https://${window.location.hostname}/api`,
    withCredentials: true,
});

let refreshing = null; // share one refresh between requests that fail at the same time

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config || {};
        const isRefreshCall = String(originalRequest.url || "").includes("/token/refresh");
        if (error.response?.status === 401 && !originalRequest._retry && !isRefreshCall) {
            originalRequest._retry = true;
            try {
                refreshing = refreshing || api.post(`https://${window.location.hostname}/api/token/refresh/`);
                await refreshing;
                return api(originalRequest);
            } catch {
                markSignedOut();
                if (window.location.pathname !== "/") {
                    toast.error("Your session has expired. Please sign in again.");
                    window.location.href = "/";
                }
            } finally {
                refreshing = null;
            }
        }
        return Promise.reject(error);
    }
);

export default api;
