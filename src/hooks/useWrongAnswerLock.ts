import { useCallback, useEffect, useRef, useState } from 'react';

let activeGlobalLocks = 0;

/**
 * Returns true whenever ANY Chinese quiz modal is currently in a 10-second wrong-answer lockout.
 * Used by App.tsx to prevent closing the modal via Escape key during the lockout.
 */
export function isAnyWrongAnswerLockActive(): boolean {
  return activeGlobalLocks > 0;
}

export function useWrongAnswerLock(durationSec = 10) {
  const [lockSec, setLockSec] = useState(0);
  const countedRef = useRef(false);

  const isLocked = lockSec > 0;

  useEffect(() => {
    if (isLocked && !countedRef.current) {
      countedRef.current = true;
      activeGlobalLocks += 1;
    } else if (!isLocked && countedRef.current) {
      countedRef.current = false;
      activeGlobalLocks = Math.max(0, activeGlobalLocks - 1);
    }
  }, [isLocked]);

  useEffect(() => {
    return () => {
      if (countedRef.current) {
        countedRef.current = false;
        activeGlobalLocks = Math.max(0, activeGlobalLocks - 1);
      }
    };
  }, []);

  useEffect(() => {
    if (lockSec <= 0) return;
    const id = window.setInterval(() => {
      setLockSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockSec > 0]);

  const triggerLock = useCallback(() => {
    setLockSec(durationSec);
  }, [durationSec]);

  const resetLock = useCallback(() => {
    setLockSec(0);
  }, []);

  return { lockSec, isLocked, triggerLock, resetLock };
}
