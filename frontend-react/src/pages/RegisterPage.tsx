import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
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
    <div className="min-h-[calc(100vh-65px)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-bold text-center mb-2 bg-gradient-to-r from-white to-indigo-300 bg-clip-text text-transparent">
          Join Dealio
        </h1>
        <p className="text-slate-400 text-center text-sm mb-8">Start snagging deals for free</p>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {[
              { label: 'Email', id: 'email', type: 'email', placeholder: 'you@example.com' },
              { label: 'Password', id: 'password', type: 'password', placeholder: '8+ characters' },
              { label: 'Confirm Password', id: 'confirmPassword', type: 'password', placeholder: '••••••••' },
            ].map(({ label, id, type, placeholder }) => (
              <div key={id}>
                <label className="block text-sm font-medium text-slate-400 mb-1.5">{label}</label>
                <input
                  type={type}
                  required
                  minLength={id !== 'email' ? 8 : undefined}
                  placeholder={placeholder}
                  value={form[id as keyof typeof form]}
                  onChange={(e) => setForm((f) => ({ ...f, [id]: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-sm"
                />
              </div>
            ))}

            {(validationError || mutation.isError) && (
              <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
                {validationError || 'Registration failed. Email may already be in use.'}
              </p>
            )}

            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all text-sm disabled:opacity-50 hover:shadow-lg hover:shadow-indigo-500/20"
            >
              {mutation.isPending ? 'Creating account…' : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="text-center text-slate-400 text-sm mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
            Login
          </Link>
        </p>
      </div>
    </div>
  )
}
