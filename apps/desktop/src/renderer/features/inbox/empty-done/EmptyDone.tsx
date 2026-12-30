import { useState } from "react";
import { countMessages } from "@/lib/count-messages.ts";
import "./empty-done.css";

interface Props {
  total: number;
  onEmpty: () => Promise<void>;
}

/** Asks first, because the messages cannot be brought back. */
export function EmptyDone({ total, onEmpty }: Props) {
  const [step, setStep] = useState<"offer" | "ask" | "failed">("offer");
  if (step === "offer")
    return (
      <button
        type="button"
        className="secondary"
        onClick={() => {
          setStep("ask");
        }}
      >
        Empty this list
      </button>
    );
  return (
    <div role="alert" className="empty-done">
      <p>
        {step === "failed"
          ? "The list could not be emptied. Try again?"
          : `Erase ${countMessages(total)} from Siftara for good? WhatsApp keeps its own copy.`}
      </p>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          onEmpty().then(
            () => {
              setStep("offer");
            },
            () => {
              setStep("failed");
            },
          );
        }}
      >
        Erase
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
