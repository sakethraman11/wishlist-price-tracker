import { Link } from 'react-router-dom'

export default function HomePage() {
  return (
    <div className="min-h-[calc(100vh-65px)] flex flex-col">
      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24">
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight mb-6 bg-gradient-to-br from-white via-white to-indigo-300 bg-clip-text text-transparent">
          Never Overpay Again
        </h1>
        <p className="text-slate-400 text-lg max-w-xl mb-10">
          Dealio tracks prices on anything you want to buy and alerts you the moment they drop.
        </p>
        <div className="flex gap-4 flex-wrap justify-center">
          <Link
            to="/register"
            className="px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/30"
          >
            Get Started Free
          </Link>
          <Link
            to="/login"
            className="px-8 py-3.5 rounded-xl border border-white/20 text-slate-300 hover:bg-white/5 font-medium transition-all"
          >
            Login
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto w-full px-6 pb-24 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { icon: '📊', title: 'Track Prices', desc: 'Monitor prices on all your wishlist items automatically every 6 hours.' },
          { icon: '📧', title: 'Get Alerts', desc: 'Receive email notifications the moment a price drops by 5% or hits your target.' },
          { icon: '📈', title: 'View History', desc: 'See price trends over time to know exactly when to buy.' },
        ].map(({ icon, title, desc }) => (
          <div
            key={title}
            className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center hover:bg-white/8 hover:-translate-y-1 transition-all duration-200"
          >
            <div className="text-3xl mb-4">{icon}</div>
            <h3 className="text-indigo-300 font-bold text-lg mb-3">{title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
