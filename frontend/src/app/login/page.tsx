'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, HeartPulse, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '@/components/auth-layout';
import { api, type Role, type User } from '@/lib/api';

const demos: { role: Role; label: string; email: string; icon: typeof HeartPulse; accent: string; active: string }[] = [
  {
    role: 'PATIENT',
    label: 'Patient',
    email: 'patient1@careflow.com',
    icon: HeartPulse,
    accent: 'hover:border-blue-400 hover:bg-blue-50/70 hover:text-blue-700 dark:hover:border-blue-500/60 dark:hover:bg-blue-950/50 dark:hover:text-blue-300',
    active: 'border-blue-500 bg-blue-50 text-blue-800 ring-2 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:ring-blue-800',
  },
  {
    role: 'DOCTOR',
    label: 'Doctor',
    email: 'dr.rahman@careflow.com',
    icon: Activity,
    accent: 'hover:border-teal-400 hover:bg-teal-50/70 hover:text-teal-700 dark:hover:border-teal-500/60 dark:hover:bg-teal-950/50 dark:hover:text-teal-300',
    active: 'border-teal-500 bg-teal-50 text-teal-800 ring-2 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:ring-teal-800',
  },
  {
    role: 'OWNER',
    label: 'Owner',
    email: 'owner@careflow.com',
    icon: ShieldCheck,
    accent: 'hover:border-indigo-400 hover:bg-indigo-50/70 hover:text-indigo-700 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300',
    active: 'border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:ring-indigo-800',
  },
];
const destination = (role: Role) => role === 'PATIENT' ? '/patient' : role === 'DOCTOR' ? '/doctor' : '/owner';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [registered, setRegistered] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRegistered(params.get('registered') === 'true');
  }, []);
  async function login(loginEmail = email, loginPassword = password) {
    setError(''); setBusy(true);
    try {
      const result = await api<{ accessToken: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ email: loginEmail, password: loginPassword }) });
      localStorage.setItem('careflow_token', result.accessToken); localStorage.setItem('careflow_role', result.user.role); router.push(destination(result.user.role));
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to sign in'); }
    finally { setBusy(false); }
  }
  return <AuthLayout><div className="w-full max-w-md">
    <Link href="/" className="mb-4 inline-block bg-gradient-to-r from-indigo-600 via-blue-600 to-teal-500 bg-clip-text text-xl font-bold text-transparent lg:hidden">CareFlow.</Link>
    <div className="rounded-3xl border border-indigo-100/90 bg-white/95 p-6 shadow-xl shadow-indigo-950/10 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/85 sm:p-8">
      <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Welcome back</p>
      <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Sign in to CareFlow</h2>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Manage appointments and stay up to date.</p>
      {registered && (
        <p className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 size={16} className="shrink-0" />
          Account created successfully. Please sign in.
        </p>
      )}
      <form className="mt-6 space-y-4" onSubmit={e => { e.preventDefault(); void login(); }}>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Email<input required type="email" value={email} onChange={e => { setEmail(e.target.value); setSelectedRole(null); }} placeholder="you@example.com" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Password<input required type="password" value={password} onChange={e => { setPassword(e.target.value); setSelectedRole(null); }} placeholder="Enter your password" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <div className="my-5 flex items-center gap-3 text-[11px] font-semibold tracking-[.12em] text-slate-400"><span className="h-px flex-1 bg-indigo-100 dark:bg-slate-800" />QUICK DEMO<span className="h-px flex-1 bg-indigo-100 dark:bg-slate-800" /></div>
      <div className="grid grid-cols-3 gap-2">{demos.map(({ role, label, email: demoEmail, icon: Icon, accent, active }) => (
        <button
          key={role}
          type="button"
          disabled={busy}
          aria-pressed={selectedRole === role}
          onClick={() => { setSelectedRole(role); setEmail(demoEmail); setPassword('Password123!'); void login(demoEmail, 'Password123!'); }}
          className={`flex flex-col items-center gap-2 rounded-2xl border px-2 py-3 text-xs font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] ${
            selectedRole === role
              ? active
              : `border-slate-200 bg-slate-50/60 text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 ${accent}`
          }`}
        >
          <Icon size={19} strokeWidth={1.8} />{label}
        </button>
      ))}</div>
      <div className="mt-3 rounded-xl border border-indigo-100/70 bg-indigo-50/50 px-3 py-2.5 text-[11px] leading-5 text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300"><span className="font-semibold text-indigo-800 dark:text-indigo-300">Demo credentials</span><br />Patient: patient1@careflow.com · Password123!<br />Doctor: dr.rahman@careflow.com · Password123!<br />Owner: owner@careflow.com · Password123!</div>
      <p className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">New to CareFlow? <Link className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400" href="/register">Create a patient account</Link></p>
    </div>
  </div></AuthLayout>;
}
