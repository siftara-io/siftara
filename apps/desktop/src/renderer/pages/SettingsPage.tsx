import type { MarkReadSettings } from "@shared/window-api.ts";
import { MarkReadChoice } from "@/features/settings/MarkReadChoice.tsx";

interface Props {
  markRead: MarkReadSettings;
  onSaveMarkRead: (settings: MarkReadSettings) => Promise<void>;
}

export function SettingsPage({ markRead, onSaveMarkRead }: Props) {
  return (
    <>
      <header>
        <h2>Settings</h2>
      </header>
      <MarkReadChoice settings={markRead} onSave={onSaveMarkRead} />
    </>
  );
}
