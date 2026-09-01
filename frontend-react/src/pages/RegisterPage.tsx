import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, Tag } from 'lucide-react'
import { register } from '../api/auth'
import { useAuthStore } from '../store/authStore'

export default function RegisterPage() {
  const navigate = useNavigate()
  const setTokens = useAuthStore((s) => s.setTokens)
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' })
  const [validationError, setValidationError] = useState('')

  const mutation = useMutation({
    mutationFn: register,
    onSuccess: (data) => {
      setTokens(data.access_token, data.refresh_token)
      navigate('/dashboard')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      setValidationError('Passwords do not match.')
      return
    }
    setValidationError('')
    mutation.mutate({ email: form.email, password: form.password })
  }

  return (
    <div className="min-h-[calc(100vh-73px)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <span className="w-12 h-12 rounded-2xl bg-brand-500 flex items-center justify-center text-white">
            <Tag size={22} strokeWidth={2.5} />
          </span>
        </div>
        <h1 className="text-2xl font-extrabold text-center mb-1 text-ink">Create your account</h1>
        <p className="text-ink-soft text-center text-sm mb-8">Free forever. Start tracking in seconds.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: 'Email', id: 'email', type: 'email', placeholder: 'you@example.com' },
            { label: 'Password', id: 'password', type: 'password', placeholder: '8+ characters' },
            { label: 'Confirm password', id: 'confirmPassword', type: 'password', placeholder: '••••••••' },
          ].map(({ label, id, type, placeholder }) => (
            <div key={id}>
              <label className="block text-sm font-semibold text-ink mb-1.5">{label}</label>
              <input
                type={type}
                required
                minLength={id !== 'email' ? 8 : undefined}
                placeholder={placeholder}
                value={form[id as keyof typeof form]}
                onChange={(e) => setForm((f) => ({ ...f, [id]: e.target.value }))}
                className="w-full bg-white border border-line rounded-xl px-4 py-3 text-ink placeholder-ink-faint focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all text-sm"
              />
            </div>
          ))}

          {(validationError || mutation.isError) && (
            <p className="text-coral-500 text-sm bg-coral-100 rounded-lg px-4 py-2.5">
              {validationError || 'Registration failed. That email may already be in use.'}
            </p>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors disabled:opacity-50"
          >
            {mutation.isPending ? 'Creating account…' : 'Create account'}
            {!mutation.isPending && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="text-center text-ink-soft text-sm mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-600 font-semibold hover:text-brand-700 transition-colors">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}
