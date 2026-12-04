import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const HERO_IMG = '/cybersecpro_hero.jpeg';
const CONTACT = '+8615507967005';
const INSTAGRAM = 'https://www.instagram.com/cyber_sec_pro';

/* ── Inline SVG icons (no emoji) ── */
const ICONS = {
  phone: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  chart: (
    <>
      <path d="M3 3v18h18" />
      <path d="M7 15l4-5 3 3 5-7" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.6 3.9 5.7 3.9 9s-1.4 6.4-3.9 9c-2.5-2.6-3.9-5.7-3.9-9S9.5 5.6 12 3z" />
    </>
  ),
  bolt: (
    <path d="M13 2L4.5 13.5H11L9.5 22 19 10h-6.5L13 2z" />
  ),
  check: (
    <path d="M5 12.5l4.5 4.5L20 6.5" />
  ),
  chat: (
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  ),
  music: (
    <>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2.5" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </>
  ),
  download: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="M7 10l5 5 5-5" />
      <path d="M12 15V3" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </>
  ),
};

const SvgIcon = ({ name, className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    {ICONS[name]}
  </svg>
);

const StarIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2z" />
  </svg>
);

const InstagramIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" stroke="none" />
  </svg>
);

/* Count-up stat card (light) — same count-up behaviour as before */
const CounterCard = ({ value, label, prefix = '', suffix = '' }) => {
  const [count, setCount] = useState(0);
  const [visible, setVisible] = useState(false);
  const cardRef = useRef(null);
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold: 0.3 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    if (!visible) return;
    const end = parseInt(value.replace(/\D/g, ''), 10);
    let start = 0;
    const step = end / 40;
    const t = setInterval(() => {
      start += step;
      if (start >= end) { setCount(end); clearInterval(t); } else setCount(Math.floor(start));
    }, 40);
    return () => clearInterval(t);
  }, [value, visible]);
  return (
    <motion.div ref={cardRef} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} className="card-light text-center px-4 py-5 sm:p-6">
      <div className="font-display text-2xl sm:text-3xl font-bold text-cyan-600 mb-1">
        {prefix}{count.toLocaleString()}{suffix}
      </div>
      <div className="text-[11px] sm:text-xs text-slate-500 uppercase tracking-wide font-medium">{label}</div>
    </motion.div>
  );
};

const FEATURES = [
  { icon: 'phone', title: 'Bot Management', desc: 'Link and control WhatsApp numbers from one dashboard with real-time status updates.' },
  { icon: 'shield', title: 'Secure Pairing', desc: 'Encrypted pairing codes with session protection and JWT authentication.' },
  { icon: 'chart', title: 'Real-time Stats', desc: 'Monitor active numbers, usage graphs, and performance insights live.' },
  { icon: 'sparkles', title: 'AI-Powered Bots', desc: 'Intelligent bot management with automated responses and smart routing.' },
  { icon: 'globe', title: 'Global Network', desc: 'Distributed infrastructure for ultra-low latency worldwide.' },
  { icon: 'bolt', title: 'Lightning Fast', desc: 'Instant number linking and management across your entire network.' },
];

const CAPABILITIES = [
  {
    icon: 'chat', title: 'AI Chat',
    desc: 'Talk directly to GPT & Gemini inside WhatsApp. Get answers, generate content, solve problems — all without leaving the app.',
    tag: 'GPT · Gemini · AI Image',
  },
  {
    icon: 'music', title: 'Media Downloader',
    desc: 'Download MP3 & MP4 from YouTube, TikTok, Spotify and more — instantly, with no third-party apps needed.',
    tag: 'YouTube · TikTok · Spotify',
  },
  {
    icon: 'eye', title: 'Deleted Message Viewer',
    desc: 'Never miss a deleted message again. The bot automatically captures and shows you messages before they disappear.',
    tag: 'Auto capture · Instant notify',
  },
  {
    icon: 'image', title: 'View Once Saver',
    desc: "WhatsApp's one-time view photos and videos are automatically saved — so you never lose them after a single view.",
    tag: 'Photos · Videos · Auto save',
  },
  {
    icon: 'download', title: 'Status Downloader',
    desc: "Reply to anyone's WhatsApp status and the bot instantly downloads the photo or video for you — no extra steps.",
    tag: 'Photo · Video · One tap',
  },
  {
    icon: 'grid', title: '700+ Features', highlight: true,
    desc: 'Group management, sticker maker, bug tools, utility commands, auto-replies, anti-spam and hundreds more built-in tools.',
    tag: 'Group · Tools · Stickers · More',
  },
];

