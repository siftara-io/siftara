import type { ReactNode } from "react";
import type { ConnectionState, Inbox } from "@shared/window-api.ts";
import { Brand } from "@/components/Brand.tsx";
import { ThemeChoice } from "@/styles/theme/ThemeChoice.tsx";
import {
  messageViews,
  sectionOf,
  viewText,
  type View,
} from "@/features/inbox/views.ts";

interface Props {
  inbox: Inbox;
  status: ConnectionState["status"];
  view: View;
  onView: (view: View) => void;
}

export function Sidebar({ inbox, status, view, onView }: Props) {
  const link = (target: View, content: ReactNode) => (
    <button
      type="button"
      className="nav-item"
      aria-current={target === view ? "page" : undefined}
      onClick={() => {
        onView(target);
      }}
    >
      {content}
    </button>
  );
  return (
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Messages">
        <ul>
          {messageViews.map((target) => (
            <li key={target}>
              {link(
                target,
                <>
                  <span className={`dot ${target}`} />
                  <span>{viewText[target].title}</span>
                  <span className="count">
                    {sectionOf(inbox, target).total}
                  </span>
                </>,
              )}
            </li>
          ))}
          <li className="apart">
            {link("profile", <span>What matters to you</span>)}
          </li>
          <li>{link("settings", <span>Settings</span>)}</li>
        </ul>
      </nav>
      <footer>
        <p role="status" className={`connection ${status}`}>
          {statusText[status]}
        </p>
        <ThemeChoice />
      </footer>
    </aside>
  );
}

const statusText: Record<ConnectionState["status"], string> = {
  off: "Not linked",
  connecting: "Connecting to WhatsApp…",
  connected: "Connected to WhatsApp",
  "needs-linking": "Not linked",
  locked: "Session locked",
  disconnected: "Disconnected",
  failed: "Not collecting",
};
