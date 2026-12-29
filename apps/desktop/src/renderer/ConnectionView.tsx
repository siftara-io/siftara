import type { ConnectionState } from "../shared/window-api.ts";
import { QrCode } from "./QrCode.tsx";

interface Props {
  connection: ConnectionState;
  onConnect: () => void;
}

export function ConnectionView({ connection, onConnect }: Props) {
  const { status, linkCode } = connection;
  switch (status) {
    case "off":
      return <Introduction onConnect={onConnect} />;
    case "connecting":
      return <p role="status">Connecting to WhatsApp…</p>;
    case "connected":
      return (
        <p role="status">
          Connected. New messages are saved on this Mac and stay unread on your
          phone.
        </p>
      );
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

function Introduction({ onConnect }: Pick<Props, "onConnect">) {
  return (
    <section>
      <p>
        Siftara collects your WhatsApp messages on this Mac without marking them
        as read. It can never send, reply to or delete a message.
      </p>
      <p className="warning">
        <strong>Know the risk first.</strong> Siftara connects in a way WhatsApp
        does not support, and WhatsApp may restrict or ban accounts that do so.
        Try it with a secondary account.
      </p>
      <button type="button" onClick={onConnect}>
        Link WhatsApp
      </button>
    </section>
  );
}

function ScanCode({ code }: { code: string }) {
  return (
    <section>
      <ol>
        <li>Open WhatsApp on your phone.</li>
        <li>
          Go to <strong>Linked devices</strong> and choose{" "}
          <strong>Link a device</strong>.
        </li>
        <li>Scan this code. It changes every so often.</li>
      </ol>
      <p>
        WhatsApp then sends your messages from the last 3 days, which can take a
        few minutes. Older ones are not saved.
      </p>
      <QrCode value={code} />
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
    <section>
      <p role="alert">{text}</p>
      <button type="button" onClick={onAction}>
        {action}
      </button>
    </section>
  );
}
