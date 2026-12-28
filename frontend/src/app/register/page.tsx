'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, type User } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError('');
    try {
      const result = await api<{ accessToken: string; user: User }>('/auth/register', { method: 'POST', body: JSON.stringify({ fullName, email, password }) });
      localStorage.setItem('careflow_token', result.accessToken); localStorage.setItem('careflow_role', result.user.role); router.push('/patient');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to register'); }
  }
  return <main className="flex min-h-screen items-center justify-center px-4 py-10"><section className="w-full max-w-md rounded-2xl border border-blue-100 bg-white p-8 shadow-sm">
    <Link href="/" className="text-xl font-bold text-blue-800">CareFlow<span className="text-blue-500">.</span></Link><h1 className="mt-6 text-2xl font-bold">Create your account</h1><p className="mt-1 text-sm text-slate-500">Patient registration</p>
    <form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-medium">Full name<input required value={fullName} onChange={e => setFullName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5" /></label><label className="block text-sm font-medium">Email<input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5" /></label><label className="block text-sm font-medium">Password<input required minLength={6} type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5" /></label>{error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}<button className="w-full rounded-lg bg-blue-700 py-2.5 font-semibold text-white hover:bg-blue-800">Create account</button></form>
    <p className="mt-5 text-center text-sm text-slate-500">Already registered? <Link className="font-semibold text-blue-700" href="/login">Sign in</Link></p>
  </section></main>;
}
