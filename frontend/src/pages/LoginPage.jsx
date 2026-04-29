import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Scissors, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/ui/Loading';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter your email and password');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      login(res.data.user, res.data.token);
      showToast(`Welcome back, ${res.data.user.name}!`);
      navigate(res.data.user.role === 'owner' ? '/owner' : '/barber');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail, demoPassword) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gray-900 flex-col justify-between p-12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
            <Scissors className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-bold text-xl">BarberFlow</span>
        </div>
        <div>
          <div className="flex items-center gap-2 mb-6">
            <ShieldCheck className="w-5 h-5 text-primary-400" />
            <span className="text-primary-400 text-sm font-medium uppercase tracking-wider">Server-Enforced RBAC</span>
          </div>
          <h2 className="text-4xl font-bold text-white leading-tight mb-4">
            Role-based access<br />enforced at the API layer
          </h2>
          <p className="text-gray-400 text-lg leading-relaxed">
            Barber tokens are structurally denied client contact fields — not just hidden in the UI.
            Direct API calls with a barber token to <code className="text-primary-400">/api/clients</code> return 403.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-3">
            {[
              { role: 'Owner', desc: 'Full calendar, client profiles, revenue, barber management' },
              { role: 'Barber', desc: 'Today\'s appointments only — first name + service, no contact data' },
              { role: 'Client', desc: 'Public booking page with Stripe deposit flow' },
            ].map(item => (
              <div key={item.role} className="flex items-start gap-3 bg-white/5 rounded-xl p-4">
                <div className="w-2 h-2 rounded-full bg-primary-500 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-white text-sm font-semibold">{item.role}</p>
                  <p className="text-gray-400 text-xs mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-gray-600 text-xs">© 2026 BarberFlow — MVP Demo</p>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <Scissors className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">BarberFlow</span>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900">Staff login</h1>
            <p className="text-gray-500 text-sm mt-1">Sign in to access your portal</p>
          </div>

          {/* Demo credentials */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <p className="text-xs font-semibold text-amber-800 mb-2">Demo credentials</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => fillDemo('owner@barberflow.com', 'owner123')}
                className="text-xs px-3 py-1.5 bg-white border border-amber-200 rounded-lg text-amber-800 hover:bg-amber-50 transition-colors"
              >
                Owner login
              </button>
              <button
                onClick={() => fillDemo('james@barberflow.com', 'barber123')}
                className="text-xs px-3 py-1.5 bg-white border border-amber-200 rounded-lg text-amber-800 hover:bg-amber-50 transition-colors"
              >
                Barber login
              </button>
              <button
                onClick={() => fillDemo('devon@barberflow.com', 'barber123')}
                className="text-xs px-3 py-1.5 bg-white border border-amber-200 rounded-lg text-amber-800 hover:bg-amber-50 transition-colors"
              >
                Barber (Devon)
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="input-field"
                placeholder="you@barberflow.com"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="input-field pr-10"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2"
            >
              {loading ? <><Spinner className="w-4 h-4 mr-2" />Signing in...</> : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Need to book an appointment?{' '}
            <Link to="/book" className="text-primary-600 font-medium hover:text-primary-700">
              Book now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
