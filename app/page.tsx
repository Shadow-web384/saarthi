'use client';
import HomePage from '@/frontend/modules/home/HomePage';

// MAIN HOME ROUTE - Thin wrapper, now isolated
// All home logic lives in frontend/modules/home/HomePage.tsx
// Edit that file - this wrapper won't break auth/dashboard
// Home module is independent - changes here only affect home

export default function Page() {
  return <HomePage />;
}
