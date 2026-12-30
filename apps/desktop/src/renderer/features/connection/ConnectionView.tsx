import { HISTORY_DAYS } from "@siftara/core";
import type { ConnectionState } from "@shared/window-api.ts";
import { QrCode } from "./QrCode.tsx";
import "./connection.css";

interface Props {
  connection: ConnectionState;
  onConnect: () => void;
}

/** What the user has to do about the connection. Nothing, when it works. */
export function ConnectionView({ connection, onConnect }: Props) {
  const { status, linkCode } = connection;
  switch (status) {
    case "off":
    case "connecting":
    case "connected":
      return null;
    case "needs-linking":
      return linkCode ? (
        <ScanCode code={linkCode} />
      ) : (
        <Problem
          text="WhatsApp is not linked. A code works only for a short time."
          action="Show a new code"
          onAction={onConnect}
        />
      );
    case "locked":
      return (
        <Problem
          text="macOS did not unlock your saved WhatsApp session. Nothing is lost. Try again and allow Siftara to use the Keychain."
          action="Try again"
          onAction={onConnect}
        />
      );
    case "disconnected":
      return (
        <Problem
          text="WhatsApp is disconnected. New messages are not being saved."
          action="Try again"
          onAction={onConnect}
        />
      );
    case "failed":
      return (
        <Problem
          text="Siftara could not start collecting messages."
          action="Try again"
          onAction={onConnect}
        />
      );
  }
}

function ScanCode({ code }: { code: string }) {
  return (
    <section className="scan">
      <QrCode value={code} />
      <div>
        <h2>Link your WhatsApp</h2>
        <ol>
          <li>Open WhatsApp on your phone.</li>
          <li>
            Go to <strong>Linked devices</strong> and choose{" "}
            <strong>Link a device</strong>.
          </li>
          <li>Scan this code. It changes every so often.</li>
        </ol>
        <p className="quiet">
          WhatsApp then sends your messages from the last {HISTORY_DAYS} days,
          which can take a few minutes. Older ones are not saved.
        </p>
      </div>
    </section>
  );
}

interface ProblemProps {
  text: string;
  action: string;
  onAction: () => void;
}

function Problem({ text, action, onAction }: ProblemProps) {
  return (
    <section className="notice problem">
      <p role="alert">{text}</p>
      <button type="button" className="primary" onClick={onAction}>
        {action}
      </button>
    </section>
  );
}
