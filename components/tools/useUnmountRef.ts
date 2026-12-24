'use client';

import { useEffect, useRef } from 'react';

/**
 * `current` becomes true when the component unmounts. Async loops can check it to stop
 * working and release object URLs after the user navigates away. It resets on mount so
 * React Strict Mode's development setup/cleanup/setup cycle does not leave it stuck true.
 */
export function useUnmountRef() {
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  return unmountedRef;
}
