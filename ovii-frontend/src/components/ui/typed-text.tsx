'use client';

import { useEffect, useRef } from 'react';
import Typed from 'typed.js';

interface TypedTextProps {
  strings: readonly string[];
  className?: string;
  speed?: number;
  backSpeed?: number;
  loop?: boolean;
  showCursor?: boolean;
  cursorChar?: string;
  startDelay?: number;
  backDelay?: number;
  smartBackspace?: boolean;
  shuffle?: boolean;
  fadeOut?: boolean;
  fadeOutDelay?: number;
  onComplete?: () => void;
}

export default function TypedText({
  strings,
  className = '',
  speed = 50,
  backSpeed = 30,
  loop = true,
  showCursor = true,
  cursorChar = '|',
  startDelay = 0,
  backDelay = 1500,
  smartBackspace = true,
  shuffle = false,
  fadeOut = false,
  fadeOutDelay = 500,
  onComplete,
}: TypedTextProps) {
  const typedRef = useRef<HTMLSpanElement>(null);
  const typedInstance = useRef<Typed | null>(null);

  useEffect(() => {
    if (!typedRef.current) return;

    const options = {
      strings: [...strings],
      typeSpeed: speed,
      backSpeed,
      loop,
      showCursor,
      cursorChar,
      startDelay,
      backDelay,
      smartBackspace,
      shuffle,
      fadeOut,
      fadeOutDelay,
      onComplete,
    };

    typedInstance.current = new Typed(typedRef.current, options);

    return () => {
      if (typedInstance.current) {
        typedInstance.current.destroy();
      }
    };
    // Only recreate when strings change to avoid interrupting animations
    // Other props are applied on initial mount and remain static
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strings]);

  return <span ref={typedRef} className={className} />;
}
