import { useEffect, useRef } from 'react';

/**
 * Simple polling hook. While `active` is true, calls `onTick` every `intervalMs`.
 * Designed for job status polling — trigger it when a job starts,
 * and set active=false when the job completes.
 */
export function useJobPoll(
  active: boolean,
  onTick: () => void,
  intervalMs: number = 3000,
) {
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  useEffect(() => {
    if (!active) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setInterval(() => onTickRef.current(), intervalMs);
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [active, intervalMs]);
}
