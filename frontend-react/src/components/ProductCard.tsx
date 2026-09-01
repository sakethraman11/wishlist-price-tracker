import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, RefreshCw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteProduct, refreshProduct } from '../api/products'
import type { Product } from '../types'

interface Props {
  product: Product
}

export default function ProductCard({ product }: Props) {
  const queryClient = useQueryClient()
  const [justRefreshed, setJustRefreshed] = useState(false)

  const deleteMutation = useMutation({
    mutationFn: () => deleteProduct(product.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success(`Removed "${product.name}"`)
    },
    onError: () => toast.error('Could not delete product. Try again.'),
  })

  const refreshMutation = useMutation({
    mutationFn: () => refreshProduct(product.id),
    onSuccess: () => {
      setJustRefreshed(true)
      toast.success('Checking for a new price…')
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['products'] })
        setJustRefreshed(false)
      }, 6000)
    },
    onError: () => toast.error('Refresh failed. Try again in a moment.'),
  })

  const priceDrop =
    product.target_price !== null &&
    product.current_price !== null &&
    product.current_price <= product.target_price

  return (
    <div className="bg-white border border-line rounded-2xl p-6 hover:shadow-lg hover:shadow-ink/5 hover:-translate-y-0.5 transition-all duration-200">
      <div className="flex justify-between items-start gap-3 mb-4">
        <Link to={`/product/${product.id}`} className="min-w-0">
          <h3 className="font-bold text-ink leading-snug line-clamp-2 text-sm hover:text-brand-600 transition-colors">
            {product.name}
          </h3>
        </Link>
        <a
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-ink-faint hover:text-brand-500 shrink-0 mt-0.5 transition-colors"
        >
          <ExternalLink size={15} />
        </a>
      </div>

      <Link to={`/product/${product.id}`}>
        <div className="mb-4">
          <p className="text-3xl font-extrabold tracking-tight text-ink">
            {product.current_price !== null
              ? `${product.currency} ${product.current_price.toFixed(2)}`
              : '—'}
          </p>
          {product.target_price !== null && (
            <p className="text-ink-faint text-xs mt-1.5 flex items-center gap-1.5">
              Target: {product.currency} {product.target_price.toFixed(2)}
              {priceDrop && (
                <span className="text-brand-600 font-semibold bg-brand-50 px-2 py-0.5 rounded-full">
                  Hit!
                </span>
              )}
            </p>
          )}
        </div>

        {product.last_checked && (
          <p className="text-ink-faint text-xs mb-4">
            Checked {new Date(product.last_checked).toLocaleDateString()}
          </p>
        )}
      </Link>

      <div className="flex gap-2">
        <button
          onClick={() => refreshMutation.mutate()}
          disabled={refreshMutation.isPending || justRefreshed}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg border border-line text-ink-soft hover:bg-brand-50 hover:border-brand-400 hover:text-brand-600 transition-all disabled:opacity-60"
        >
          <RefreshCw size={13} className={refreshMutation.isPending || justRefreshed ? 'animate-spin' : ''} />
          {justRefreshed ? 'Checking…' : 'Refresh'}
        </button>
        <button
          onClick={() => deleteMutation.mutate()}
          disabled={deleteMutation.isPending}
          className="px-3 py-2 rounded-lg border border-line text-ink-faint hover:bg-coral-100 hover:border-coral-400 hover:text-coral-500 transition-all disabled:opacity-50"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  )
}
