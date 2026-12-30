import type { ReactNode } from "react";
import "./bottom-bar.css";

/** Keeps what it holds in sight at the bottom of a long list, one above the other. */
export function BottomBar({ children }: { children: ReactNode }) {
  return <div className="bottom-bar">{children}</div>;
}
