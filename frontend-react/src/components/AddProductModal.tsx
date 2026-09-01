import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { createProduct } from '../api/products'

interface Props {
  onClose: () => void
}

export default function AddProductModal({ onClose }: Props) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    url: '',
    name: '',
    current_price: '',
    target_price: '',
  })

  const mutation = useMutation({
    mutationFn: () =>
      createProduct({
        url: form.url,
        name: form.name,
        current_price: parseFloat(form.current_price),
        target_price: form.target_price ? parseFloat(form.target_price) : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success(`Now tracking "${form.name}"`)
      onClose()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white border border-line rounded-2xl p-8 w-full max-w-md shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-ink-faint hover:text-ink transition-colors"
        >
          <X size={18} />
        </button>

        <div className="w-11 h-11 rounded-xl bg-brand-50 flex items-center justify-center mb-4">
          <Plus size={20} strokeWidth={2.5} className="text-brand-600" />
        </div>
        <h2 className="text-xl font-extrabold mb-1 text-ink">Track a new product</h2>
        <p className="text-ink-soft text-sm mb-6">We&apos;ll check the price right away.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: 'Product URL', id: 'url', type: 'url', placeholder: 'https://amazon.com/...', required: true },
            { label: 'Product name', id: 'name', type: 'text', placeholder: 'Sony Headphones', required: true },
            { label: 'Current price', id: 'current_price', type: 'number', placeholder: '249.99', required: true },
            { label: 'Target price (optional)', id: 'target_price', type: 'number', placeholder: '199.99', required: false },
          ].map(({ label, id, type, placeholder, required }) => (
            <div key={id}>
              <label className="block text-sm font-semibold text-ink mb-1.5">{label}</label>
              <input
                type={type}
                placeholder={placeholder}
                required={required}
                step={type === 'number' ? '0.01' : undefined}
                min={type === 'number' ? '0.01' : undefined}
                value={form[id as keyof typeof form]}
                onChange={(e) => setForm((f) => ({ ...f, [id]: e.target.value }))}
                className="w-full bg-cream border border-line rounded-xl px-4 py-3 text-ink placeholder-ink-faint focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all text-sm"
              />
            </div>
          ))}

          {mutation.isError && (
            <p className="text-coral-500 text-sm bg-coral-100 rounded-lg px-4 py-2.5">
              Something went wrong. Please try again.
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-line text-ink-soft hover:bg-cream-dark transition-all text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 py-3 rounded-xl bg-ink text-cream font-semibold transition-colors text-sm hover:bg-brand-600 disabled:opacity-50"
            >
              {mutation.isPending ? 'Adding…' : 'Add product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
