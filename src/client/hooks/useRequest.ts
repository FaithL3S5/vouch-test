import { useEffect, useState } from 'react';

export type RequestState<T> =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; data: T };

export function useRequest<T>(
  requestKey: string | null,
  send: (signal: AbortSignal) => Promise<T>,
): { request: RequestState<T>; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<{ key: string; request: RequestState<T> } | null>(null);
  const key = requestKey === null ? null : `${requestKey}#${attempt}`;

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    const settle = (request: RequestState<T>) => {
      if (!controller.signal.aborted) setSettled({ key, request });
    };
    send(controller.signal).then(
      (data) => settle({ status: 'ready', data }),
      (error: Error) => settle({ status: 'failed', message: error.message }),
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return {
    request: settled && settled.key === key ? settled.request : { status: 'loading' },
    retry: () => setAttempt((current) => current + 1),
  };
}
