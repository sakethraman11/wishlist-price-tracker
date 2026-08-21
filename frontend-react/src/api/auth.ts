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
