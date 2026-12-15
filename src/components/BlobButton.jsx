import { useRef } from 'react';

/**
 * Pill CTA button whose hover fill expands radially as an organic blob from
 * the exact pointer entry coordinate (or center on keyboard focus).
 */
export default function BlobButton({
  children,
  onClick,
  variant = 'solid',
  className = '',
  type = 'button',
  disabled = false,
  ...rest
}) {
  const buttonRef = useRef(null);
  const blobRef = useRef(null);

  const growFromPoint = (x, y, width, height) => {
    const el = buttonRef.current;
    const blob = blobRef.current;
    if (!el || !blob) return;
    const farthest = Math.max(
      Math.hypot(x, y),
      Math.hypot(width - x, y),
      Math.hypot(x, height - y),
      Math.hypot(width - x, height - y)
    );
    blob.style.setProperty('--bx', `${x.toFixed(1)}px`);
    blob.style.setProperty('--by', `${y.toFixed(1)}px`);
    blob.style.setProperty('--bs', `${Math.ceil((farthest * 2) / 28) + 2}`);
    el.classList.add('is-on');
  };

  const handlePointerEnter = (event) => {
    const el = buttonRef.current;
    if (!el || disabled) return;
    const rect = el.getBoundingClientRect();
    growFromPoint(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
  };

  const handleFocus = (event) => {
    // Only grow from center for keyboard focus-visible, avoiding double trigger on click
    if (!event.currentTarget.matches(':focus-visible') || disabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    growFromPoint(rect.width / 2, rect.height / 2, rect.width, rect.height);
  };

  const shrink = () => {
    buttonRef.current?.classList.remove('is-on');
  };

  return (
    <button
      ref={buttonRef}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={shrink}
      onPointerDown={shrink}
      onFocus={handleFocus}
      onBlur={shrink}
      className={`bbtn bbtn--${variant} focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-rgb))] ${className}`}
      {...rest}
    >
      <span ref={blobRef} className="bbtn__blob" aria-hidden="true" />
      <span className="bbtn__label">{children}</span>
    </button>
  );
}
