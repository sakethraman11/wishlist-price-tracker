import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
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
      onClose()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[#1e1e3a] border border-white/10 rounded-2xl p-8 w-full max-w-md shadow-2xl">
        <h2 className="text-xl font-bold mb-6 bg-gradient-to-r from-white to-indigo-300 bg-clip-text text-transparent">
          Add Product
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: 'Product URL', id: 'url', type: 'url', placeholder: 'https://amazon.com/...', required: true },
            { label: 'Product Name', id: 'name', type: 'text', placeholder: 'Sony Headphones', required: true },
            { label: 'Current Price', id: 'current_price', type: 'number', placeholder: '249.99', required: true },
            { label: 'Target Price (optional)', id: 'target_price', type: 'number', placeholder: '199.99', required: false },
          ].map(({ label, id, type, placeholder, required }) => (
            <div key={id}>
              <label className="block text-sm font-medium text-slate-400 mb-1.5">{label}</label>
              <input
                type={type}
                placeholder={placeholder}
                required={required}
                step={type === 'number' ? '0.01' : undefined}
                value={form[id as keyof typeof form]}
                onChange={(e) => setForm((f) => ({ ...f, [id]: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-sm"
              />
            </div>
          ))}

          {mutation.isError && (
            <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
              Something went wrong. Please try again.
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-lg border border-white/10 text-slate-400 hover:bg-white/5 transition-all text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all text-sm disabled:opacity-50"
            >
              {mutation.isPending ? 'Adding…' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
