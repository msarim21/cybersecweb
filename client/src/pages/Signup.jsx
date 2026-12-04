import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const LOGO = '/cybersecpro_hero.jpeg';

const BoltIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M13 2L4.5 13.5H11L9.5 22 19 10h-6.5L13 2z" />
  </svg>
);

const RocketIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 15c5.5-2.5 7-8.5 7-12-3.5 0-9.5 1.5-12 7l-2 5 5-2 2 2z" />
    <path d="M9 12l-4 1 3 3" />
    <circle cx="14.5" cy="9.5" r="1.6" />
  </svg>
);

const PasswordStrength = ({ password }) => {
  const getStrength = () => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };
  const strength = getStrength();
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', '#ef4444', '#f59e0b', '#6366f1', '#10b981'];
  if (!password) return null;
  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[1,2,3,4].map(i => (
          <div key={i} className="h-1 flex-1 rounded-full" style={{ background: i <= strength ? colors[strength] : '#e2e8f0', transition: 'all 0.3s' }} />
        ))}
      </div>
      <span className="text-xs mt-1.5 block font-medium" style={{ color: colors[strength] }}>{labels[strength]}</span>
    </div>
  );
};

export default function Signup() {
  const [formData, setFormData] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setFormData(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    if (!formData.username || !formData.email || !formData.password || !formData.confirmPassword) {
      return toast.error('All fields required');
    }
    if (formData.password !== formData.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    if (formData.password.length < 8) {
      return toast.error('Password must be at least 8 characters');
    }
    setLoading(true);
    try {
      const { data } = await axios.post('/api/auth/signup', {
        username: formData.username,
        email: formData.email,
        password: formData.password
      });
      login(data.token, data.user);
      toast.success('SIGNUP SUCCESSFUL');
      navigate('/dashboard');
    } catch (err) {
      if (err.response?.status === 429) {
        const retryAfter = Number(err.response.headers?.['retry-after']);
        const waitMinutes = Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.max(1, Math.ceil(retryAfter / 60))
          : null;
        toast.error(
          err.response?.data?.error
          || `Too many signup attempts. Please try again${waitMinutes ? ` in ${waitMinutes} minutes` : ' later'}.`
        );
      } else {
        toast.error(err.response?.data?.error || 'Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center relative overflow-hidden px-4 py-10">
      <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-cyan-50 to-transparent pointer-events-none" />

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md">

        <div className="text-center mb-8">
          <img src={LOGO} alt="CYBERSECPRO"
            className="w-14 h-14 object-contain rounded-2xl mx-auto mb-5 ring-1 ring-slate-200 shadow-sm bg-white" />
          <h1 className="font-display font-bold text-2xl text-slate-900 tracking-tight">Create your account</h1>
          <p className="text-sm text-slate-500 mt-2">Get started with CYBERSECPRO for free</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/5 p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-cyan-600" />
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">New operator registration</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-2">Username</label>
              <input name="username" type="text" value={formData.username} onChange={handleChange}
                className="input-light" placeholder="operator_name" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-2">Email address</label>
              <input name="email" type="email" value={formData.email} onChange={handleChange}
                className="input-light" placeholder="operator@cybersec.pro" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-2">Password</label>
              <div className="relative">
                <input name="password" type={showPass ? 'text' : 'password'} value={formData.password} onChange={handleChange}
                  className="input-light pr-16" placeholder="••••••••" />
                <button type="button" onClick={() => setShowPass(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-600 transition-colors text-xs font-medium">
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
              <PasswordStrength password={formData.password} />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-2">Confirm password</label>
              <input name="confirmPassword" type="password" value={formData.confirmPassword} onChange={handleChange}
                className="input-light" placeholder="••••••••"
                style={{ borderColor: formData.confirmPassword && formData.password !== formData.confirmPassword ? 'rgba(239,68,68,0.6)' : undefined }} />
              {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                <span className="text-xs text-red-500 mt-1.5 block font-medium">Passwords do not match</span>
              )}
            </div>

            <motion.button type="submit" disabled={loading} whileHover={{ scale: loading ? 1 : 1.01 }} whileTap={{ scale: loading ? 1 : 0.99 }}
              className="btn-light-primary w-full py-3.5 font-display text-sm font-semibold mt-2">
              {loading ? (
                <span className="flex items-center justify-center gap-3">
                  <div className="spinner-light" />
                  Creating account...
                </span>
              ) : 'Create account'}
            </motion.button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="text-cyan-700 hover:text-cyan-800 font-medium transition-colors">Sign in</Link>
            </p>
          </div>
        </div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="mt-5 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">

          <div className="px-6 py-4 border-b border-slate-100">
            <div className="text-xs font-medium text-slate-500 mb-1 uppercase tracking-wide">Want more power?</div>
            <h2 className="font-display font-semibold text-sm text-slate-900">Upgrade to Pro or Enterprise</h2>
          </div>

          <div className="grid grid-cols-2 gap-0">
            <div className="p-4 border-r border-slate-100">
              <BoltIcon className="w-6 h-6 text-cyan-600 mb-2" />
              <div className="font-display text-xs font-bold text-cyan-700 mb-2">PRO</div>
              <ul className="space-y-1.5 mb-3">
                {['5 WhatsApp Numbers', 'All bot features', 'Priority support', 'No trial limit'].map(f => (
                  <li key={f} className="text-[11px] text-slate-600 flex items-center gap-1.5">
                    <span className="text-cyan-600">›</span> {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-4">
              <RocketIcon className="w-6 h-6 text-cyan-600 mb-2" />
              <div className="font-display text-xs font-bold text-cyan-700 mb-2">ENTERPRISE</div>
              <ul className="space-y-1.5 mb-3">
                {['Unlimited Numbers', 'All Pro features', 'Custom config', 'VIP support'].map(f => (
                  <li key={f} className="text-[11px] text-slate-600 flex items-center gap-1.5">
                    <span className="text-cyan-600">›</span> {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="px-4 pb-4">
            <a
              href="https://wa.me/8615507967005?text=I%20want%20to%20buy%20access%20of%20website%20plz%20share%20details"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 w-full py-3.5 rounded-xl font-display text-sm font-semibold text-white transition-all hover:scale-[1.01] active:scale-[0.99]"
              style={{
                background: 'linear-gradient(135deg, #25D366, #128C7E)',
                boxShadow: '0 4px 16px rgba(37,211,102,0.25)'
              }}>
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white flex-shrink-0">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.554 4.122 1.524 5.857L.057 23.882a.5.5 0 0 0 .611.611l6.025-1.467A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.812 9.812 0 0 1-5.003-1.372l-.359-.214-3.717.904.921-3.625-.235-.373A9.818 9.818 0 0 1 2.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z"/>
              </svg>
              Contact admin on WhatsApp
            </a>
            <p className="text-[10px] text-slate-400 text-center mt-2">Message automatically ready: "I want to buy access of website plz share details"</p>
          </div>
        </motion.div>

        <div className="text-center mt-5">
          <Link to="/" className="text-sm text-slate-500 hover:text-cyan-700 transition-colors">← Back to home</Link>
        </div>
      </motion.div>
    </div>
  );
}
