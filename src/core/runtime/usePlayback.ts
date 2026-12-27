import { useEffect, useState } from 'react';

export function usePlayback(duration: number, autoPlay = false) {
  const [time, setTime] = useState(2);
  const [playing, setPlaying] = useState(autoPlay);
  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const delta = Math.min((now - previous) / 1000, 0.1); previous = now;
      setTime(t => (t + delta) % duration);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]);
  return { time, playing, setPlaying, seek: (value: number) => setTime(Math.max(0, Math.min(duration, value))) };
}

