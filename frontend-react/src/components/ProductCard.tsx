import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteProduct } from '../api/products'
import type { Product } from '../types'

interface Props {
  product: Product
}

export default function ProductCard({ product }: Props) {
  const queryClient = useQueryClient()

  const deleteMutation = useMutation({
    mutationFn: () => deleteProduct(product.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  })

  const priceDrop =
    product.target_price !== null &&
    product.current_price !== null &&
    product.current_price <= product.target_price

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/8 hover:-translate-y-1 transition-all duration-200">
      <div className="flex justify-between items-start gap-3 mb-4">
        <h3 className="font-semibold text-white leading-snug line-clamp-2">{product.name}</h3>
        <a
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-400 hover:text-indigo-300 text-xs shrink-0 mt-0.5 transition-colors"
        >
          ↗ View
        </a>
      </div>

      <div className="mb-4">
        <p className={`text-3xl font-extrabold tracking-tight ${priceDrop ? 'text-emerald-400' : 'text-emerald-400'}`}>
          {product.current_price !== null
            ? `${product.currency} ${product.current_price.toFixed(2)}`
            : '—'}
        </p>
        {product.target_price !== null && (
          <p className="text-slate-400 text-sm mt-1">
            Target: {product.currency} {product.target_price.toFixed(2)}
            {priceDrop && <span className="ml-2 text-emerald-400 font-medium">✓ Hit!</span>}
          </p>
        )}
      </div>

      {product.last_checked && (
        <p className="text-slate-500 text-xs mb-4">
          Checked {new Date(product.last_checked).toLocaleDateString()}
        </p>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => deleteMutation.mutate()}
          disabled={deleteMutation.isPending}
          className="flex-1 py-2 text-sm rounded-lg border border-white/10 text-slate-400 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 transition-all disabled:opacity-50"
        >
          {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  )
}
