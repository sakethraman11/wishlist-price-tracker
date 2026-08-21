import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getProducts } from '../api/products'
import ProductCard from '../components/ProductCard'
import AddProductModal from '../components/AddProductModal'

export default function DashboardPage() {
  const [showModal, setShowModal] = useState(false)

  const { data: products, isLoading, isError } = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  })

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-indigo-300 bg-clip-text text-transparent">
            My Dealio
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {products?.length ?? 0} product{products?.length !== 1 ? 's' : ''} tracked
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all hover:shadow-lg hover:shadow-indigo-500/20"
        >
          + Add Product
        </button>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {isError && (
        <div className="text-center py-24 text-red-400">
          Failed to load products. Please refresh.
        </div>
      )}

      {!isLoading && !isError && products?.length === 0 && (
        <div className="text-center py-24">
          <p className="text-4xl mb-4">🛒</p>
          <p className="text-slate-400 text-lg font-medium">Your wishlist is empty</p>
          <p className="text-slate-500 text-sm mt-2">Add a product URL to start tracking prices</p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-6 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all"
          >
            Add Your First Product
          </button>
        </div>
      )}

      {!isLoading && products && products.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {showModal && <AddProductModal onClose={() => setShowModal(false)} />}
    </div>
  )
}
