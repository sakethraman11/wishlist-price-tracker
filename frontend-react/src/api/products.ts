import client from './client'
import type { Product, PriceHistory, CreateProductPayload, UpdatePricePayload } from '../types'

export const getProducts = async (): Promise<Product[]> => {
  const res = await client.get<Product[]>('/products')
  return res.data
}

export const createProduct = async (data: CreateProductPayload): Promise<Product> => {
  const res = await client.post<Product>('/products', data)
  return res.data
}

export const updatePrice = async (id: number, data: UpdatePricePayload): Promise<Product> => {
  const res = await client.patch<Product>(`/products/${id}/price`, data)
  return res.data
}

export const deleteProduct = async (id: number): Promise<void> => {
  await client.delete(`/products/${id}`)
}

export const getPriceHistory = async (id: number): Promise<PriceHistory[]> => {
  const res = await client.get<PriceHistory[]>(`/products/${id}/price-history`)
  return res.data
}
