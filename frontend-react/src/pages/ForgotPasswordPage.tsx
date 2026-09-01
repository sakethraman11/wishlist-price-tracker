import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, Mail } from 'lucide-react'
import { requestPasswordReset } from '../api/auth'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')

  const mutation = useMutation({
    mutationFn: () => requestPasswordReset(email),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate()
  }

  return (
    <div className="min-h-[calc(100vh-73px)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <span className="w-12 h-12 rounded-2xl bg-brand-500 flex items-center justify-center text-white">
            <Mail size={20} strokeWidth={2.5} />
          </span>
        </div>
        <h1 className="text-2xl font-extrabold text-center mb-1 text-ink">Forgot password?</h1>
        <p className="text-ink-soft text-center text-sm mb-8">
          Enter your email and we&apos;ll send you a reset link.
        </p>

        {mutation.isSuccess ? (
          <div className="bg-brand-50 border border-brand-100 rounded-xl px-5 py-4 text-center">
            <p className="text-brand-700 text-sm font-medium">
              If that email is registered, a reset link has been sent.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-line rounded-xl px-4 py-3 text-ink placeholder-ink-faint focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all text-sm"
                placeholder="you@example.com"
              />
            </div>

            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors disabled:opacity-50"
            >
              {mutation.isPending ? 'Sending…' : 'Send reset link'}
              {!mutation.isPending && <ArrowRight size={16} />}
            </button>
          </form>
        )}

        <p className="text-center text-ink-soft text-sm mt-6">
          Remembered it?{' '}
          <Link to="/login" className="text-brand-600 font-semibold hover:text-brand-700 transition-colors">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}
