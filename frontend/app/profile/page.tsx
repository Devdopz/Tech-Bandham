"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { ProfileForm } from "@/components/profile-form";

export default function ProfilePage() {
  const router = useRouter();
  const { isAuthenticated, isReady, logout } = useAuth();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className="space-y-6">
      {isReady && isAuthenticated ? (
        <section className="shell-card flex items-center justify-between gap-4 bg-brand-canvas px-6 py-4">
          <div>
            <p className="section-caption">Account</p>
            <h1 className="mt-2 text-2xl font-semibold text-brand-text">Your profile</h1>
          </div>
          <button type="button" onClick={handleLogout} className="button-secondary px-4 py-2">
            Logout
          </button>
        </section>
      ) : null}

      <ProfileForm />
    </div>
  );
}
