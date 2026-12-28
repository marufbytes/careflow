'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, type Role, type User } from '@/lib/api';

const demos = [
  { label: 'Login as Patient', email: 'patient1@careflow.com' },
  { label: 'Login as Doctor', email: 'dr.rahman@careflow.com' },
  { label: 'Login as Admin', email: 'admin@careflow.com' },
];
const destination = (role: Role) => role === 'PATIENT' ? '/patient' : role === 'DOCTOR' ? '/doctor' : '/admin';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function login(loginEmail: string, loginPassword: string) {
    setError(''); setBusy(true);
    try {
      const result = await api<{ accessToken: string; user: User }>('/auth/login', {
        method: 'POST', body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      localStorage.setItem('careflow_token', result.accessToken);
      localStorage.setItem('careflow_role', result.user.role);
      router.push(destination(result.user.role));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to sign in');
    } finally { setBusy(false); }
  }

  return <main className="flex min-h-screen items-center justify-center px-4 py-10">
    <section className="w-full max-w-md rounded-2xl border border-blue-100 bg-white p-8 shadow-sm">
      <Link href="/" className="text-xl font-bold text-blue-800">CareFlow<span className="text-blue-500">.</span></Link>
      <h1 className="mt-6 text-2xl font-bold text-slate-800">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-500">Sign in to manage your care.</p>
      <form className="mt-6 space-y-4" onSubmit={e => { e.preventDefault(); void login(email, password); }}>
        <label className="block text-sm font-medium text-slate-700">Email<input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-blue-400" /></label>
        <label className="block text-sm font-medium text-slate-700">Password<input required type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-blue-400" /></label>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-blue-700 py-2.5 font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />DEMO ACCESS<span className="h-px flex-1 bg-slate-200" /></div>
      <div className="grid gap-2">{demos.map(demo => <button key={demo.email} disabled={busy} onClick={() => void login(demo.email, 'Password123!')} className="rounded-lg border border-blue-100 px-3 py-2 text-sm font-medium text-blue-800 hover:bg-blue-50">{demo.label}</button>)}</div>
      <p className="mt-5 text-center text-sm text-slate-500">New to CareFlow? <Link className="font-semibold text-blue-700 hover:underline" href="/register">Create a patient account</Link></p>
    </section>
  </main>;
}
