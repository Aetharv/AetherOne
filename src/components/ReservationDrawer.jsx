import { useEffect, useRef, useState } from 'react';
import BlobButton from './BlobButton';

const FINISH_OPTIONS = [
  {
    value: 0,
    name: 'Carbon Stealth',
    spec: 'Satin-matte polycarbonate · 0.18M / 0.34R',
    swatch: 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]',
  },
  {
    value: 1,
    name: 'Raw Titanium',
    spec: 'Brushed Grade 5 titanium · 0.92M / 0.22R',
    swatch: 'bg-amber-400 shadow-[0_0_8px_#f59e0b]',
  },
];

/**
 * Lightweight glassmorphic slide-over drawer for Batch 01 reservation.
 * Uses the RGB-triplet theme tokens so surface highlights and accents
 * stay synced between Carbon Stealth and Raw Titanium.
 */
export default function ReservationDrawer({
  isOpen,
  onClose,
  activeFinish,
  onSelectFinish,
  reservation,
  onConfirm,
  onRelease,
}) {
  const [engraving, setEngraving] = useState(reservation?.engraving || '');
  const [editing, setEditing] = useState(!reservation);
  const closeBtnRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    setEngraving(reservation?.engraving || '');
    setEditing(!reservation);
    const frame = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const finishMeta = FINISH_OPTIONS[activeFinish === 1 ? 1 : 0];
  const cleanEngraving = engraving.trim().toUpperCase();

  const handleSubmit = (event) => {
    event.preventDefault();
    onConfirm({
      code: reservation?.code || '#A1-0482',
      finish: activeFinish === 1 ? 1 : 0,
      engraving: cleanEngraving,
    });
    setEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reservation-drawer-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close reservation drawer"
        onClick={onClose}
        className="absolute inset-0 bg-[#04060a]/72 backdrop-blur-sm transition-opacity duration-300"
      />

      {/* Slide-over glassmorphic panel */}
      <div
        className="relative z-10 flex h-full w-full max-w-md flex-col p-3 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="studio-card-shell flex h-full flex-col rounded-[1.5rem] p-1.5 shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
          <div className="studio-card-core flex h-full flex-col overflow-y-auto overscroll-contain rounded-[calc(1.5rem-0.375rem)] p-5 sm:p-6">
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2 font-mono-spec text-[11px] text-[#94A3B8]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: reservation
                        ? 'rgb(var(--emerald-rgb))'
                        : 'rgb(var(--accent-rgb))',
                    }}
                  />
                  <span>
                    {reservation
                      ? `Allocated · ${reservation.code}`
                      : 'Batch 01 / Build Reservation'}
                  </span>
                </div>
                <h2
                  id="reservation-drawer-title"
                  className="mt-1.5 font-display text-xl font-semibold tracking-[-0.025em] text-[#F8FAFC]"
                >
                  Aether One
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono-spec text-base font-medium text-[#F8FAFC] tabular-nums">
                  $390
                </span>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/14 bg-white/[0.04] text-[#94A3B8] transition-colors hover:border-white/30 hover:text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-rgb))]"
                >
                  <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                    <path
                      d="M4 4L12 12M12 4L4 12"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {/* Form or Confirmed Receipt */}
            {!editing && reservation ? (
              <div className="flex flex-1 flex-col justify-between pt-5">
                <div className="space-y-4">
                  <div
                    className="rounded-xl border p-4"
                    style={{
                      borderColor: 'rgb(var(--emerald-rgb) / 0.35)',
                      backgroundColor: 'rgb(var(--emerald-rgb) / 0.08)',
                    }}
                  >
                    <div className="flex items-center justify-between font-mono-spec text-[11px]">
                      <span className="text-[#2ED39A]">Slot Confirmed</span>
                      <span className="text-[#F8FAFC] tabular-nums">{reservation.code}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                      Simulated allocation locked for Batch 01 acoustic calibration and surface finishing.
                    </p>
                  </div>

                  <dl className="divide-y divide-white/10 border-y border-white/12 font-mono-spec text-xs">
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-[11px] text-[#94A3B8]">Housing finish</dt>
                      <dd className="flex items-center gap-2 font-medium text-[#F8FAFC]">
                        <span className={`h-2 w-2 rounded-full ${finishMeta.swatch}`} />
                        <span>{finishMeta.name}</span>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-[11px] text-[#94A3B8]">Laser engraving</dt>
                      <dd className="font-medium text-[#F8FAFC] tracking-[0.14em]">
                        {reservation.engraving || 'NONE'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-[11px] text-[#94A3B8]">Estimated dispatch</dt>
                      <dd className="font-medium text-[#F8FAFC]">Batch 01 · 14 days</dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 flex flex-col gap-2.5 border-t border-white/10 pt-5">
                  <BlobButton
                    variant="reserved"
                    onClick={onClose}
                    className="w-full justify-center py-2.5 text-xs font-semibold tracking-[-0.01em]"
                  >
                    Done
                  </BlobButton>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="flex-1 rounded-full border border-white/14 bg-white/[0.03] py-2 font-mono-spec text-[11px] text-[#CBD5E1] transition-colors hover:border-white/30 hover:text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-rgb))]"
                    >
                      Modify spec
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRelease();
                        setEditing(true);
                      }}
                      className="flex-1 rounded-full border border-white/14 bg-white/[0.03] py-2 font-mono-spec text-[11px] text-[#94A3B8] transition-colors hover:border-white/30 hover:text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-rgb))]"
                    >
                      Release slot
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-1 flex-col justify-between pt-5">
                <div className="space-y-5">
                  {/* Finish Selection */}
                  <div>
                    <div className="mb-2.5 flex items-center justify-between font-mono-spec text-[11px]">
                      <span className="text-[#CBD5E1]">01 · Housing Finish</span>
                      <span style={{ color: 'rgb(var(--accent-rgb))' }}>{finishMeta.name}</span>
                    </div>
                    <div className="grid gap-2.5">
                      {FINISH_OPTIONS.map((fin) => {
                        const selected = activeFinish === fin.value;
                        return (
                          <button
                            key={fin.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={(e) => onSelectFinish(fin.value, e)}
                            className="flex items-center justify-between rounded-xl border p-3.5 text-left transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-rgb))]"
                            style={{
                              borderColor: selected
                                ? 'rgb(var(--accent-rgb) / 0.6)'
                                : 'rgb(var(--border-rgb) / 0.12)',
                              backgroundColor: selected
                                ? 'rgb(var(--accent-rgb) / 0.08)'
                                : 'rgb(var(--surface-shell-rgb) / 0.025)',
                            }}
                          >
                            <div>
                              <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
                                <span className={`h-2 w-2 rounded-full ${fin.swatch}`} />
                                <span>{fin.name}</span>
                              </div>
                              <div className="mt-1 font-mono-spec text-[10px] text-[#94A3B8]">
                                {fin.spec}
                              </div>
                            </div>
                            <span
                              className="h-4 w-4 rounded-full border transition-all"
                              style={{
                                borderColor: selected
                                  ? 'rgb(var(--accent-rgb))'
                                  : 'rgb(var(--border-rgb) / 0.25)',
                                backgroundColor: selected
                                  ? 'rgb(var(--accent-rgb))'
                                  : 'transparent',
                                boxShadow: selected
                                  ? 'inset 0 0 0 3px rgb(var(--surface-core-rgb))'
                                  : 'none',
                              }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional Laser Engraving */}
                  <div>
                    <div className="mb-2 flex items-center justify-between font-mono-spec text-[11px]">
                      <label htmlFor="engraving-input" className="text-[#CBD5E1]">
                        02 · Laser Engraving (Optional)
                      </label>
                      <span className="text-[#94A3B8] tabular-nums">
                        {engraving.length}/4
                      </span>
                    </div>
                    <input
                      id="engraving-input"
                      type="text"
                      maxLength={4}
                      value={engraving}
                      onChange={(e) =>
                        setEngraving(e.target.value.replace(/[^a-zA-Z0-9.-]/g, '').toUpperCase())
                      }
                      placeholder="AETH"
                      autoComplete="off"
                      className="w-full rounded-xl border border-white/14 bg-white/[0.04] px-3.5 py-2.5 font-mono-spec text-sm tracking-[0.22em] text-[#F8FAFC] placeholder:text-white/20 focus:border-[rgb(var(--accent-rgb))] focus:outline-none"
                    />
                    <div className="mt-2 flex items-center justify-between rounded-lg border border-white/8 bg-black/25 px-3 py-2 font-mono-spec text-[10px] text-[#94A3B8]">
                      <span>STEM DATUM MARK</span>
                      <span className="tracking-[0.16em] text-[#F8FAFC]">
                        {cleanEngraving ? `AETHER // ${cleanEngraving}` : 'CLEAN UNMARKED'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer CTA */}
                <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5">
                  <BlobButton
                    type="submit"
                    variant="solid"
                    className="w-full justify-between py-2 pl-5 pr-2 text-xs font-semibold tracking-[-0.01em] shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
                  >
                    <span>Confirm Batch 01 · $390</span>
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#05070A]/10 text-[#05070A]"
                    >
                      <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                        <path
                          d="M3.5 8.5L6.5 11.5L12.5 4.5"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </BlobButton>
                  <p className="text-center font-mono-spec text-[10px] text-[#94A3B8]">
                    Simulated reservation · Press Esc or click outside to close
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
