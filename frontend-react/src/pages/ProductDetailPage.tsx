import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink, RefreshCw, Trash2 } from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { deleteProduct, getProduct, refreshProduct } from '../api/products'
import { Skeleton } from '../components/Skeleton'

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const productId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [justRefreshed, setJustRefreshed] = useState(false)

  const { data: product, isLoading, isError } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => getProduct(productId),
    enabled: Number.isFinite(productId),
  })

  const refreshMutation = useMutation({
    mutationFn: () => refreshProduct(productId),
    onSuccess: () => {
      setJustRefreshed(true)
      toast.success('Checking for a new price…')
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['product', productId] })
        setJustRefreshed(false)
      }, 6000)
    },
    onError: () => toast.error('Refresh failed. Try again in a moment.'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteProduct(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success('Product removed')
      navigate('/dashboard')
    },
    onError: () => toast.error('Could not delete product. Try again.'),
  })

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Skeleton className="h-4 w-16 mb-6" />
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <Skeleton className="h-7 w-64 mb-2" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-9" />
          </div>
        </div>
        <div className="bg-white border border-line rounded-2xl p-6 mb-6">
          <Skeleton className="h-10 w-40 mb-2" />
          <Skeleton className="h-3 w-32" />
        </div>
        <div className="bg-white border border-line rounded-2xl p-6">
          <Skeleton className="h-4 w-28 mb-5" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  if (isError || !product) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <p className="text-ink font-bold text-lg mb-2">Product not found</p>
        <p className="text-ink-soft text-sm mb-6">
          It may have been deleted, or it doesn&apos;t belong to your account.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors"
        >
          <ArrowLeft size={15} />
          Back to dashboard
        </Link>
      </div>
    )
  }

  const chartData = product.price_history
    .slice()
    .sort((a, b) => new Date(a.scraped_at).getTime() - new Date(b.scraped_at).getTime())
    .map((h) => ({
      date: new Date(h.scraped_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      price: h.price,
    }))

  const priceDrop =
    product.target_price !== null &&
    product.current_price !== null &&
    product.current_price <= product.target_price

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-ink-soft hover:text-ink text-sm font-medium mb-6 transition-colors"
      >
        <ArrowLeft size={15} />
        Back
      </Link>

      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-ink mb-1 leading-snug">{product.name}</h1>
          <a
            href={product.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-ink-faint hover:text-brand-500 text-sm transition-colors"
          >
            View product
            <ExternalLink size={13} />
          </a>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending || justRefreshed}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-line text-ink-soft hover:bg-brand-50 hover:border-brand-400 hover:text-brand-600 transition-all disabled:opacity-60"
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

      {/* Price summary */}
      <div className="bg-white border border-line rounded-2xl p-6 mb-6">
        <div className="flex items-end gap-3 flex-wrap">
          <p className="text-4xl font-extrabold tracking-tight text-ink">
            {product.current_price !== null
              ? `${product.currency} ${product.current_price.toFixed(2)}`
              : '—'}
          </p>
          {product.target_price !== null && (
            <p className="text-ink-faint text-sm mb-1.5 flex items-center gap-1.5">
              Target {product.currency} {product.target_price.toFixed(2)}
              {priceDrop && (
                <span className="text-brand-600 font-semibold bg-brand-50 px-2 py-0.5 rounded-full text-xs">
                  Hit!
                </span>
              )}
            </p>
          )}
        </div>
        {product.last_checked && (
          <p className="text-ink-faint text-xs mt-2">
            Last checked {new Date(product.last_checked).toLocaleString()}
          </p>
        )}
      </div>

      {/* Price history chart */}
      <div className="bg-white border border-line rounded-2xl p-6">
        <h2 className="font-bold text-ink text-sm mb-5">Price history</h2>
        {chartData.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-ink-soft text-sm">
              No price history yet. Check back after the first scrape.
            </p>
          </div>
        ) : chartData.length === 1 ? (
          <div className="py-16 text-center">
            <p className="text-ink-soft text-sm">
              Only one data point so far — the chart will build up as prices are checked.
            </p>
          </div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E8E3D6" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#8A8676', fontSize: 12 }}
                  axisLine={{ stroke: '#E8E3D6' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#8A8676', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={50}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  contentStyle={{
                    background: '#16150F',
                    border: 'none',
                    borderRadius: 12,
                    fontSize: 13,
                  }}
                  labelStyle={{ color: '#FBF9F5' }}
                  itemStyle={{ color: '#4CC94A' }}
                  formatter={(value) => [`${product.currency} ${Number(value).toFixed(2)}`, 'Price']}
                />
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke="#2FAE33"
                  strokeWidth={2.5}
                  dot={{ fill: '#2FAE33', r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