const STEPS = [
  {
    n: '1', title: 'Create your account',
    desc: 'Sign up in under a minute and start with a free 24-hour trial. No credit card needed.',
  },
  {
    n: '2', title: 'Link your number',
    desc: 'Pair your WhatsApp number with a secure code and your bot session is ready in seconds.',
  },
  {
    n: '3', title: 'Manage everything',
    desc: 'Control all your numbers, bots and settings from one clean dashboard — from any device.',
  },
];

const PRICING = [
  {
    plan: 'FREE',
    price: 'FREE',
    period: '24 hours',
    users: '1 User',
    features: ['1 User Account', 'Basic Dashboard', 'Standard Security', 'Community Support', 'Basic Analytics'],
    cta: 'Start Free', ctaLink: '/signup', isFree: true,
  },
  {
    plan: 'PRO', popular: true,
    price: 'Contact',
    period: 'for pricing',
    users: '5 Users',
    features: ['5 User Accounts', 'Advanced Dashboard', 'Enhanced Security', 'Priority Support', 'Full Analytics', 'API Access', 'Custom Bot Names'],
    cta: 'Contact for PRO', isFree: false,
  },
  {
    plan: 'ENTERPRISE',
    price: 'Contact',
    period: 'for pricing',
    users: 'Unlimited',
    features: ['Unlimited Users', 'Control Center', 'Military Security', 'Dedicated Support', 'AI Analytics', 'Full API Access', 'White Label', 'SLA Guarantee'],
    cta: 'Contact for Enterprise', isFree: false,
  },
];

