import { ProfileForm } from "@/features/profile/ProfileForm.tsx";
import type { UserProfile } from "@shared/window-api.ts";

interface Props {
  profile: UserProfile | null;
  onSave: (profile: UserProfile) => Promise<void>;
}

export function ProfilePage({ profile, onSave }: Props) {
  return (
    <>
      <header>
        <h2>What matters to you?</h2>
        <p>
          Siftara uses this to choose which group messages to show. It stays on
          this Mac.
        </p>
      </header>
      <ProfileForm profile={profile} onSave={onSave} />
    </>
  );
}
