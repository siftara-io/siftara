import type { BlockedPerson, MarkReadSettings } from "@shared/window-api.ts";
import { BlockedPeople } from "@/features/settings/BlockedPeople.tsx";
import { MarkReadChoice } from "@/features/settings/MarkReadChoice.tsx";

interface Props {
  blocked: readonly BlockedPerson[];
  onUnblock: (id: number) => Promise<void>;
  markRead: MarkReadSettings;
  onSaveMarkRead: (settings: MarkReadSettings) => Promise<void>;
}

export function SettingsPage({
  blocked,
  onUnblock,
  markRead,
  onSaveMarkRead,
}: Props) {
  return (
    <>
      <header>
        <h2>Settings</h2>
      </header>
      <MarkReadChoice settings={markRead} onSave={onSaveMarkRead} />
      <BlockedPeople people={blocked} onUnblock={onUnblock} />
    </>
  );
}
