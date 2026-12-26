import React, { useState } from 'react';
import { Moon, Sun, ChartNoAxesCombined } from 'lucide-react';

export function ThemeToggle() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  function toggle() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('prep-theme', next); } catch { /* Session only */ }
    setDark(!dark);
  }
  const Icon = dark ? Sun : Moon;
  return (
    <button type="button" aria-label="Dark mode" aria-pressed={dark}
      title={dark ? 'Use light mode' : 'Use dark mode'} onClick={toggle}
      className="grid size-10 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-800 hover:bg-slate-100">
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}

export function Brand() {
  return <div className="flex items-center gap-2 text-base font-bold tracking-tight text-slate-950 sm:text-xl">
    <span className="grid size-8 place-items-center rounded-xl bg-brand text-white sm:size-10">
      <ChartNoAxesCombined size={21} aria-hidden="true" />
    </span>
    Placement Prep
  </div>;
}

export function AuthLayout({ children }) {
  return <div className="auth-page min-h-screen px-4 sm:px-8">
    <header className="mx-auto flex max-w-6xl items-center justify-between py-5">
      <Brand /><ThemeToggle />
    </header>
    <main className="mx-auto grid max-w-6xl items-center gap-7 py-6 lg:min-h-[calc(100svh-100px)] lg:grid-cols-2 lg:gap-16 lg:pb-20">
      <section className="intro">
        <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">Practice today.<br /><span>Get interview ready.</span></h1>
        <p className="mt-4 max-w-md leading-7 text-slate-600">Plan your week, solve coding problems and get feedback on your resume and mock interviews.</p>
        <svg className="mt-8 hidden w-full max-w-md lg:block" viewBox="0 0 440 180" fill="none" aria-hidden="true">
          {[0, 1, 2, 3, 4].map(i => <rect key={i} x={10+i*86} y={144-i*25} width="74" height={32+i*25} rx="10" fill="currentColor" opacity={0.15+i*0.19} />)}
          <path d="M15 109 Q112 120 165 69 T294 41 T391 21" stroke="currentColor" strokeWidth="3" strokeDasharray="6 6" />
          <circle cx="391" cy="21" r="18" fill="#117866" />
          <path d="m383 21 6 6 10-12" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </section>
      <div className="mx-auto w-full min-w-0 max-w-lg">{children}</div>
    </main>
  </div>;
}
