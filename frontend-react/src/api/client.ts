import axios from 'axios'
import { useAuthStore } from '../store/authStore'

// In dev, VITE_API_URL is unset and requests go through the Vite proxy (relative URLs).
// In production, set VITE_API_URL to the deployed API's origin at build time.
export const API_URL = import.meta.env.VITE_API_URL ?? ''

const client = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

client.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let isRefreshing = false
let pendingQueue: Array<(token: string | null) => void> = []

const flushQueue = (token: string | null) => {
  pendingQueue.forEach((cb) => cb(token))
  pendingQueue = []
}

const logout = () => {
  useAuthStore.getState().logout()
  window.location.href = '/login'
}

client.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest = err.config
    const status = err.response?.status

    if (status !== 401 || originalRequest._retry || originalRequest.url === '/auth/refresh') {
      if (status === 401) logout()
      return Promise.reject(err)
    }

    const refreshToken = useAuthStore.getState().refreshToken
    if (!refreshToken) {
      logout()
      return Promise.reject(err)
    }

    originalRequest._retry = true

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push((newToken) => {
          if (!newToken) return reject(err)
          originalRequest.headers.Authorization = `Bearer ${newToken}`
          resolve(client(originalRequest))
        })
      })
    }

    isRefreshing = true
    try {
      const res = await axios.post(`${API_URL}/auth/refresh`, { refresh_token: refreshToken })
      const newAccessToken = res.data.access_token as string
      const newRefreshToken = res.data.refresh_token as string
      useAuthStore.getState().setTokens(newAccessToken, newRefreshToken)
      flushQueue(newAccessToken)
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
      return client(originalRequest)
    } catch (refreshErr) {
      flushQueue(null)
      logout()
      return Promise.reject(refreshErr)
    } finally {
      isRefreshing = false
    }
  }
)

export default client
