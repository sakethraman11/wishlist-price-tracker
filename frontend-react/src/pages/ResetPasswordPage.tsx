import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, KeyRound } from 'lucide-react'
import { confirmPasswordReset } from '../api/auth'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const navigate = useNavigate()

  const [form, setForm] = useState({ new_password: '', confirm_password: '' })
  const [validationError, setValidationError] = useState('')

  const mutation = useMutation({
    mutationFn: () => confirmPasswordReset({ token, new_password: form.new_password }),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (form.new_password !== form.confirm_password) {
      setValidationError('Passwords do not match.')
      return
    }
    setValidationError('')
    mutation.mutate()
  }

  if (!token) {
    return (
      <div className="min-h-[calc(100vh-73px)] flex flex-col items-center justify-center px-6 text-center">
        <p className="text-ink font-bold text-lg mb-2">Invalid link</p>
        <p className="text-ink-soft text-sm mb-6">This reset link is missing a token.</p>
        <Link
          to="/forgot-password"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors"
        >
          Request a new link
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh-73px)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <span className="w-12 h-12 rounded-2xl bg-brand-500 flex items-center justify-center text-white">
            <KeyRound size={20} strokeWidth={2.5} />
          </span>
        </div>
        <h1 className="text-2xl font-extrabold text-center mb-1 text-ink">Reset your password</h1>
        <p className="text-ink-soft text-center text-sm mb-8">Choose a new password below.</p>

        {mutation.isSuccess ? (
          <div className="space-y-4">
            <div className="bg-brand-50 border border-brand-100 rounded-xl px-5 py-4 text-center">
              <p className="text-brand-700 text-sm font-medium">Password reset successfully.</p>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors"
            >
              Log in
              <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { label: 'New password', id: 'new_password' },
              { label: 'Confirm new password', id: 'confirm_password' },
            ].map(({ label, id }) => (
              <div key={id}>
                <label className="block text-sm font-semibold text-ink mb-1.5">{label}</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form[id as keyof typeof form]}
                  onChange={(e) => setForm((f) => ({ ...f, [id]: e.target.value }))}
                  className="w-full bg-white border border-line rounded-xl px-4 py-3 text-ink placeholder-ink-faint focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all text-sm"
                  placeholder="8+ characters"
                />
              </div>
            ))}

            {(validationError || mutation.isError) && (
              <p className="text-coral-500 text-sm bg-coral-100 rounded-lg px-4 py-2.5">
                {validationError || 'This reset link is invalid or has expired.'}
              </p>
            )}

            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors disabled:opacity-50"
            >
              {mutation.isPending ? 'Resetting…' : 'Reset password'}
              {!mutation.isPending && <ArrowRight size={16} />}
            </button>
          </form>
        )}

        <p className="text-center text-ink-soft text-sm mt-6">
          <Link to="/login" className="text-brand-600 font-semibold hover:text-brand-700 transition-colors">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  )
}
