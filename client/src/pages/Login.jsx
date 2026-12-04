import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const LOGO = '/cybersecpro_hero.jpeg';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setFormData(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    if (!formData.email || !formData.password) return toast.error('All fields required');
    setLoading(true);
    try {
      const { data } = await axios.post('/api/auth/login', formData);
      login(data.token, data.user);
      toast.success('ACCESS GRANTED');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Authentication failed');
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
          <h1 className="font-display font-bold text-2xl text-slate-900 tracking-tight">Welcome back</h1>
          <p className="text-sm text-slate-500 mt-2">Sign in to your CYBERSECPRO account</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/5 p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">Secure sign in</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-2">Email address</label>
              <input name="email" type="email" value={formData.email} onChange={handleChange}
                className="input-light" placeholder="operator@cybersec.pro" autoComplete="email" />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-2">Password</label>
              <div className="relative">
                <input name="password" type={showPass ? 'text' : 'password'} value={formData.password} onChange={handleChange}
                  className="input-light pr-16" placeholder="••••••••" autoComplete="current-password" />
                <button type="button" onClick={() => setShowPass(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-600 transition-colors text-xs font-medium">
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <motion.button type="submit" disabled={loading} whileHover={{ scale: loading ? 1 : 1.01 }} whileTap={{ scale: loading ? 1 : 0.99 }}
              className="btn-light-primary w-full py-3.5 font-display text-sm font-semibold">
              {loading ? (
                <span className="flex items-center justify-center gap-3">
                  <div className="spinner-light" />
                  Signing in...
                </span>
              ) : 'Sign in'}
            </motion.button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-500">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-cyan-700 hover:text-cyan-800 font-medium transition-colors">Create account</Link>
            </p>
          </div>
        </div>

        <div className="text-center mt-6">
          <Link to="/" className="text-sm text-slate-500 hover:text-cyan-700 transition-colors">← Back to home</Link>
        </div>
      </motion.div>
    </div>
  );
}
