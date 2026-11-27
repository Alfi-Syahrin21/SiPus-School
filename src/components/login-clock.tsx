'use client';

import { useEffect, useState } from 'react';

export function LoginClock() {
  const [dateTimeText, setDateTimeText] = useState<{ time: string; date: string } | null>(null);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const time = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(now);
      const date = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(now);
      setDateTimeText({ time: `${time} WIB`, date });
    };

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-center text-center">
      <p className="text-3xl font-bold font-mono tracking-wider text-white sm:text-4xl">
        {dateTimeText?.time ?? '--:--:-- WIB'}
      </p>
      <p className="mt-1 text-xs font-medium text-slate-300">
        {dateTimeText?.date ?? 'Memuat tanggal...'}
      </p>
    </div>
  );
}
