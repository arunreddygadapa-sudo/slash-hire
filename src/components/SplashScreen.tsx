'use client';

import { useEffect, useState } from 'react';

export default function SplashScreen() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const alreadyShown = sessionStorage.getItem('slash-hire-splash-shown');
    if (alreadyShown) return;

    setVisible(true);
    sessionStorage.setItem('slash-hire-splash-shown', 'true');

    const fadeTimer = setTimeout(() => setFading(true), 1200);
    const hideTimer = setTimeout(() => setVisible(false), 1600);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black transition-opacity duration-400 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 animate-pulse">
        <div className="w-20 h-20 rounded-3xl bg-white/10 backdrop-blur-2xl border border-white/25 flex items-center justify-center shadow-2xl shadow-white/10">
          <img
            src="/logo.png"
            alt="Slash Hire"
            className="w-12 h-12 object-contain grayscale contrast-125"
          />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-black tracking-tight text-white">
            Slash <span className="font-light text-neutral-400">Hire</span>
          </h1>
          <p className="text-[11px] uppercase tracking-widest text-neutral-400 mt-1">
            A Cognisys IT Solutions Product
          </p>
        </div>
      </div>
    </div>
  );
}