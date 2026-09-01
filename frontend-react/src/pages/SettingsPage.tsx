import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AlertTriangle, Check, Lock, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { changePassword, deleteAccount, getMe } from '../api/auth'
import { useAuthStore } from '../store/authStore'

export default function SettingsPage() {
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)

  const { data: user } = useQuery({ queryKey: ['me'], queryFn: getMe })

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [passwordError, setPasswordError] = useState('')

  const passwordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' })
      setPasswordError('')
      toast.success('Password updated')
    },
  })

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError('New passwords do not match.')
      return
    }
    setPasswordError('')
    passwordMutation.mutate({
      current_password: passwordForm.current_password,
      new_password: passwordForm.new_password,
    })
  }

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  const deleteMutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      logout()
      navigate('/')
    },
  })

  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-extrabold text-ink mb-1">Settings</h1>
      <p className="text-ink-soft text-sm mb-10">Manage your account</p>

      {/* Account info */}
      {user && (
        <div className="bg-white border border-line rounded-2xl p-6 mb-6">
          <h2 className="font-bold text-ink mb-4 text-sm">Account</h2>
          <div className="flex items-center justify-between text-sm">
            <span className="text-ink-soft">Email</span>
            <span className="text-ink font-medium">{user.email}</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-3">
            <span className="text-ink-soft">Status</span>
            <span
              className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full text-xs ${
                user.is_verified ? 'text-brand-600 bg-brand-50' : 'text-coral-500 bg-coral-100'
              }`}
            >
              {user.is_verified && <Check size={11} strokeWidth={3} />}
              {user.is_verified ? 'Verified' : 'Not verified'}
            </span>
          </div>
        </div>
      )}

      {/* Change password */}
      <div className="bg-white border border-line rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-2.5 mb-5">
          <span className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center">
            <Lock size={14} className="text-brand-600" />
          </span>
          <h2 className="font-bold text-ink text-sm">Change password</h2>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {[
            { label: 'Current password', id: 'current_password' },
            { label: 'New password', id: 'new_password' },
            { label: 'Confirm new password', id: 'confirm_password' },
          ].map(({ label, id }) => (
            <div key={id}>
              <label className="block text-sm font-semibold text-ink mb-1.5">{label}</label>
              <input
                type="password"
                required
                minLength={id !== 'current_password' ? 8 : undefined}
                value={passwordForm[id as keyof typeof passwordForm]}
                onChange={(e) =>
                  setPasswordForm((f) => ({ ...f, [id]: e.target.value }))
                }
                className="w-full bg-cream border border-line rounded-xl px-4 py-2.5 text-ink focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all text-sm"
              />
            </div>
          ))}

          {(passwordError || passwordMutation.isError) && (
            <p className="text-coral-500 text-sm bg-coral-100 rounded-lg px-4 py-2.5">
              {passwordError || 'Current password is incorrect.'}
            </p>
          )}

          <button
            type="submit"
            disabled={passwordMutation.isPending}
            className="px-5 py-2.5 rounded-xl bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors disabled:opacity-50"
          >
            {passwordMutation.isPending ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </div>

      {/* Danger zone */}
      <div className="bg-white border border-coral-400/30 rounded-2xl p-6">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="w-8 h-8 rounded-lg bg-coral-100 flex items-center justify-center">
            <AlertTriangle size={14} className="text-coral-500" />
          </span>
          <h2 className="font-bold text-ink text-sm">Danger zone</h2>
        </div>
        <p className="text-ink-soft text-sm mb-5">
          Permanently delete your account and everything you're tracking. This can&apos;t be undone.
        </p>

        {!showDeleteConfirm ? (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-coral-400/40 text-coral-500 font-semibold text-sm hover:bg-coral-100 transition-colors"
          >
            <Trash2 size={14} />
            Delete account
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-ink">
              Type <span className="font-bold">DELETE</span> to confirm.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              className="w-full bg-cream border border-line rounded-xl px-4 py-2.5 text-ink focus:outline-none focus:border-coral-400 focus:ring-4 focus:ring-coral-100 transition-all text-sm"
              placeholder="DELETE"
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false)
                  setDeleteConfirmText('')
                }}
                className="px-5 py-2.5 rounded-xl border border-line text-ink-soft font-semibold text-sm hover:bg-cream-dark transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate()}
                disabled={deleteConfirmText !== 'DELETE' || deleteMutation.isPending}
                className="px-5 py-2.5 rounded-xl bg-coral-500 text-white font-semibold text-sm hover:bg-coral-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {deleteMutation.isPending ? 'Deleting…' : 'Permanently delete'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
