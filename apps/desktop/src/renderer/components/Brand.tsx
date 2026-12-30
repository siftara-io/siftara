import { PRODUCT_NAME } from "@siftara/core";
import "./brand.css";

/** The same sieve as in the menu bar, with the last bar in gold. */
export function Brand() {
  return (
    <h1 className="brand">
      <svg viewBox="0 0 18 18" aria-hidden="true">
        <rect x="1" y="3" width="16" height="3" rx="1.5" />
        <rect x="4" y="8" width="10" height="3" rx="1.5" />
        <rect className="gold" x="7" y="13" width="4" height="3" rx="1.5" />
      </svg>
      {PRODUCT_NAME}
    </h1>
  );
}
