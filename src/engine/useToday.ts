import { useEffect, useState } from 'react';
import { todayKey } from './auth';

/** The calendar day (YYYY-MM-DD). It moves on by itself when the app is left open overnight. */
export function useToday(): string {
  const [day, setDay] = useState(todayKey);
  useEffect(() => {
    const check = () => setDay(todayKey());
    // Phones pause timers in the background, so also look when the app comes back
    const timer = window.setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
      window.removeEventListener('pageshow', check);
    };
  }, []);
  return day;
}
