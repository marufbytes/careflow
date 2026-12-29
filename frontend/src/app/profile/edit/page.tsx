'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Save, User as UserIcon } from 'lucide-react';
import { PageShell } from '@/components/navbar';
import { api, type Role, type User } from '@/lib/api';

const dashboardForRole = (role: Role | null) =>
  role === 'PATIENT' ? '/patient' : role === 'DOCTOR' ? '/doctor' : role === 'OWNER' ? '/owner' : '/login';

export default function EditProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('careflow_token')) {
      router.replace('/login');
      return;
    }

    void api<User>('/auth/me')
      .then((me) => {
        setUser(me);
        setFullName(me.fullName ?? '');
        setAge(me.age != null ? String(me.age) : '');
        setSpecialization((me.doctor ?? me.doctorProfile)?.specialization ?? '');
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load profile'))
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const payload: { fullName: string; age?: number; specialization?: string } = {
        fullName: fullName.trim(),
      };
      if (user.role === 'PATIENT' && age.trim() !== '') {
        payload.age = Number(age);
      }
      if (user.role === 'DOCTOR' && specialization.trim() !== '') {
        payload.specialization = specialization.trim();
      }

      const updated = await api<User>('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setUser(updated);
      setFullName(updated.fullName);
      setAge(updated.age != null ? String(updated.age) : '');
      setSpecialization((updated.doctor ?? updated.doctorProfile)?.specialization ?? '');
      localStorage.setItem('careflow_role', updated.role);
      setSuccess('Profile updated successfully.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save changes');
    } finally {
      setSaving(false);
    }
  }

  const backHref = dashboardForRole(user?.role ?? (typeof window !== 'undefined' ? (localStorage.getItem('careflow_role') as Role | null) : null));
  const bannerTheme = user?.role === 'OWNER' ? 'owner' : user?.role === 'DOCTOR' ? 'doctor' : user?.role === 'PATIENT' ? 'patient' : 'default';

  return (
    <PageShell
      title="Edit profile"
      subtitle="Keep your CareFlow account details accurate and up to date."
      theme={bannerTheme}
      action={
        <button
          type="button"
          onClick={() => router.push(backHref)}
          className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/25 active:scale-[0.98]"
        >
          <ArrowLeft size={15} />
          Back to Dashboard
        </button>
      }
    >
      <div className="mx-auto max-w-xl">
        <section className="rounded-2xl border border-indigo-100/80 bg-white/95 p-6 shadow-md dark:border-slate-800 dark:bg-slate-900/85">
          {loading ? (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Loading your profile…</p>
          ) : !user ? (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {error || 'Unable to load your profile.'}
            </p>
          ) : (
            <>
              <div className="mb-6 flex items-center gap-4 border-b border-indigo-100/70 pb-5 dark:border-slate-800">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-600 via-blue-600 to-teal-500 text-white shadow-md shadow-indigo-500/20">
                  <UserIcon size={22} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">{user.fullName}</p>
                  <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                    {user.email} · <span className="font-semibold text-indigo-600 dark:text-indigo-400">{user.role}</span>
                  </p>
                </div>
              </div>

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Full name
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-indigo-900/40"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Email <span className="text-xs font-normal text-slate-400">(cannot be changed)</span>
                  <input
                    disabled
                    type="email"
                    value={user.email}
                    className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400"
                  />
                </label>

                {user.role === 'PATIENT' && (
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Age
                    <input
                      required
                      type="number"
                      min={1}
                      max={120}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="Your age"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-indigo-900/40"
                    />
                  </label>
                )}

                {user.role === 'DOCTOR' && (
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Specialization
                    <input
                      required
                      type="text"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      placeholder="e.g. Cardiology"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-indigo-900/40"
                    />
                  </label>
                )}

                {error && (
                  <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                    {error}
                  </p>
                )}

                {success && (
                  <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <CheckCircle2 size={16} />
                    {success}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => router.push(backHref)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Back to Dashboard
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:opacity-50"
                  >
                    <Save size={15} />
                    {saving ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </PageShell>
  );
}
