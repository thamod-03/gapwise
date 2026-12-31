import { useEffect, useState } from 'react';
import { toDateKey } from './dates';

/** Today's date. Phones keep apps open for days, so it is checked again on return. */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const refresh = () => {
      const now = new Date();
      setToday((current) => (toDateKey(current) === toDateKey(now) ? current : now));
    };
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return today;
}
