'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const role = localStorage.getItem('careflow_role');
    router.replace(role === 'PATIENT' ? '/patient' : role === 'DOCTOR' ? '/doctor' : role === 'OWNER' ? '/owner' : '/login');
  }, [router]);
  return <main className="grid min-h-screen place-items-center text-slate-500">Loading CareFlow…</main>;
}
