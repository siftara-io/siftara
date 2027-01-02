import { useState } from "react";
import "./block-person.css";

interface Props {
  name: string;
  onBlock: () => Promise<void>;
}

/** Asks first, because it hides every message of this person at once. */
export function BlockPerson({ name, onBlock }: Props) {
  const [step, setStep] = useState<"offer" | "ask" | "failed">("offer");
  if (step === "offer")
    return (
      <button
        type="button"
        className="link"
        aria-label={`Block ${name}`}
        onClick={() => {
          setStep("ask");
        }}
      >
        Block
      </button>
    );
  return (
    <div role="alert" className="block-person">
      <p>
        {step === "failed"
          ? "This could not be saved. Try again?"
          : `Hide everything from ${name}, in private and in groups? This is only in Siftara, and you can unblock them in Settings.`}
      </p>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          onBlock().catch(() => {
            setStep("failed");
          });
        }}
      >
        Block
      </button>
      <button
        type="button"
        className="link"
        onClick={() => {
          setStep("offer");
        }}
      >
        Cancel
      </button>
    </div>
  );
}
