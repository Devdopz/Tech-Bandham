/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { chatsApi, likesApi, notificationsApi, profilesApi } from "@/lib/api";
import { getInitials } from "@/lib/format";
import type { Profile } from "@/types";

const pollIntervalMs = 15000;

export const Navbar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isReady, logout, token, user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [pendingIncomingCount, setPendingIncomingCount] = useState(0);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !token || !user?.id) {
      setProfile(null);
      return;
    }

    let ignore = false;

    const loadProfile = async () => {
      try {
        const response = await profilesApi.getAll({ userId: user.id }, token);

        if (!ignore) {
          setProfile(response.profiles[0] ?? null);
        }
      } catch {
        if (!ignore) {
          setProfile(null);
        }
      }
    };

    void loadProfile();

    return () => {
      ignore = true;
    };
  }, [isAuthenticated, token, user?.id]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setPendingIncomingCount(0);
      setUnreadChatCount(0);
      setUnreadNotificationCount(0);
      return;
    }

    let stopped = false;

    const loadCounts = async () => {
      try {
        const [likesResponse, chatsResponse, notificationsResponse] = await Promise.all([
          likesApi.mine(token),
          chatsApi.list(token),
          notificationsApi.list(token),
        ]);

        if (!stopped) {
          setPendingIncomingCount(likesResponse.pendingIncomingCount);
          setUnreadChatCount(chatsResponse.unreadCount);
          setUnreadNotificationCount(notificationsResponse.unreadCount);
        }
      } catch {
        if (!stopped) {
          setPendingIncomingCount(0);
          setUnreadChatCount(0);
          setUnreadNotificationCount(0);
        }
      }
    };

    void loadCounts();
    const intervalId = window.setInterval(() => {
      void loadCounts();
    }, pollIntervalMs);

    return () => {
      stopped = true;
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated, token]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const profileLabel = profile?.name || user?.email?.split("@")[0] || "Profile";
  const profileInitials = getInitials(profileLabel);
  const notificationBadgeCount = Math.max(pendingIncomingCount, unreadNotificationCount);
  const navigation = [
    { href: "/", label: "Browse" },
    { href: "/notifications", label: "Notifications", badge: notificationBadgeCount },
    { href: "/chat", label: "Chats", badge: unreadChatCount },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-brand-border/80 bg-white/92 shadow-sm backdrop-blur-md">
      <div className="mx-auto w-full max-w-[1180px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 py-4 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center">
          <div className="flex items-center justify-between gap-4 md:justify-self-start">
            <Link href="/" className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-primary text-sm font-bold text-white shadow-sm">
                TB
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-wide text-brand-text">
                  TechBandham
                </p>
                <p className="truncate text-xs text-brand-muted">Tech matrimony, kept simple</p>
              </div>
            </Link>

          </div>

          <nav className="hidden items-center justify-center gap-2 md:flex">
            {navigation.map((item) => {
              const isActive =
                pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-brand-highlight text-brand-primary"
                      : "text-brand-muted hover:bg-white hover:text-brand-text"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span>{item.label}</span>
                    {item.badge && item.badge > 0 ? (
                      <span className="rounded-full bg-brand-primary px-2 py-0.5 text-xs font-semibold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-between gap-3 md:justify-self-end">
            {isReady && isAuthenticated ? (
              <>
                <Link
                  href="/profile"
                  className="flex items-center gap-3 rounded-full border border-brand-border bg-white px-2 py-2 transition hover:border-brand-primary hover:bg-brand-highlight"
                  aria-label="Open profile page"
                >
                  {profile?.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profileLabel}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-highlight text-sm font-semibold text-brand-primary">
                      {profileInitials}
                    </div>
                  )}
                  <div className="hidden pr-2 text-left sm:block">
                    <p className="text-sm font-medium text-brand-text">{profileLabel}</p>
                    <p className="text-xs text-brand-muted">Profile</p>
                  </div>
                </Link>
                <button type="button" onClick={handleLogout} className="button-secondary px-4 py-2">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="button-secondary px-4 py-2">
                  Login
                </Link>
                <Link href="/signup" className="button-primary px-4 py-2">
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>

        <nav className="flex gap-2 border-t border-brand-border/70 pb-3 pt-3 md:hidden">
          {navigation.map((item) => {
            const isActive =
              pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 rounded-full px-4 py-2 text-center text-sm font-medium transition ${
                  isActive
                    ? "bg-brand-highlight text-brand-primary"
                    : "bg-white text-brand-muted hover:text-brand-text"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span className="rounded-full bg-brand-primary px-2 py-0.5 text-xs font-semibold text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
