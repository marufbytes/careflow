'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { HeartPulse, Stethoscope } from 'lucide-react';
import { AuthLayout } from '@/components/auth-layout';
import { api, type User } from '@/lib/api';

type Branch = { id: string; name: string };

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<'PATIENT' | 'DOCTOR'>('PATIENT');
  const [fullName, setFullName] = useState(''); const [age, setAge] = useState(''); const [specialization, setSpecialization] = useState('');
  const [branchId, setBranchId] = useState(''); const [branches, setBranches] = useState<Branch[]>([]);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);

  useEffect(() => { void api<Branch[]>('/branches').then(setBranches).catch(() => setBranches([])); }, []);

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setBusy(true);
    const body = role === 'PATIENT'
      ? { role, fullName, age: Number(age), email, password }
      : { role, fullName, email, password, specialization, requestedBranchId: branchId };
    try {
      await api<{ accessToken: string; user: User }>('/auth/register', { method: 'POST', body: JSON.stringify(body) });
      router.push('/login?registered=true');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to register'); }
    finally { setBusy(false); }
  }

  return <AuthLayout><div className="w-full max-w-md">
    <Link href="/" className="mb-4 inline-block bg-gradient-to-r from-indigo-600 via-blue-600 to-teal-500 bg-clip-text text-xl font-bold text-transparent lg:hidden">CareFlow.</Link>
    <div className="rounded-3xl border border-indigo-100/90 bg-white/95 p-6 shadow-xl shadow-indigo-950/10 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/85 sm:p-8">
      <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Join CareFlow</p>
      <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Create your account</h2>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Choose how you’ll use CareFlow.</p>
      <div className="mt-5 grid grid-cols-2 gap-2" role="tablist" aria-label="Account type">
        <button
          type="button"
          role="tab"
          aria-selected={role === 'PATIENT'}
          onClick={() => setRole('PATIENT')}
          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
            role === 'PATIENT'
              ? 'border-blue-500 bg-blue-50 text-blue-800 ring-2 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:ring-blue-800'
              : 'border-slate-200 text-slate-500 hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <HeartPulse size={17} />Patient
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={role === 'DOCTOR'}
          onClick={() => setRole('DOCTOR')}
          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
            role === 'DOCTOR'
              ? 'border-teal-500 bg-teal-50 text-teal-800 ring-2 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:ring-teal-800'
              : 'border-slate-200 text-slate-500 hover:border-teal-300 hover:bg-teal-50/40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Stethoscope size={17} />Doctor
        </button>
      </div>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Full name<input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your name" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
        {role === 'PATIENT' ? <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Age<input required type="number" min={1} max={120} value={age} onChange={e => setAge(e.target.value)} placeholder="Age" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label> : <><label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Specialization<input required value={specialization} onChange={e => setSpecialization(e.target.value)} placeholder="e.g. Cardiology" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label><label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Branch to request<select required value={branchId} onChange={e => setBranchId(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40"><option value="">Choose a branch</option>{branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label><p className="-mt-2 text-xs text-slate-500 dark:text-slate-400">Your account will be ready after the owner reviews your request.</p></>}
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Email<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Password<input required minLength={6} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:opacity-60">{busy ? 'Creating account…' : role === 'PATIENT' ? 'Create patient account' : 'Create doctor account'}</button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">Already registered? <Link className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400" href="/login">Sign in</Link></p>
    </div>
  </div></AuthLayout>;
}
