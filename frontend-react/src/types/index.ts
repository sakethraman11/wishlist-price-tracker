export interface User {
  id: number
  email: string
}

export interface Product {
  id: number
  user_id: number
  url: string
  name: string
  current_price: number | null
  target_price: number | null
  currency: string
  last_checked: string | null
  created_at: string
}

export interface PriceHistory {
  id: number
  product_id: number
  price: number
  scraped_at: string
}

export interface Token {
  access_token: string
  token_type: string
}

export interface TokenPair {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterCredentials {
  email: string
  password: string
}

export interface CreateProductPayload {
  url: string
  name: string
  target_price?: number
  current_price: number
}

export interface UpdatePricePayload {
  price: number
}
