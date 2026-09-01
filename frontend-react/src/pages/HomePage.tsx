import { Link } from 'react-router-dom'
import { ArrowRight, Bell, LineChart, Link2, Search, TrendingDown, Zap } from 'lucide-react'

const steps = [
  {
    icon: Link2,
    title: 'Paste a link',
    desc: 'Drop in the URL for anything you want — from any store, any site.',
  },
  {
    icon: Search,
    title: 'We watch it',
    desc: 'Dealio checks the price automatically, around the clock.',
  },
  {
    icon: Bell,
    title: 'You get notified',
    desc: 'The second it drops, we email you. No more checking manually.',
  },
]

const features = [
  {
    icon: TrendingDown,
    title: 'Real-time tracking',
    desc: 'Prices are checked continuously so you never miss a drop, even a small one.',
  },
  {
    icon: LineChart,
    title: 'Price history',
    desc: 'See exactly how a price has moved over time before you decide to buy.',
  },
  {
    icon: Zap,
    title: 'Instant alerts',
    desc: 'Set a target price and get an email the moment it’s hit.',
  },
]

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="max-w-6xl mx-auto w-full px-6 pt-20 pb-24 grid md:grid-cols-2 gap-16 items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 px-3 py-1.5 rounded-full mb-6">
            <Zap size={13} strokeWidth={2.5} />
            Free to use, forever
          </span>
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.05] mb-6 text-ink">
            Buy it when
            <br />
            it&apos;s <span className="text-brand-500">actually</span> cheap.
          </h1>
          <p className="text-ink-soft text-lg leading-relaxed max-w-md mb-9">
            Dealio watches prices on anything you want to buy and tells you the moment they drop. No more refreshing tabs.
          </p>
          <div className="flex items-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-ink text-cream font-semibold text-sm hover:bg-brand-600 transition-colors"
            >
              Start tracking free
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              className="px-6 py-3.5 rounded-full text-ink-soft font-semibold text-sm hover:text-ink transition-colors"
            >
              Log in
            </Link>
          </div>
        </div>

        {/* Product mockup */}
        <div className="relative">
          <div className="absolute -inset-6 bg-brand-100 rounded-[2rem] rotate-2" />
          <div className="relative bg-white border border-line rounded-3xl shadow-xl shadow-ink/5 p-6 -rotate-1">
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm font-semibold text-ink">Sony WH-1000XM5</p>
              <span className="text-[11px] font-semibold text-brand-600 bg-brand-50 px-2 py-1 rounded-full">
                -18% today
              </span>
            </div>
            <div className="flex items-end gap-2 mb-1">
              <span className="text-3xl font-extrabold text-ink">$284.99</span>
              <span className="text-ink-faint line-through text-sm mb-1">$349.99</span>
            </div>
            <p className="text-xs text-ink-faint mb-5">Target price: $290.00 &middot; reached</p>
            <div className="h-20 flex items-end gap-1.5">
              {[62, 58, 65, 55, 70, 50, 48, 40, 35, 30].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 bg-brand-100 rounded-t-md"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-cream-dark/60 border-y border-line py-24">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-extrabold text-ink text-center mb-16">How it works</h2>
          <div className="grid md:grid-cols-3 gap-10">
            {steps.map(({ icon: Icon, title, desc }, i) => (
              <div key={title} className="text-center">
                <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-white border border-line flex items-center justify-center shadow-sm">
                  <Icon size={22} strokeWidth={2} className="text-brand-500" />
                </div>
                <p className="text-xs font-bold text-ink-faint mb-2 tracking-wide">STEP {i + 1}</p>
                <h3 className="font-bold text-lg text-ink mb-2">{title}</h3>
                <p className="text-ink-soft text-sm leading-relaxed max-w-xs mx-auto">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto w-full px-6 py-24">
        <h2 className="text-3xl font-extrabold text-ink text-center mb-4">Built for actually saving money</h2>
        <p className="text-ink-soft text-center max-w-lg mx-auto mb-16">
          Not just another wishlist app. Dealio does the watching so you don&apos;t have to.
        </p>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="bg-white border border-line rounded-2xl p-7 hover:shadow-lg hover:shadow-ink/5 hover:-translate-y-1 transition-all duration-200"
            >
              <div className="w-11 h-11 rounded-xl bg-coral-100 flex items-center justify-center mb-5">
                <Icon size={19} strokeWidth={2} className="text-coral-500" />
              </div>
              <h3 className="font-bold text-ink mb-2">{title}</h3>
              <p className="text-ink-soft text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA banner */}
      <section className="max-w-6xl mx-auto w-full px-6 pb-24">
        <div className="bg-ink rounded-3xl px-6 sm:px-10 py-16 text-center relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-64 h-64 bg-brand-500/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-coral-400/10 rounded-full blur-3xl" />
          <h2 className="relative text-3xl md:text-4xl font-extrabold text-cream mb-4">
            Stop overpaying today
          </h2>
          <p className="relative text-cream/60 mb-8 max-w-md mx-auto">
            It takes 10 seconds to add your first product. We&apos;ll take it from there.
          </p>
          <Link
            to="/register"
            className="relative inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-brand-500 text-white font-semibold text-sm hover:bg-brand-400 transition-colors"
          >
            Create free account
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line py-10">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-sm text-ink-faint">
          <span>&copy; {new Date().getFullYear()} Dealio</span>
          <span>Made for people tired of overpaying.</span>
        </div>
      </footer>
    </div>
  )
}
