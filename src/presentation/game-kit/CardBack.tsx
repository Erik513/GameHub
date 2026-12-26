import { useId } from "react";

/* The colors of the card itself; they do not follow the theme, a printed card does not either. */
const paper = "#f8f4ea";
const ink = "#f8f4ea";
const ground = "#17181c";

/*
 * The card is drawn in a space of 200 x 280 (5:7), its middle at 100/140, and only ever scaled as a whole. It stands
 * upright everywhere, like a real playing card, and is never stretched or laid on its side.
 */
/** One corner is drawn; these turn it into the other three. */
const corners = [
  undefined,
  "matrix(-1 0 0 1 200 0)",
  "matrix(1 0 0 -1 0 280)",
  "matrix(-1 0 0 -1 200 280)",
] as const;

const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Dot({ x, y, r }: { readonly x: number; readonly y: number; readonly r: number }) {
  return <circle cx={x} cy={y} fill={ink} r={r} />;
}

/** A leaf from (x, y), pointing in the direction of the angle, with a midrib. */
function Leaf({
  x,
  y,
  angle,
  length: l,
  width: w,
  bend = 0.35,
}: {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly length: number;
  readonly width: number;
  readonly bend?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path
        d={`M0 0C${l * 0.2} ${-w} ${l * 0.7} ${-w} ${l} ${w * bend}C${l * 0.65} ${w * 0.45} ${l * 0.3} ${w * 0.7} 0 0Z`}
        fill={ink}
      />
      <path
        {...line}
        d={`M${l * 0.1} 0Q${l * 0.5} ${-w * 0.3} ${l * 0.82} ${w * bend * 0.6}`}
        stroke={ground}
        strokeWidth={0.7}
      />
    </g>
  );
}

/** The big curl of a corner: it winds inwards and ends in a dot. */
function curlPath() {
  const steps = 90;
  const points = Array.from({ length: steps + 1 }, (_, step) => {
    const t = step / steps;
    const angle = (250 * Math.PI) / 180 - t * 1.7 * Math.PI * 2;
    const radius = 17 * (1 - 0.8 * t);
    return [40 + radius * Math.cos(angle), 46 + radius * Math.sin(angle)] as const;
  });
  const [endX, endY] = points[steps]!;
  return {
    d: `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}`,
    endX,
    endY,
  };
}
const curl = curlPath();

function Corner() {
  return (
    <>
      <path
        {...line}
        d="M20 128C20 70 24 40 44 28C60 18 82 20 100 30"
        stroke={ink}
        strokeWidth={2.6}
      />
      <path {...line} d={curl.d} stroke={ink} strokeWidth={2.4} />
      <Dot x={curl.endX} y={curl.endY} r={2.2} />
      <Leaf x={22} y={118} angle={-78} length={34} width={11} />
      <Leaf x={21} y={92} angle={-42} length={36} width={12} />
      <Leaf x={23} y={70} angle={-8} length={30} width={10} />
      <Leaf x={50} y={25} angle={28} length={34} width={11} bend={-0.35} />
      <Leaf x={70} y={22} angle={-2} length={26} width={9} />
      <Leaf x={52} y={56} angle={62} length={40} width={13} />
      <Leaf x={57} y={46} angle={22} length={32} width={10} bend={-0.35} />
      <Dot x={22} y={22} r={4} />
      <Dot x={31} y={20} r={2} />
      <Dot x={20} y={31} r={2} />
    </>
  );
}

