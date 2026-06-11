import type { JSX } from "react";
import { ProfileForm } from "@/components/profile/ProfileForm";

export default function ProfilePage(): JSX.Element {
  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-3xl px-6 py-8">
        <ProfileForm />
      </div>
    </main>
  );
}
