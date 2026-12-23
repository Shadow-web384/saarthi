'use client';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import PageTransition from '@/frontend/components/PageTransition';
import GoogleLoginButton from './components/GoogleLoginButton';
import LinkedInLoginButton from './components/LinkedInLoginButton';
import PhoneLoginButton from './components/PhoneLoginButton';
import LoadingHazy from './components/LoadingHazy';
import AdminVerification from './components/AdminVerification';
import PricingAfterLogin from './components/PricingAfterLogin';
import WorkspaceHome from './components/WorkspaceHome';
import { ROLE_GROUPS, findRole } from '@/shared/roles';
import { buildUser, saveUser, type AuthProvider, type FreightUser } from './lib/session';

type Stage = 'form' | 'loading' | 'verify' | 'pricing' | 'workspace';

const LOADING_COPY: Record<AuthProvider, { title: string; detail: string }> = {
  email: { title: 'Signing you in', detail: 'Checking the account and opening your desk.' },
  google: { title: 'Signing you in with Google', detail: 'Confirming the Google account and opening your desk.' },
  linkedin: { title: 'Signing you in with LinkedIn', detail: 'Confirming the LinkedIn account and opening your desk.' },
  phone: { title: 'Verifying your phone', detail: 'The code checked out. Opening your desk.' },
};

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'Bulk Cargo Buyer', remember: false });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [roleMenuStyle, setRoleMenuStyle] = useState<CSSProperties | null>(null);
  const roleButtonRef = useRef<HTMLButtonElement>(null);
  const [stage, setStage] = useState<Stage>('form');
  const [submitting, setSubmitting] = useState(false);
  const [pendingUser, setPendingUser] = useState<FreightUser | null>(null);
  const [provider, setProvider] = useState<AuthProvider>('email');
  const [activePlan, setActivePlan] = useState('PROFESSIONAL');
  // Pending-plan hand-off from the Home part's Prices page (INTERACTION.md §3):
  // Home writes freightiq_pending_plan, sends the visitor to /login, and the
  // chosen plan is resumed here by pre-selecting it on the checkout page.
  const [pendingPlan, setPendingPlan] = useState<string | null>(null);

  const selected = findRole(form.role);
  const busy = submitting || stage !== 'form';

  const startSession = (nextProvider: AuthProvider, extra?: { email?: string; name?: string; phone?: string; remember?: boolean }) => {
    const user = buildUser({
      provider: nextProvider,
      role: form.role,
      email: extra?.email ?? (form.email || undefined),
      name: extra?.name ?? (form.name || undefined),
      phone: extra?.phone,
      remember: extra?.remember ?? form.remember,
    });
    saveUser(user);
    setPendingUser(user);
    setProvider(nextProvider);
    setError('');
    setNotice('');
    setShowRoleDropdown(false);
    setStage('loading');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    const email = form.email.trim();
    const password = form.password;
    if (!email || !password) {
      setError('Please enter email and password');
      return;
    }
    if (!isLogin && !form.name.trim()) {
      setError('Please enter your full name');
      return;
    }
    if (isLogin) {
      setSubmitting(true);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            password,
            role: form.role,
            remember: form.remember,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data?.error?.message || 'Incorrect email or password.');
          return;
        }
        startSession('email', {
          email: data?.user?.email ?? email,
          name: data?.user?.name ?? (form.name.trim() || email.split('@')[0]),
          remember: form.remember,
        });
      } catch {
        setError('Unable to reach the authentication server.');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    startSession('email', {
      email,
      name: form.name.trim() || email.split('@')[0],
      remember: form.remember,
    });
  };

  const sendReset = () => {
    setError('');
    if (!form.email.trim()) {
      setNotice('Enter the email on the account and we will send a reset link.');
      return;
    }
    setNotice('If an account exists for that email, a reset link is on its way.');
  };

  const finishLoading = useCallback(() => setStage('verify'), []);
  const finishVerification = useCallback(() => setStage('pricing'), []);

  const signOut = () => {
    localStorage.removeItem('freightiq_user');
    localStorage.removeItem('freightiq_token');
    localStorage.removeItem('freightiq_remember');
    localStorage.removeItem('freightiq_plan');
    setPendingUser(null);
    setStage('form');
    setError('');
    setNotice('');
  };

  useEffect(() => {
    try {
      const plan = localStorage.getItem('freightiq_pending_plan');
      if (plan) setPendingPlan(plan);
    } catch {
      // storage unavailable — fall through to the default plan
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousHtml = html.style.overflow;
    const previousBody = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = previousHtml;
      body.style.overflow = previousBody;
    };
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem('freightiq_remember') !== 'true') return;
      const raw = localStorage.getItem('freightiq_user');
      if (!raw) return;
      const saved = JSON.parse(raw) as { email?: string; name?: string; role?: string };
      if (saved.email?.toLowerCase() === 'demo@saarthi.com') return;
      if (typeof saved.name === 'string' && /demo/i.test(saved.name)) return;
      setForm((current) => ({
        ...current,
        email: typeof saved.email === 'string' ? saved.email : current.email,
        name: typeof saved.name === 'string' ? saved.name : current.name,
        role: typeof saved.role === 'string' ? saved.role : current.role,
        remember: true,
      }));
    } catch {
      // A damaged saved session should not block the login form.
    }
  }, []);

  useEffect(() => {
    if (!showRoleDropdown) return;
    const close = () => setShowRoleDropdown(false);
    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (roleButtonRef.current?.contains(target)) return;
      if (document.getElementById('auth-role-menu')?.contains(target)) return;
      close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
    };
  }, [showRoleDropdown]);

  const toggleRoleMenu = () => {
    if (showRoleDropdown) {
      setShowRoleDropdown(false);
      return;
    }
    const rect = roleButtonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(160, Math.min(340, openUp ? spaceAbove : spaceBelow));
    setRoleMenuStyle({
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      maxHeight,
      overflowY: 'auto',
      zIndex: 140,
      ...(openUp ? { bottom: window.innerHeight - rect.top + 8 } : { top: rect.bottom + 8 }),
    });
    setShowRoleDropdown(true);
  };

  const continueToWorkspace = (planName: string) => {
    setActivePlan(planName);
    if (pendingUser) {
      localStorage.setItem('freightiq_user', JSON.stringify({ ...pendingUser, plan: planName }));
    }
    // the pending-plan detour is done once the plan is picked — consume it
    try { localStorage.removeItem('freightiq_pending_plan'); } catch { /* ignore */ }
    setPendingPlan(null);
    setStage('workspace');
  };

  if (stage === 'pricing' && pendingUser) {
    return <PricingAfterLogin user={pendingUser} initialPlan={pendingPlan} onContinue={continueToWorkspace} />;
  }

  if (stage === 'workspace' && pendingUser) {
    return <WorkspaceHome user={pendingUser} plan={activePlan} onSignOut={signOut} onOpenWorkspace={() => router.push('/dashboard')} />;
  }

  return (
    <>
      <PageTransition>
        <div style={{ height: '100dvh', maxHeight: '100dvh', overflow: 'hidden', background: 'linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 50%, #ffffff 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, boxSizing: 'border-box', position: 'relative' }}>
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
            <div style={{ position: 'absolute', top: -100, right: -100, width: 600, height: 600, background: 'radial-gradient(circle, rgba(6,182,214,0.08) 0%, transparent 70%)', borderRadius: '50%' }} />
            <div style={{ position: 'absolute', bottom: -150, left: -100, width: 800, height: 800, background: 'radial-gradient(circle, rgba(14,116,144,0.06) 0%, transparent 70%)', borderRadius: '50%' }} />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            style={{ width: '100%', maxWidth: 440, maxHeight: 'calc(100dvh - 40px)', overflowY: 'auto', overscrollBehavior: 'contain', background: 'white', border: '1px solid #e2e8f0', borderRadius: 24, padding: '28px 28px 24px', boxShadow: '0 20px 60px rgba(0,0,0,0.08)', position: 'relative', zIndex: 1, minHeight: 0 }}
            onScroll={() => setShowRoleDropdown(false)}
          >
              <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22, textDecoration: 'none', cursor: 'pointer' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #0e7490, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'white', fontSize: 18 }}>S</div>
              <div>
                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 18 }}>Saarthi</div>
                <div style={{ fontSize: 12, color: '#0e7490', fontWeight: 800, letterSpacing: '0.15em' }}>MARITIME INTELLIGENCE</div>
              </div>
            </Link>

            <div style={{ marginBottom: 20 }}>
              <h1 style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                {isLogin ? 'Welcome back' : 'Create account'}
              </h1>
              <p style={{ color: '#64748b', fontSize: 13, marginTop: 8, marginBottom: 0 }}>
                {isLogin ? 'Sign in to your freight intelligence workspace.' : 'Start optimizing your maritime operations today.'}
              </p>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: '#334155', fontWeight: 700, letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span>SELECT ROLE</span>
                <span style={{ fontSize: 10, background: '#0e7490', color: 'white', padding: '2px 6px', borderRadius: 10 }}>10 roles</span>
                <span style={{ fontSize: 10, color: '#64748b', fontWeight: 400 }}>Shipper or Ship Owner</span>
              </label>
              <div style={{ position: 'relative', marginTop: 8 }}>
                <button ref={roleButtonRef} type="button" onClick={toggleRoleMenu} style={{ width: '100%', background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textAlign: 'left' }}>
                  <span style={{ fontSize: 18 }}>{selected.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{selected.label}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{selected.side === 'owner' ? 'Ship Owner' : 'Shipper'} · {selected.desc}</div>
                  </div>
                  <span style={{ fontSize: 12, color: '#94a3b8', transform: showRoleDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>▼</span>
                </button>

                {showRoleDropdown && roleMenuStyle && createPortal(
                  <motion.div id="auth-role-menu" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ ...roleMenuStyle, background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, boxShadow: '0 12px 40px rgba(0,0,0,0.12)', padding: 8 }}>
                    {ROLE_GROUPS.map((group) => (
                      <div key={group.id} style={{ marginBottom: 6 }}>
                        <div style={{ padding: '8px 12px 4px', fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', color: '#0e7490' }}>{group.label.toUpperCase()}</div>
                        <div style={{ padding: '0 12px 8px', fontSize: 11, color: '#64748b' }}>{group.hint}</div>
                        {group.roles.map((role) => (
                          <button
                            key={role.id}
                            type="button"
                            onClick={() => { setForm({ ...form, role: role.label }); setShowRoleDropdown(false); }}
                            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 12px', borderRadius: 10, border: 'none', background: form.role === role.label ? '#f0f9ff' : 'white', cursor: 'pointer', textAlign: 'left' }}
                          >
                            <span style={{ fontSize: 18, width: 28, textAlign: 'center' }}>{role.icon}</span>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 13, fontWeight: form.role === role.label ? 700 : 500, color: form.role === role.label ? '#0e7490' : '#0f172a' }}>{role.label}</div>
                              <div style={{ fontSize: 11, color: '#64748b' }}>{role.desc}</div>
                            </div>
                            {form.role === role.label && <span style={{ color: '#0e7490', fontSize: 12 }}>✓</span>}
                          </button>
                        ))}
                      </div>
                    ))}
                  </motion.div>,
                  document.body,
                )}
              </div>
              <div style={{ fontSize: 10, color: '#64748b', marginTop: 6 }}>Role sets the desk you open after sign-in. Shipper and Ship Owner do not share the same desk.</div>
            </div>

            <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {!isLogin && (
                <div>
                  <label style={{ fontSize: 11, color: '#334155', fontWeight: 600, letterSpacing: '0.05em' }}>FULL NAME</label>
                  <input type="text" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Captain Arjun · Paradip" style={{ width: '100%', marginTop: 6, background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', color: '#0f172a', fontSize: 14, outline: 'none', boxSizing: 'border-box' }} />
                </div>
              )}

              <div>
                <label style={{ fontSize: 11, color: '#334155', fontWeight: 600 }}>EMAIL ADDRESS</label>
                <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@company.com" autoComplete="email" style={{ width: '100%', marginTop: 6, background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', color: '#0f172a', fontSize: 14, outline: 'none', boxSizing: 'border-box' }} />
              </div>

              <div>
                <label style={{ fontSize: 11, color: '#334155', fontWeight: 600 }}>PASSWORD</label>
                <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="••••••••" autoComplete={isLogin ? 'current-password' : 'new-password'} style={{ width: '100%', marginTop: 6, background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', color: '#0f172a', fontSize: 14, outline: 'none', boxSizing: 'border-box' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#475569', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.remember} onChange={(event) => setForm({ ...form, remember: event.target.checked })} />
                  Remember me on this browser
                </label>
                {isLogin && (
                  <button type="button" onClick={sendReset} style={{ background: 'none', border: 'none', padding: 0, fontSize: 11, color: '#0e7490', fontWeight: 600, cursor: 'pointer' }}>
                    Forgot?
                  </button>
                )}
              </div>

              {error && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: 10, fontSize: 12 }}>{error}</div>
              )}
              {notice && !error && (
                <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', color: '#0e7490', padding: '10px 14px', borderRadius: 10, fontSize: 12 }}>{notice}</div>
              )}

              <button type="submit" disabled={busy} style={{ background: busy ? '#94a3b8' : '#0e7490', color: 'white', border: 'none', borderRadius: 12, padding: '13px', fontWeight: 700, fontSize: 14, cursor: busy ? 'not-allowed' : 'pointer' }}>
                {isLogin ? 'Sign In →' : 'Create Account →'}
              </button>
            </form>

            <div style={{ marginTop: 16, textAlign: 'center', fontSize: 13 }}>
              <span style={{ color: '#64748b' }}>{isLogin ? "Don't have an account?" : 'Already have an account?'}</span>{' '}
              <button onClick={() => { setIsLogin(!isLogin); setError(''); setNotice(''); }} type="button" style={{ background: 'none', border: 'none', color: '#0e7490', fontWeight: 600, cursor: 'pointer' }}>
                {isLogin ? 'Sign up' : 'Sign in'}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 10px', color: '#94a3b8', fontSize: 11, letterSpacing: '0.06em' }}>
              <span style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
              OR CONTINUE WITH
              <span style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <GoogleLoginButton
                disabled={busy}
                onClick={() => startSession('google', { email: 'alex.mehta@gmail.com', name: 'Alex Mehta', remember: true })}
              />
              <LinkedInLoginButton
                disabled={busy}
                onClick={() => startSession('linkedin', { email: 'priya.shah@linkedin.com', name: 'Priya Shah', remember: true })}
              />
              <PhoneLoginButton
                disabled={busy}
                onSuccess={(phone) => startSession('phone', { email: `${phone.replace(/\s/g, '')}@phone.saarthi`, name: form.name || 'Phone user', phone, remember: true })}
              />
            </div>
          </motion.div>
        </div>
      </PageTransition>

      {stage === 'loading' && (
        <LoadingHazy
          title={provider === 'email' && !isLogin ? 'Creating your account' : LOADING_COPY[provider].title}
          detail={LOADING_COPY[provider].detail}
          onDone={finishLoading}
        />
      )}
      {stage === 'verify' && pendingUser && (
        <AdminVerification user={pendingUser} onDone={finishVerification} />
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// RESET NOTE: removed additions kept as commented code (not active code).
// ---------------------------------------------------------------------------
// // Sign up: create the account on the server and start a signed session.
// setSubmitting(true);
// try {
//   const res = await fetch('/api/auth/register', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({
//       email,
//       password,
//       name: form.name.trim(),
//       role: form.role,
//     }),
//   });
//   const data = await res.json().catch(() => ({}));
//   if (!res.ok) {
//     setError(data?.error?.message || 'Could not create the account.');
//     return;
//   }
//   startSession('email', {
//     email: data?.user?.email ?? email,
//     name: data?.user?.name ?? form.name.trim(),
//     remember: form.remember,
//   });
// } catch {
//   setError('Unable to reach the authentication server.');
// } finally {
//   setSubmitting(false);
// }
// setNotice('Password reset email delivery is not configured yet. Contact support to reset your password.');
// fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
// <div style={{ height: '100dvh', maxHeight: '100dvh', width: '100%', maxWidth: '100vw', overflow: 'hidden', background: 'linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 50%, #ffffff 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, boxSizing: 'border-box', position: 'relative' }}>
//   disabled
//   onClick={() => setNotice('Google sign-in is not configured. Use email and password.')}
//   onClick={() => setNotice('LinkedIn sign-in is not configured. Use email and password.')}
//   onSuccess={() => setNotice('Phone OTP sign-in is not configured. Use email and password.')}
//   <div style={{ fontSize: 10, color: '#94a3b8', textAlign: 'center' }}>
//     Google, LinkedIn and Phone OTP are disabled until their providers are configured.
//   </div>