const TESTIMONIALS = [
  { name: 'Alex_X', initials: 'AX', role: 'Bot Developer', text: 'CYBERSECPRO transformed how I manage my bot infrastructure. Clean and easy to use.', rating: 5 },
  { name: 'CyberNinja', initials: 'CN', role: 'Tech Lead', text: 'Best SaaS platform I\'ve ever used. The security features are unmatched in every way.', rating: 5 },
  { name: 'NexusOp', initials: 'NO', role: 'System Admin', text: 'Migrated 50+ numbers seamlessly. The admin panel is a complete game changer for teams.', rating: 5 },
];

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Testimonials', href: '#testimonials' },
];

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.5, ease: 'easeOut' },
};

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const scrollThrottled = useRef(false);

  useEffect(() => {
    const handleScroll = () => {
      if (scrollThrottled.current) return;
      scrollThrottled.current = true;
      requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setScrollProgress(max > 0 ? Math.min(window.scrollY / max, 1) : 0);
        scrollThrottled.current = false;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* Scroll progress */}
      <div className="fixed top-0 left-0 h-[3px] z-50 bg-cyan-600"
        style={{ width: `${scrollProgress * 100}%`, transition: 'width 0.05s linear' }} />

      {/* ── Navbar ── */}
      <header
        className="fixed top-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200"
        style={{ paddingTop: 'max(0px, env(safe-area-inset-top))' }}>
        <nav className="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6 h-16">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={HERO_IMG} alt="CYBERSECPRO" className="w-9 h-9 object-cover rounded-lg ring-1 ring-slate-200" />
            <span className="font-display font-bold text-[15px] sm:text-base text-slate-900 tracking-tight">CYBERSECPRO</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Online
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(item => (
              <a key={item.href} href={item.href}
                className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
                {item.label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login" className="btn-light-ghost hidden sm:inline-block text-sm py-2 px-4">Sign in</Link>
            <Link to="/signup" className="btn-light-primary hidden sm:inline-block text-sm py-2 px-4">Get started</Link>
            <Link to="/login" className="sm:hidden text-sm font-semibold text-cyan-700">Sign in</Link>
            <button
              onClick={() => setMenuOpen(p => !p)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="md:hidden ml-1 w-10 h-10 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 transition-colors">
              {menuOpen ? (
                <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
              )}
            </button>
          </div>
        </nav>
        <AnimatePresence>
          {menuOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden overflow-hidden bg-white border-b border-slate-200">
              <div className="px-4 py-3 flex flex-col">
                {NAV_LINKS.map(item => (
                  <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}
                    className="text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors py-3 border-b border-slate-100">
                    {item.label}
                  </a>
                ))}
                <Link to="/signup" onClick={() => setMenuOpen(false)} className="btn-light-primary text-sm text-center mt-3 py-3">
                  Get started
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Hero ── */}
      <section className="relative bg-slate-50 pt-28 sm:pt-36 pb-14 sm:pb-20 px-4 overflow-hidden">
        <div className="absolute inset-0 light-grid opacity-60 pointer-events-none"
          style={{ maskImage: 'linear-gradient(to bottom, black 0%, transparent 85%)', WebkitMaskImage: 'linear-gradient(to bottom, black 0%, transparent 85%)' }} />
        <div className="relative max-w-4xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-full px-3.5 py-1.5 shadow-sm mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold text-slate-700">System Online · v4.0</span>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
            className="font-display font-extrabold tracking-tight text-slate-900 leading-[1.08] mb-5"
            style={{ fontSize: 'clamp(2.1rem, 8vw, 3.75rem)' }}>
            WhatsApp bot management,
            <span className="block text-cyan-600">made simple.</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.15 }}
            className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto mb-8">
            The ultimate control center for WhatsApp bot number management. Secure, scalable, and built for operators.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-4">
            <Link to="/signup" className="btn-light-primary w-full sm:w-auto px-8 py-3.5 text-sm inline-flex items-center justify-center gap-2">
              Get started free
              <SvgIcon name="arrowRight" className="w-4 h-4" />
            </Link>
            <Link to="/login" className="btn-light-outline w-full sm:w-auto px-8 py-3.5 text-sm">
              Sign in
            </Link>
          </motion.div>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
            className="text-xs text-slate-500 mb-10">
            Free 24-hour trial · No credit card required
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
            className="max-w-3xl mx-auto">
            <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-xl shadow-slate-900/10 bg-white">
              <img src={HERO_IMG} alt="CYBERSECPRO — WhatsApp bot management platform" className="w-full h-auto object-cover" />
            </div>
          </motion.div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4 max-w-2xl mx-auto mt-8">
            <CounterCard value="1000+" label="Active Users" suffix="+" />
            <CounterCard value="50000+" label="Bot Sessions" suffix="+" />
            <CounterCard value="99%" label="Uptime" suffix="%" />
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-16 sm:py-24 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold text-cyan-700 uppercase tracking-widest mb-3">Features</p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 mb-4">
              Everything you need to run your bots
            </h2>
            <p className="text-slate-600 leading-relaxed">
              One clean dashboard for linking numbers, managing sessions and keeping your bots online.
            </p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {FEATURES.map((f, i) => (
              <motion.div key={f.title} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.06 }}
                className="card-light p-6 hover:shadow-lg hover:border-cyan-200 transition-all">
                <div className="w-11 h-11 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center mb-4">
                  <SvgIcon name={f.icon} className="w-5 h-5 text-cyan-600" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">{f.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="py-16 sm:py-24 px-4 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold text-cyan-700 uppercase tracking-widest mb-3">How it works</p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 mb-4">
              Up and running in three steps
            </h2>
            <p className="text-slate-600 leading-relaxed">
              No technical setup. From sign-up to your first connected bot in minutes.
            </p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {STEPS.map((s, i) => (
              <motion.div key={s.n} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.1 }}
                className="card-light p-6 sm:p-7 relative">
                <div className="w-10 h-10 rounded-full bg-cyan-600 text-white font-display font-bold text-sm flex items-center justify-center mb-4">
                  {s.n}
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bot capabilities ── */}
      <section id="capabilities" className="py-16 sm:py-24 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold text-cyan-700 uppercase tracking-widest mb-3">Bot capabilities</p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 mb-4">
              What CYBERSECPRO can do
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Your connected numbers come with a full toolbox built in.
            </p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {CAPABILITIES.map((f, i) => (
              <motion.div key={f.title} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.06 }}
                className="card-light p-6 hover:shadow-lg hover:border-cyan-200 transition-all">
                <div className="w-11 h-11 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center mb-4">
                  <SvgIcon name={f.icon} className="w-5 h-5 text-cyan-600" />
                </div>
                {f.highlight && (
                  <div className="font-display font-extrabold text-4xl text-cyan-600 mb-1">700+</div>
                )}
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">{f.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">{f.desc}</p>
                <span className="inline-block text-[11px] font-semibold tracking-wide uppercase bg-slate-100 text-slate-600 rounded-full px-2.5 py-1">
                  {f.tag}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="py-16 sm:py-24 px-4 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold text-cyan-700 uppercase tracking-widest mb-3">Pricing</p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 mb-4">
              Simple plans that grow with you
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Start free for 24 hours. Upgrade when you need more numbers and features.
            </p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {PRICING.map((tier, i) => (
              <motion.div key={tier.plan} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.1 }}
                className={`relative rounded-2xl p-7 flex flex-col bg-white ${
                  tier.popular
                    ? 'border-2 border-cyan-600 shadow-xl shadow-cyan-600/10'
                    : 'border border-slate-200 shadow-sm'
                }`}>
                {tier.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-cyan-600 text-white text-[11px] font-semibold tracking-wide uppercase rounded-full px-3.5 py-1 shadow-md whitespace-nowrap">
                    Most popular
                  </div>
                )}
                <h3 className="font-display text-sm font-bold tracking-widest text-slate-900 mb-1">{tier.plan}</h3>
                <p className="text-xs text-slate-500 mb-5">{tier.users}</p>
                {tier.isFree ? (
                  <div className="mb-6">
                    <span className="font-display font-extrabold text-4xl text-slate-900">FREE</span>
                    <span className="text-sm text-slate-500 ml-2">/ {tier.period}</span>
                  </div>
                ) : (
                  <div className="mb-6">
                    <div className="font-display font-extrabold text-2xl text-slate-900 mb-1">Contact for pricing</div>
                    <a href={`https://wa.me/${CONTACT.replace(/\+/g, '')}`} target="_blank" rel="noreferrer"
                      className="text-sm font-medium text-cyan-700 hover:text-cyan-800 transition-colors">
                      {CONTACT}
                    </a>
                  </div>
                )}
                <ul className="space-y-3 mb-8 flex-1">
                  {tier.features.map(f => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-slate-600">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-cyan-50 flex items-center justify-center shrink-0">
                        <SvgIcon name="check" className="w-3 h-3 text-cyan-600" />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                {tier.isFree ? (
                  <Link to={tier.ctaLink} className="btn-light-primary w-full text-sm text-center py-3">
                    {tier.cta}
                  </Link>
                ) : (
                  <a href={`https://wa.me/${CONTACT.replace(/\+/g, '')}`} target="_blank" rel="noreferrer"
                    className="btn-light-outline w-full text-sm text-center py-3">
                    {tier.cta}
                  </a>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section id="testimonials" className="py-16 sm:py-24 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold text-cyan-700 uppercase tracking-widest mb-3">Testimonials</p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 mb-4">
              Loved by bot operators
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Real feedback from people running their bots on CYBERSECPRO.
            </p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t, i) => (
              <motion.div key={t.name} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.1 }}
                className="card-light p-6 sm:p-7 flex flex-col">
                <div className="flex gap-0.5 mb-4 text-amber-400">
                  {Array(t.rating).fill(null).map((_, s) => (
                    <StarIcon key={s} className="w-4 h-4" />
                  ))}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed mb-6 flex-1">“{t.text}”</p>
                <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                  <div className="w-10 h-10 rounded-full bg-cyan-600 text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {t.initials}
                  </div>
                  <div>
                    <div className="font-display text-sm font-semibold text-slate-900">{t.name}</div>
                    <div className="text-xs text-slate-500">{t.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="py-16 sm:py-20 px-4 bg-white">
        <motion.div {...fadeUp}
          className="max-w-4xl mx-auto text-center rounded-3xl px-6 py-12 sm:p-14 bg-gradient-to-br from-cyan-700 via-cyan-600 to-cyan-500 shadow-xl shadow-cyan-600/20">
          <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-white mb-4">
            Ready to get started?
          </h2>
          <p className="text-cyan-50 text-base mb-8 max-w-lg mx-auto leading-relaxed">
            Join thousands of operators using CYBERSECPRO to manage their bot infrastructure.
          </p>
          <Link to="/signup"
            className="inline-flex items-center justify-center gap-2 bg-white text-cyan-700 font-display text-sm font-semibold rounded-xl px-8 py-3.5 shadow-md hover:bg-cyan-50 transition-colors">
            Get started free
            <SvgIcon name="arrowRight" className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-slate-50 border-t border-slate-200 py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 mb-10">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <img src={HERO_IMG} alt="CYBERSECPRO" className="w-9 h-9 object-cover rounded-lg ring-1 ring-slate-200" />
                <span className="font-display text-base font-bold text-slate-900 tracking-tight">CYBERSECPRO</span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Professional WhatsApp bot management — link numbers, control bots and stay online.
              </p>
              <p className="text-sm text-slate-500 mt-3">
                Created by <span className="font-semibold text-slate-900">CYBERSECPRO</span>
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-widest mb-4">Product</h4>
              <ul className="space-y-2.5">
                <li><a href="#features" className="text-sm text-slate-600 hover:text-cyan-700 transition-colors">Features</a></li>
                <li><a href="#pricing" className="text-sm text-slate-600 hover:text-cyan-700 transition-colors">Pricing</a></li>
                <li><a href="#testimonials" className="text-sm text-slate-600 hover:text-cyan-700 transition-colors">Testimonials</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-widest mb-4">Contact</h4>
              <ul className="space-y-2.5">
                <li>
                  <a href={`https://wa.me/${CONTACT.replace(/\+/g, '')}`} target="_blank" rel="noreferrer"
                    className="text-sm text-slate-600 hover:text-cyan-700 transition-colors">
                    WhatsApp: {CONTACT}
                  </a>
                </li>
                <li>
                  <a href={INSTAGRAM} target="_blank" rel="noreferrer"
                    className="text-sm text-slate-600 hover:text-cyan-700 transition-colors inline-flex items-center gap-1.5">
                    <InstagramIcon className="w-4 h-4" />
                    @cyber_sec_pro
                  </a>
                </li>
                <li><Link to="/login" className="text-sm text-slate-600 hover:text-cyan-700 transition-colors">Login</Link></li>
                <li><Link to="/signup" className="text-sm text-slate-600 hover:text-cyan-700 transition-colors">Sign up</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-slate-500 text-center sm:text-left">
              © 2026 CYBERSECPRO — Professional Bot Management Platform
            </p>
            <p className="text-xs text-slate-500">
              Web by{' '}
              <a href={INSTAGRAM} target="_blank" rel="noreferrer" className="text-cyan-700 hover:text-cyan-800 font-medium transition-colors">
                cyber_sec_pro
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
