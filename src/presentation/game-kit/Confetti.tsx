import { useEffect, useState } from "react";

/** One piece of confetti: where it starts, how it falls and how it looks. */
interface Piece {
  readonly color: string;
  readonly delay: number;
  readonly drift: number;
  readonly duration: number;
  readonly left: number;
  readonly size: number;
  readonly spin: number;
}

const colors = [
  "var(--color-accent)",
  "var(--color-success)",
  "var(--color-medium)",
  "var(--color-danger-fill)",
  "var(--color-ink)",
] as const;

/**
 * The shower lasts about seven seconds: the pieces start one after another over two and a half
 * seconds and each one falls for three to four and a half seconds.
 */
const pieceCount = 70;
const maxDelay = 2.5;
const maxDuration = 4.5;
/** A little longer than the longest fall (delay plus duration), then the pieces are removed. */
const lifetimeMs = (maxDelay + maxDuration) * 1000 + 500;

function makePieces(): readonly Piece[] {
  return Array.from({ length: pieceCount }, (_, index) => ({
    color: colors[index % colors.length] ?? colors[0],
    delay: Math.random() * maxDelay,
    drift: (Math.random() - 0.5) * 160,
    duration: 3 + Math.random() * (maxDuration - 3),
    left: Math.random() * 100,
    size: 6 + Math.random() * 6,
    spin: 360 + Math.random() * 720,
  }));
}

function reducedMotion(): boolean {
  return typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
}

/** Keeps the decoration for its short life; nothing at all when the device asks for less motion. */
function useShortLived<T>(make: () => T, lifetime: number): T | undefined {
  const [value, setValue] = useState<T | undefined>(() => (reducedMotion() ? undefined : make()));

  useEffect(() => {
    const timer = window.setTimeout(() => setValue(undefined), lifetime);
    return () => window.clearTimeout(timer);
  }, [lifetime]);

  return value;
}

/**
 * A short shower of confetti over the whole screen, for example when the game is won. It is only
 * decoration: it takes no taps, is hidden from screen readers, disappears by itself and is not shown
 * at all when the device asks for less motion.
 */
export function Confetti() {
  const pieces = useShortLived(makePieces, lifetimeMs);

  if (!pieces) return null;
  return (
    <div aria-hidden="true" className="kit-confetti" data-testid="confetti">
      {pieces.map((piece, index) => (
        <span
          className="kit-confetti__piece"
          key={index}
          style={{
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            background: piece.color,
            height: `${piece.size * 1.6}px`,
            left: `${piece.left}%`,
            width: `${piece.size}px`,
            ["--confetti-drift" as string]: `${piece.drift}px`,
            ["--confetti-spin" as string]: `${piece.spin}deg`,
          }}
        />
      ))}
    </div>
  );
}

/** The burst is over within the lock of the buttons after the explosion. */
const sparkCount = 48;
const maxSparkDelay = 0.7;
const maxSparkDuration = 1.8;
const burstLifetimeMs = (maxSparkDelay + maxSparkDuration) * 1000 + 100;

function makeSparks() {
  return Array.from({ length: sparkCount }, (_, index) => {
    // Spread evenly around the circle, with a little chance so it does not look like a wheel.
    const angle = ((index + Math.random()) / sparkCount) * 2 * Math.PI;
    // Far enough to leave every screen from its middle.
    const distance = 75 + Math.random() * 35;
    return {
      delay: Math.random() * maxSparkDelay,
      duration: 1.1 + Math.random() * (maxSparkDuration - 1.1),
      size: 6 + Math.random() * 6,
      spin: (Math.random() - 0.5) * 1080,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
    };
  });
}

/**
 * Symbols that fly from the middle of the screen to all sides (the word bomb bursts into small
 * bombs when it explodes). Only decoration, like the confetti.
 */
export function Burst({ symbol }: { readonly symbol: string }) {
  const sparks = useShortLived(makeSparks, burstLifetimeMs);

  if (!sparks) return null;
  return (
    <div aria-hidden="true" className="kit-confetti" data-testid="burst">
      {sparks.map((spark, index) => (
        <span
          className="kit-burst__piece"
          key={index}
          style={{
            animationDelay: `${spark.delay}s`,
            animationDuration: `${spark.duration}s`,
            fontSize: `${spark.size * 2.6}px`,
            ["--burst-x" as string]: `${spark.x}vmax`,
            ["--burst-y" as string]: `${spark.y}vmax`,
            ["--burst-spin" as string]: `${spark.spin}deg`,
          }}
        >
          {symbol}
        </span>
      ))}
    </div>
  );
}
