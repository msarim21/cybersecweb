import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';

const LOGO = '/cybersecpro_hero.jpeg';

export default function Setup() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    axios.get('/api/setup/status')
      .then(res => {
        if (!res.data.needsSetup) {
          navigate('/login', { replace: true });
        } else {
          setChecking(false);
        }
      })
      .catch(() => {
        toast.error('Could not connect to server');
        setChecking(false);
      });
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error('Passwords do not match');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      await axios.post('/api/setup', {
        username: form.username,
        email: form.email,
        password: form.password,
      });
      setDone(true);
      toast.success('Admin account created successfully!');
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Setup failed');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="spinner-light-dark" />
          <p className="text-sm text-slate-500 font-medium">Checking system...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center relative overflow-hidden px-4 py-10">
      <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-cyan-50 to-transparent pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <img src={LOGO} alt="CYBERSECPRO"
            className="w-14 h-14 rounded-2xl object-cover mx-auto mb-5 ring-1 ring-slate-200 shadow-sm bg-white" />
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight mb-1">
            First-run setup
          </h1>
          <p className="text-sm text-slate-500">
            Create your admin account
          </p>
          <div className="mt-4 text-xs px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 font-medium">
            This page is only available once — no admin exists yet
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/5 p-6 sm:p-8">
          {done ? (
            <div className="text-center py-8">
              <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}
                  strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 text-emerald-600" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L20 6.5" />
                </svg>
              </div>
              <p className="text-emerald-600 font-display font-semibold text-sm">Admin created successfully</p>
              <p className="text-slate-500 text-sm mt-2">Redirecting to login...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {[
                { label: 'Username', key: 'username', type: 'text', placeholder: 'admin_username' },
                { label: 'Email', key: 'email', type: 'email', placeholder: 'admin@yourdomain.com' },
                { label: 'Password', key: 'password', type: 'password', placeholder: '••••••••' },
                { label: 'Confirm password', key: 'confirm', type: 'password', placeholder: '••••••••' },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {label}
                  </label>
                  <input
                    type={type}
                    value={form[key]}
                    onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                    placeholder={placeholder}
                    required
                    className="input-light"
                  />
                </div>
              ))}

              <button
                type="submit"
                disabled={loading}
                className="btn-light-primary w-full py-3.5 font-display text-sm font-semibold disabled:opacity-50"
              >
                {loading ? 'Creating admin...' : 'Create admin account'}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
