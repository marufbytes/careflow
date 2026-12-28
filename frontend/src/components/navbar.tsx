'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Role } from '@/lib/api';

export function Navbar() {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);
  useEffect(() => setRole(localStorage.getItem('careflow_role') as Role | null), []);

  function logout() {
    localStorage.removeItem('careflow_token');
    localStorage.removeItem('careflow_role');
    router.push('/login');
  }

  return <header className="border-b border-blue-100 bg-white">
    <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
      <Link href="/" className="text-xl font-bold tracking-tight text-blue-800">CareFlow<span className="text-blue-500">.</span></Link>
      <div className="flex items-center gap-3">
        {role && <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{role}</span>}
        <button onClick={logout} className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">Log out</button>
      </div>
    </nav>
  </header>;
}

export function PageShell({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <><Navbar /><main className="mx-auto max-w-6xl px-5 py-8">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold text-slate-800">{title}</h1>{action}</div>
    {children}
  </main></>;
}
