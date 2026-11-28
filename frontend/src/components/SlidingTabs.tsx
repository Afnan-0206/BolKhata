import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface SlidingTabItem<T extends string> {
  id: T;
  label: string;
  badge?: string | number;
}

interface SlidingTabsProps<T extends string> {
  items: SlidingTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: 'sm' | 'md';
}

export function SlidingTabs<T extends string>({
  items,
  value,
  onChange,
  className,
  size = 'md',
}: SlidingTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  useEffect(() => {
    const updateIndicator = () => {
      const container = containerRef.current;
      const activeBtn = btnRefs.current[value];
      if (!container || !activeBtn) return;
      const cRect = container.getBoundingClientRect();
      const bRect = activeBtn.getBoundingClientRect();
      setIndicator({
        left: bRect.left - cRect.left,
        width: bRect.width,
      });
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [value, items]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={cn(
        'relative inline-flex items-center rounded-xl bg-white/[0.04] border border-white/[0.08] p-1 select-none',
        className,
      )}
    >
      {/* Smooth sliding background pill */}
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 rounded-lg bg-[#10b981]/15 border border-[#10b981]/35 shadow-[0_0_16px_rgba(16,185,129,0.18)] transition-all duration-300 ease-out pointer-events-none"
        style={{
          transform: `translateX(${indicator.left - 4}px)`,
          width: `${indicator.width}px`,
        }}
      />

      {items.map((item) => {
        const isActive = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative z-10 inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors whitespace-nowrap',
              size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
              isActive ? 'text-emerald-300' : 'text-zinc-400 hover:text-zinc-200',
            )}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums',
                  isActive
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/[0.06] text-zinc-400',
                )}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
