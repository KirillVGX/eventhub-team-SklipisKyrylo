import { useEffect, useState } from "react";

/** Секунди до моменту, який прислав сервер. Лише показ: рішення ухвалює сервер. */
export function useCountdown(deadlineIso: string): number {
  const left = () => Math.max(0, Math.ceil((new Date(deadlineIso).getTime() - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(left);

  useEffect(() => {
    setSeconds(left());
    const timer = setInterval(() => setSeconds(left()), 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadlineIso]);

  return seconds;
}
