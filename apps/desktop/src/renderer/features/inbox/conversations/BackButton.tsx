import { useEffect, useRef } from "react";

interface Props {
  /** The name of the list to return to. */
  to: string;
  onBack: () => void;
}

/** Takes the focus, which also brings the top of the chat that was just opened into sight. */
export function BackButton({ to, onBack }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current?.focus();
  }, []);
  return (
    <button ref={button} type="button" className="link back" onClick={onBack}>
      ‹ {to}
    </button>
  );
}
