import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, ShoppingBag } from 'lucide-react'
import { getProducts } from '../api/products'
import ProductCard from '../components/ProductCard'
import AddProductModal from '../components/AddProductModal'
import { ProductCardSkeleton } from '../components/Skeleton'

export default function DashboardPage() {
  const [showModal, setShowModal] = useState(false)

  const { data: products, isLoading, isError } = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  })

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">My Dealio</h1>
          <p className="text-ink-soft text-sm mt-1">
            {products?.length ?? 0} product{products?.length !== 1 ? 's' : ''} tracked
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors"
        >
          <Plus size={16} strokeWidth={2.5} />
          Add product
        </button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      )}

      {isError && (
        <div className="text-center py-24 text-coral-500">
          Failed to load products. Please refresh.
        </div>
      )}

      {!isLoading && !isError && products?.length === 0 && (
        <div className="text-center py-24 bg-white border border-dashed border-line rounded-2xl">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-brand-50 flex items-center justify-center">
            <ShoppingBag size={22} strokeWidth={2} className="text-brand-500" />
          </div>
          <p className="text-ink font-bold text-lg">Your wishlist is empty</p>
          <p className="text-ink-soft text-sm mt-1.5">Add a product URL to start tracking its price</p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors"
          >
            <Plus size={16} strokeWidth={2.5} />
            Add your first product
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