/** One petal of the blossom; each has its own length, width and direction, so that it looks grown. */
function Petal({
  angle,
  length: l,
  width: w,
}: {
  readonly angle: number;
  readonly length: number;
  readonly width: number;
}) {
  return (
    <g transform={`rotate(${angle})`}>
      {/* The thin edge in the ground color keeps petals apart which lie on each other. */}
      <path
        d={`M0 0C${-w * 0.45} ${-l * 0.2} ${-w} ${-l * 0.7} ${-w * 0.55} ${-l * 0.93}Q${-w * 0.25} ${-l * 1.07} ${w * 0.05} ${-l * 0.9}Q${w * 0.4} ${-l * 1.04} ${w * 0.68} ${-l * 0.84}C${w} ${-l * 0.6} ${w * 0.5} ${-l * 0.18} 0 0Z`}
        fill={ink}
        stroke={ground}
        strokeLinejoin="round"
        strokeWidth={1.4}
      />
      <path
        {...line}
        d={`M${-w * 0.1} ${-l * 0.28}Q${-w * 0.22} ${-l * 0.5} ${-w * 0.14} ${-l * 0.68}M${w * 0.12} ${-l * 0.3}Q${w * 0.3} ${-l * 0.46} ${w * 0.26} ${-l * 0.6}`}
        stroke={ground}
        strokeWidth={0.8}
      />
    </g>
  );
}

const stamens = [
  [-7, -8],
  [-2, -11],
  [4, -9],
  [8, -4],
  [1, -6],
] as const;

/** An open blossom seen at a slant, on a short stem with three leaves. */
function Blossom() {
  return (
    <>
      <path {...line} d="M100 146C97 158 90 168 80 176" stroke={ink} strokeWidth={2.2} />
      <Leaf x={95} y={159} angle={18} length={30} width={10} />
      <Leaf x={88} y={169} angle={196} length={25} width={9} bend={-0.35} />
      <Leaf x={110} y={126} angle={322} length={25} width={9} />
      <g transform="translate(101 141) rotate(-14) scale(1.08 .864)">
        <Petal angle={-8} length={31} width={17} />
        <Petal angle={68} length={26} width={15} />
        <Petal angle={-86} length={29} width={16} />
        <Petal angle={146} length={22} width={15} />
        <Petal angle={218} length={25} width={17} />
        <ellipse cx={1} cy={0} fill={ground} rx={6} ry={5} />
        {stamens.map(([x, y]) => (
          <g key={x}>
            <path {...line} d={`M1 0Q${x * 0.3} ${y * 0.8} ${x} ${y}`} stroke={ink} />
            <Dot x={x} y={y} r={1.7} />
          </g>
        ))}
      </g>
    </>
  );
}

/** A rectangle with the same distance to all four edges of the card. */
function inset(distance: number) {
  return { x: distance, y: distance, width: 200 - 2 * distance, height: 280 - 2 * distance };
}

/**
 * The back of a playing card, for every card game. It is as large as its parent allows and stands upright in the
 * middle of it, on a phone and on a PC. It is only a picture and hidden from screen readers.
 */
export function CardBack({ className }: { readonly className?: string | undefined }) {
  // Several backs can be on screen at once, so each has its own pattern.
  const dots = `card-back-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <svg
      aria-hidden="true"
      className={className}
      focusable="false"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      style={{ display: "block" }}
      viewBox="0 0 200 280"
      width="100%"
    >
      <defs>
        <pattern height={7.5} id={dots} patternUnits="userSpaceOnUse" width={7.5}>
          <circle cx={3.75} cy={3.75} fill={ink} opacity={0.4} r={0.85} />
        </pattern>
      </defs>
      <rect fill={paper} height={280} rx={12} width={200} />
      <rect {...inset(7)} fill={ground} rx={8} />
      <rect {...inset(9.5)} fill="none" rx={6.5} stroke={ink} strokeWidth={1.5} />
      <rect {...inset(12.5)} fill="none" rx={5} stroke={ink} strokeWidth={0.6} />
      <rect {...inset(14)} fill={`url(#${dots})`} rx={4} />
      {corners.map((mirror, index) => (
        <g data-corner key={index} transform={mirror}>
          <Corner />
        </g>
      ))}
      {/* The blossom is not mirrored. */}
      <Blossom />
    </svg>
  );
}
