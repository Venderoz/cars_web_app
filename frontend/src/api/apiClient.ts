import axios from 'axios';

import {
  useAuthStore,
} from '../store/useAuthStore';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
  // Bez globalnego Content-Type: dla obiektów Axios wyśle JSON,
  // a dla FormData przeglądarka ustawi multipart/form-data z boundary.
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const user =
      useAuthStore.getState().user;

    if (user?.token) {
      config.headers.Authorization =
        `Bearer ${user.token}`;
    }

    console.log(
      `[Axios] ${config.method?.toUpperCase()} ${config.url}`,
    );

    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => {
    console.log(
      `[Axios] ${response.status} ${response.config.url}`,
    );

    return response;
  },
  (error) => {
    // Wygasły lub nieprawidłowy JWT: usuwamy zapisanego
    // użytkownika, a ProtectedRoute przekieruje do /login.
    if (error.response?.status === 401) {
      useAuthStore
        .getState()
        .logout();
    }

    return Promise.reject(error);
  },
);
