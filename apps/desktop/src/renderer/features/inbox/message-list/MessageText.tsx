import { useState } from "react";

/** Longer messages, such as adverts, start folded. */
const LONG_TEXT = 420;

export function MessageText({ text }: { text: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const isLong = text.length > LONG_TEXT;
  return (
    <>
      <p className={isLong && !isOpen ? "text folded" : "text"}>{text}</p>
      {isLong && (
        <button
          type="button"
          className="link"
          aria-expanded={isOpen}
          onClick={() => {
            setIsOpen(!isOpen);
          }}
        >
          {isOpen ? "Show less" : "Show all"}
        </button>
      )}
    </>
  );
}
