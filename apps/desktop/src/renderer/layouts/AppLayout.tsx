import type { ReactNode } from "react";
import type { View } from "@/features/inbox/views.ts";
import type { ConnectionState, Inbox } from "@shared/window-api.ts";
import { Sidebar } from "./Sidebar.tsx";
import "./layout.css";

interface Props {
  inbox: Inbox;
  status: ConnectionState["status"];
  view: View;
  /** Changes with every choice in the menu, even of the same view. */
  visit: number;
  onView: (view: View) => void;
  children: ReactNode;
}

export function AppLayout({ view, visit, children, ...sidebar }: Props) {
  return (
    <div className="app">
      <Sidebar view={view} {...sidebar} />
      {/* A new element for each visit, so that it starts at the top and with no chat open. */}
      <main key={`${view} ${String(visit)}`} className="panel">
        {children}
      </main>
    </div>
  );
}
