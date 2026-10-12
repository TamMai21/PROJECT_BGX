import { useEffect, useState } from 'react';

export const useCountdown = (initial = 120) => {
  const [timeLeft, setTimeLeft] = useState(initial);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) { setRunning(false); return; }
    const t = setInterval(() => setTimeLeft(s => s - 1), 1000);
    return () => clearInterval(t);
  }, [running, timeLeft]);

  const start = () => setRunning(true);
  const stop = () => setRunning(false);
  const restart = (sec = initial) => { setTimeLeft(sec); setRunning(true); };

  return { timeLeft, running, start, stop, restart };
};
