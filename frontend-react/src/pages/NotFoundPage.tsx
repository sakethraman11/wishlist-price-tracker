import { Link } from 'react-router-dom'
import { ArrowLeft, Tag } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="min-h-[calc(100vh-73px)] flex flex-col items-center justify-center px-6 text-center">
      <span className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center text-brand-500 mb-6">
        <Tag size={26} strokeWidth={2} />
      </span>
      <p className="text-6xl font-extrabold text-ink mb-3">404</p>
      <h1 className="text-xl font-bold text-ink mb-2">Page not found</h1>
      <p className="text-ink-soft text-sm mb-8 max-w-sm">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors"
      >
        <ArrowLeft size={15} />
        Back home
      </Link>
    </div>
  )
}
