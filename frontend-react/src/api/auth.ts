import client from './client'
import type { TokenPair, LoginCredentials, RegisterCredentials } from '../types'

export const register = async (data: RegisterCredentials): Promise<TokenPair> => {
  const res = await client.post<TokenPair>('/auth/register', data)
  return res.data
}

export const login = async (data: LoginCredentials): Promise<TokenPair> => {
  const form = new URLSearchParams()
  form.append('username', data.email)
  form.append('password', data.password)
  const res = await client.post<TokenPair>('/auth/login', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return res.data
}

export const changePassword = async (data: {
  current_password: string
  new_password: string
}): Promise<void> => {
  await client.post('/auth/password/change', data)
}

export const deleteAccount = async (): Promise<void> => {
  await client.delete('/users/me')
}

export const getMe = async (): Promise<{ id: number; email: string; is_verified: boolean; created_at: string }> => {
  const res = await client.get('/users/me')
  return res.data
}

export const requestPasswordReset = async (email: string): Promise<void> => {
  await client.post('/auth/password/reset-request', { email })
}

export const confirmPasswordReset = async (data: {
  token: string
  new_password: string
}): Promise<void> => {
  await client.post('/auth/password/reset-confirm', data)
}

export const verifyEmail = async (token: string): Promise<void> => {
  await client.post(`/auth/verify-email/${token}`)
}
