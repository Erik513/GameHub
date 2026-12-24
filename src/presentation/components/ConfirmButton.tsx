import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./Button";
import { monotonicNow } from "../monotonicClock";

interface ConfirmButtonProps {
  /** Accessible name and announcement while the button waits for the second press. */
  armedLabel: string;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  /** Presses right after arming are ignored so a double tap cannot confirm by accident. */
  guardMs?: number;
  idleLabel: string;
  /** Look of the button before it is armed; "danger" shows it red from the start. */
  idleVariant?: "secondary" | "danger";
  onConfirm: () => void;
  timeoutMs?: number;
}

/**
 * Two-step confirmation without a dialog: the first press turns the button red for a few seconds,
 * a second press within that time confirms the action. What the button shows stays the same, so nothing moves.
 */
export function ConfirmButton({
  armedLabel,
  children,
  className = "",
  disabled = false,
  guardMs = 400,
  idleLabel,
  idleVariant = "secondary",
  onConfirm,
  timeoutMs = 3000,
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);
  const armedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleClick() {
    if (!armed) {
      armedAt.current = monotonicNow();
      setArmed(true);
      timer.current = setTimeout(() => setArmed(false), timeoutMs);
      return;
    }
    if (monotonicNow() - armedAt.current < guardMs) return;
    clearTimeout(timer.current);
    setArmed(false);
    onConfirm();
  }

  return (
    <>
      <Button
        aria-label={armed && !disabled ? armedLabel : idleLabel}
        className={`confirm-button ${className}`.trim()}
        data-armed={armed && !disabled}
        disabled={disabled}
        title={armed && !disabled ? armedLabel : idleLabel}
        variant={armed && !disabled ? "danger" : idleVariant}
        onClick={handleClick}
      >
        {children}
      </Button>
      <span className="visually-hidden" role="status">
        {armed ? armedLabel : ""}
      </span>
    </>
  );
}
