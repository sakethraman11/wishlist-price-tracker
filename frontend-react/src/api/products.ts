import client from './client'
import type { Product, ProductWithHistory, CreateProductPayload } from '../types'

export const getProducts = async (): Promise<Product[]> => {
  const res = await client.get<Product[]>('/products')
  return res.data
}

export const getProduct = async (id: number): Promise<ProductWithHistory> => {
  const res = await client.get<ProductWithHistory>(`/products/${id}`)
  return res.data
}

export const createProduct = async (data: CreateProductPayload): Promise<Product> => {
  const res = await client.post<Product>('/products', data)
  return res.data
}

export const deleteProduct = async (id: number): Promise<void> => {
  await client.delete(`/products/${id}`)
}

export const refreshProduct = async (id: number): Promise<void> => {
  await client.post(`/products/${id}/refresh`)
}
