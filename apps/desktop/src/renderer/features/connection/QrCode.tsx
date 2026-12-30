import { encode } from "uqr";

const MARGIN = 4;

/** Drawn as shapes in the page, so the code never leaves it and no image is loaded. */
export function QrCode({ value }: { value: string }) {
  const { data, size } = encode(value, { border: MARGIN });
  const squares = data.flatMap((row, y) =>
    row.flatMap((dark, x) =>
      dark ? `M${String(x)} ${String(y)}h1v1h-1z` : [],
    ),
  );
  return (
    <svg
      className="qr-code"
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      role="img"
      aria-label="QR code to scan with WhatsApp"
      shapeRendering="crispEdges"
    >
      <path d={squares.join("")} />
    </svg>
  );
}
