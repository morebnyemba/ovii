'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';

interface PinInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  invalid?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
  /** Called once all digits are filled. */
  onComplete?: (value: string) => void;
}

/**
 * Segmented, masked numeric PIN entry. Uses a single real <input> (so paste,
 * autofill, screen readers and mobile numeric keyboards all just work) laid
 * over visual boxes.
 */
export function PinInput({
  value, onChange, length = 4, invalid, autoFocus, disabled, id, onComplete, ...rest
}: PinInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (raw: string) => {
    const next = raw.replace(/\D/g, '').slice(0, length);
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };

  return (
    <div className="relative mx-auto w-fit" onClick={() => inputRef.current?.focus()}>
      <input
        ref={inputRef}
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={length}
        value={value}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-label={rest['aria-label'] ?? `${length}-digit PIN`}
        aria-invalid={invalid || undefined}
        onChange={(e) => handleChange(e.target.value)}
        className="peer absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
      />
      <div className="flex gap-3" aria-hidden>
        {Array.from({ length }).map((_, i) => {
          const filled = i < value.length;
          const current = i === Math.min(value.length, length - 1);
          return (
            <div
              key={i}
              className={cn(
                'flex size-14 items-center justify-center rounded-2xl border-2 bg-card transition-all duration-150',
                invalid ? 'border-destructive/70' : filled ? 'border-ovii-indigo/30' : 'border-input',
                current && 'peer-focus:border-ovii-gold peer-focus:ring-4 peer-focus:ring-ovii-gold/25'
              )}
            >
              <span
                className={cn(
                  'size-3 rounded-full bg-ovii-indigo transition-transform duration-150',
                  filled ? 'scale-100' : 'scale-0'
                )}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
