import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api'

export const http = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // Single point to normalize HTTP errors from the backend.
    return Promise.reject(error)
  },
)
