import { create } from 'zustand'

interface AuthState {
  token: string | null
  refreshToken: string | null
  setTokens: (accessToken: string, refreshToken: string) => void
  setAccessToken: (accessToken: string) => void
  logout: () => void
  isAuthenticated: () => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('refresh_token'),
  setTokens: (accessToken, refreshToken) => {
    localStorage.setItem('token', accessToken)
    localStorage.setItem('refresh_token', refreshToken)
    set({ token: accessToken, refreshToken })
  },
  setAccessToken: (accessToken) => {
    localStorage.setItem('token', accessToken)
    set({ token: accessToken })
  },
  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('refresh_token')
    set({ token: null, refreshToken: null })
  },
  isAuthenticated: () => !!get().token,
}))
