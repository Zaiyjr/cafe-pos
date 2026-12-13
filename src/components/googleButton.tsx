'use client';

import { useEffect, useState } from 'react';
import { signIn } from 'next-auth/react';
import { Loader2 } from 'lucide-react';

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 30.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-6.2 0-11.4-4.1-13.3-9.7l-6.5 5C7.6 39.6 15.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

interface GoogleButtonProps {
  callbackUrl?: string;
  label?: string;
}

/**
 * ปุ่ม Google — แสดงเฉพาะเมื่อ provider เปิดใช้อยู่จริงใน server (/api/auth/providers)
 * เพื่อไม่ให้ผู้ใช้เห็นปุ่มที่กดแล้วพังเมื่อยังไม่ได้ตั้งค่า GOOGLE_CLIENT_ID/SECRET
 */
export function GoogleButton({ callbackUrl = '/', label = 'ເຂົ້າສູ່ລະບົບດ້ວຍ Google' }: GoogleButtonProps) {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/providers')
      .then((res) => (res.ok ? res.json() : null))
      .then((providers) => {
        if (!cancelled) setEnabled(!!providers?.google);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!enabled) return null;

  return (
    <button
      type="button"
      disabled={loading}
      onClick={() => {
        setLoading(true);
        void signIn('google', { callbackUrl });
      }}
      className="flex w-full items-center justify-center gap-3 rounded-md border border-line-strong bg-surface px-4 h-12 text-body-sm font-semibold text-ink shadow-card transition hover:border-ink-muted hover:bg-surface-hover active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
    >
      {loading ? <Loader2 size={20} className="animate-spin" /> : <GoogleIcon />}
      {label}
    </button>
  );
}

export function GoogleDivider() {
  return (
    <div className="flex items-center gap-3 my-4">
      <div className="h-px flex-1 bg-line" />
      <span className="text-caption font-semibold uppercase tracking-wide text-ink-muted">ຫຼື</span>
      <div className="h-px flex-1 bg-line" />
    </div>
  );
}
