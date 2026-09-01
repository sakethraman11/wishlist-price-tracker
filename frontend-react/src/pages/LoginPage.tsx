import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, Tag } from 'lucide-react'
import { login } from '../api/auth'
import { useAuthStore } from '../store/authStore'

export default function LoginPage() {
  const navigate = useNavigate()
  const setTokens = useAuthStore((s) => s.setTokens)
  const [form, setForm] = useState({ email: '', password: '' })

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      setTokens(data.access_token, data.refresh_token)
      navigate('/dashboard')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate(form)
  }

  return (
    <div className="min-h-[calc(100vh-73px)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <span className="w-12 h-12 rounded-2xl bg-brand-500 flex items-center justify-center text-white">
            <Tag size={22} strokeWidth={2.5} />
          </span>
        </div>
        <h1 className="text-2xl font-extrabold text-center mb-1 text-ink">Welcome back</h1>
        <p className="text-ink-soft text-center text-sm mb-8">Log in to keep tracking your deals</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full bg-white border border-line rounded-xl px-4 py-3 text-ink placeholder-ink-faint focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all text-sm"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-semibold text-ink">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-brand-600 hover:text-brand-700 transition-colors">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              className="w-full bg-white border border-line rounded-xl px-4 py-3 text-ink placeholder-ink-faint focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all text-sm"
              placeholder="••••••••"
            />
          </div>

          {mutation.isError && (
            <p className="text-coral-500 text-sm bg-coral-100 rounded-lg px-4 py-2.5">
              Invalid email or password.
            </p>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors disabled:opacity-50"
          >
            {mutation.isPending ? 'Signing in…' : 'Sign in'}
            {!mutation.isPending && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="text-center text-ink-soft text-sm mt-6">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-brand-600 font-semibold hover:text-brand-700 transition-colors">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  )
}
