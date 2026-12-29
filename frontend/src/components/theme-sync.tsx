'use client';

import { useEffect } from 'react';

export function ThemeSync() {
  useEffect(() => {
    document.documentElement.classList.toggle(
      'dark',
      localStorage.getItem('careflow_theme') === 'dark',
    );
  }, []);
  return null;
}
