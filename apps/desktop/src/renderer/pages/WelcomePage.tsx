import { Brand } from "@/components/Brand.tsx";
import "./welcome-page.css";

export function WelcomePage({ onConnect }: { onConnect: () => void }) {
  return (
    <main className="welcome">
      <Brand />
      <h2>Keep the messages that matter. Let the rest settle.</h2>
      <p className="lead">
        Your WhatsApp messages are collected and sorted on this Mac, without
        marking them as read. Siftara can never send, reply to or delete a
        message.
      </p>
      <button type="button" className="primary large" onClick={onConnect}>
        Link WhatsApp
      </button>
      <p className="notice">
        <strong>Know the risk first.</strong> Siftara connects in a way WhatsApp
        does not support, and WhatsApp may restrict or ban accounts that do so.
        Try it with a secondary account.
      </p>
    </main>
  );
}
