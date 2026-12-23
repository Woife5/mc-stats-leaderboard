import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { SeriesPoint } from '../lib/history';
import type { IncreaseDetails } from '../types';
import HistoryChart from './HistoryChart';
import { useHistoryPopover } from './HistoryPopover';

interface StatValueProps {
  value: string;
  increase?: IncreaseDetails;
  series?: SeriesPoint[];
  format: (value: number) => string;
  /** What the value describes, used for the history button and popover title. */
  label: string;
  className?: string;
}

const POPOVER_WIDTH = 320;
const VIEWPORT_MARGIN = 16;
const GAP = 6;

/** A value with its increase since the previous day. Opens the history once there are two days of data. */
export default function StatValue({ value, increase, series, format, label, className = '' }: StatValueProps) {
  const id = useId();
  const [open, setOpen] = useHistoryPopover(id);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const layout = `inline-flex shrink-0 items-baseline gap-x-2 whitespace-nowrap ${className}`;

  const hasHistory = series !== undefined && series.length > 1;

  const content = (
    <>
      {increase ? (
        <span className="font-sans text-xs font-semibold text-accent [word-spacing:normal]" title={`Since ${increase.since}`}>
          {increase.delta}
        </span>
      ) : null}
      <span
        key={value}
        className={`appear ${hasHistory ? 'underline decoration-border decoration-2 underline-offset-4 transition-colors group-hover/stat:decoration-accent group-aria-expanded/stat:decoration-accent' : ''}`}
      >
        {value}
      </span>
    </>
  );

  if (!hasHistory) return <span className={layout}>{content}</span>;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`${layout} relative z-1 cursor-pointer group/stat after:absolute after:-inset-2`}
      >
        {content}
        <span className="sr-only">, show history for {label}</span>
      </button>
      {open ? (
        <Popover trigger={triggerRef} label={label} onClose={() => setOpen(false)}>
          <div className="text-sm text-muted">{label}</div>
          <div className="mb-3 flex flex-wrap items-baseline gap-x-2">
            <span className="font-pixel text-lg">{value}</span>
            {increase ? (
              <span className="text-accent">
                {increase.delta} since {increase.since}
              </span>
            ) : null}
          </div>
          <HistoryChart series={series} format={format} />
        </Popover>
      ) : null}
    </>
  );
}

function Popover({
  trigger,
  label,
  onClose,
  children,
}: {
  trigger: React.RefObject<HTMLButtonElement | null>;
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0, width: POPOVER_WIDTH });

  useLayoutEffect(() => {
    const place = () => {
      if (!trigger.current || !ref.current) return;
      const anchor = trigger.current.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const width = Math.min(POPOVER_WIDTH, vw - VIEWPORT_MARGIN * 2);
      const left = Math.min(Math.max(anchor.right - width, VIEWPORT_MARGIN), vw - VIEWPORT_MARGIN - width);
      const height = ref.current.offsetHeight;
      const below = anchor.bottom + GAP;
      const above = anchor.top - GAP - height;
      const top = below + height > window.innerHeight && above >= GAP ? above : below;
      setPosition({ top, left, width });
    };

    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [trigger]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !trigger.current?.contains(target)) onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      onClose();
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [trigger, onClose]);

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={`History for ${label}`}
      style={position}
      className="popover fixed z-50 border-t-4 border-accent bg-panel p-4 text-sm shadow-[0_16px_40px_rgb(0_0_0/0.5)]"
    >
      {children}
    </div>,
    document.body,
  );
}
