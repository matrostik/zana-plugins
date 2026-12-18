import { useCallback, useEffect, useRef, useState } from 'react';

export function useStudioNotices() {
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [insertNotice, setInsertNotice] = useState<string | null>(null);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
    if (insertTimerRef.current) {
      clearTimeout(insertTimerRef.current);
      insertTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const flashStatusNotice = useCallback((message: string, durationMs = 2500) => {
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    setStatusNotice(message);
    statusTimerRef.current = setTimeout(() => {
      setStatusNotice((curr) => (curr === message ? null : curr));
    }, durationMs);
  }, []);

  const flashInsertNotice = useCallback((message: string, durationMs = 2500) => {
    if (insertTimerRef.current) clearTimeout(insertTimerRef.current);
    setInsertNotice(message);
    insertTimerRef.current = setTimeout(() => {
      setInsertNotice((curr) => (curr === message ? null : curr));
    }, durationMs);
  }, []);

  return {
    statusNotice,
    insertNotice,
    setStatusNotice,
    flashStatusNotice,
    flashInsertNotice
  };
}
