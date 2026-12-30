import type { ReactNode } from "react";
import type { View } from "@/features/inbox/views.ts";
import type { ConnectionState, Inbox } from "@shared/window-api.ts";
import { Sidebar } from "./Sidebar.tsx";
import "./layout.css";

interface Props {
  inbox: Inbox;
  status: ConnectionState["status"];
  view: View;
  onView: (view: View) => void;
  children: ReactNode;
}

export function AppLayout({ view, children, ...sidebar }: Props) {
  return (
    <div className="app">
      <Sidebar view={view} {...sidebar} />
      {/* A new element for each view, so that it starts at the top. */}
      <main key={view} className="panel">
        {children}
      </main>
    </div>
  );
}
