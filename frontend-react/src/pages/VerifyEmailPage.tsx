import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { CheckCircle2, Tag, XCircle } from 'lucide-react'
import { verifyEmail } from '../api/auth'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''

  const mutation = useMutation({
    mutationFn: () => verifyEmail(token),
  })

  useEffect(() => {
    if (token) mutation.mutate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  return (
    <div className="min-h-[calc(100vh-73px)] flex flex-col items-center justify-center px-6 text-center">
      {!token ? (
        <>
          <span className="w-14 h-14 rounded-2xl bg-coral-100 flex items-center justify-center text-coral-500 mb-6">
            <XCircle size={26} strokeWidth={2} />
          </span>
          <h1 className="text-xl font-bold text-ink mb-2">Invalid link</h1>
          <p className="text-ink-soft text-sm mb-8 max-w-sm">This verification link is missing a token.</p>
        </>
      ) : mutation.isPending || mutation.isIdle ? (
        <>
          <span className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center text-brand-500 mb-6">
            <Tag size={26} strokeWidth={2} className="animate-pulse" />
          </span>
          <h1 className="text-xl font-bold text-ink mb-2">Verifying your email…</h1>
        </>
      ) : mutation.isSuccess ? (
        <>
          <span className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center text-brand-500 mb-6">
            <CheckCircle2 size={26} strokeWidth={2} />
          </span>
          <h1 className="text-xl font-bold text-ink mb-2">Email verified!</h1>
          <p className="text-ink-soft text-sm mb-8 max-w-sm">Your account is now fully active.</p>
        </>
      ) : (
        <>
          <span className="w-14 h-14 rounded-2xl bg-coral-100 flex items-center justify-center text-coral-500 mb-6">
            <XCircle size={26} strokeWidth={2} />
          </span>
          <h1 className="text-xl font-bold text-ink mb-2">Verification failed</h1>
          <p className="text-ink-soft text-sm mb-8 max-w-sm">
            This link is invalid or has expired.
          </p>
        </>
      )}
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors"
      >
        Go to dashboard
      </Link>
    </div>
  )
}
