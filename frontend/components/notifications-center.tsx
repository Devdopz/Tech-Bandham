"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ApiError, likesApi, notificationsApi } from "@/lib/api";
import { formatDate, formatDateTime, getInitials } from "@/lib/format";
import type { LikeRecord, NotificationItem } from "@/types";

const pollIntervalMs = 15000;

export const NotificationsCenter = () => {
  const { isAuthenticated, isReady, token } = useAuth();
  const [incoming, setIncoming] = useState<LikeRecord[]>([]);
  const [matches, setMatches] = useState<LikeRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [outgoing, setOutgoing] = useState<LikeRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingRead, setIsMarkingRead] = useState(false);
  const [activeInterestId, setActiveInterestId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = async (showLoader: boolean) => {
    if (!token) {
      setIncoming([]);
      setMatches([]);
      setNotifications([]);
      setOutgoing([]);
      setUnreadCount(0);
      setIsLoading(false);
      return;
    }

    if (showLoader) {
      setIsLoading(true);
    }

    try {
      const [likesResponse, notificationsResponse] = await Promise.all([
        likesApi.mine(token),
        notificationsApi.list(token),
      ]);

      setIncoming(likesResponse.incoming.filter((interest) => interest.status === "pending"));
      setMatches(likesResponse.matches);
      setNotifications(notificationsResponse.notifications);
      setOutgoing(likesResponse.outgoing.filter((interest) => interest.status === "pending"));
      setUnreadCount(notificationsResponse.unreadCount);
      setError("");
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Unable to load your notifications right now"
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    let stopped = false;

    const loadOnce = async (showLoader: boolean) => {
      if (!stopped) {
        await loadData(showLoader);
      }
    };

    void loadOnce(true);
    const intervalId = window.setInterval(() => {
      void loadOnce(false);
    }, pollIntervalMs);

    return () => {
      stopped = true;
      window.clearInterval(intervalId);
    };
  }, [token]);

  const handleRespond = async (interestId: string, action: "accept" | "reject") => {
    if (!token) {
      return;
    }

    setActiveInterestId(interestId);
    setError("");
    setNotice("");

    try {
      const response = await likesApi.respond(interestId, action, token);
      setNotice(response.message);
      await loadData(false);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Unable to update this interest right now"
      );
    } finally {
      setActiveInterestId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (!token || unreadCount === 0) {
      return;
    }

    setIsMarkingRead(true);
    setError("");

    try {
      await notificationsApi.markAllRead(token);
      await loadData(false);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Unable to mark notifications as seen right now"
      );
    } finally {
      setIsMarkingRead(false);
    }
  };

  if (!isReady || isLoading) {
    return <div className="shell-card min-h-[520px] animate-pulse bg-brand-canvas/80 p-8" />;
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <section className="shell-card bg-brand-canvas p-8 text-center">
          <h1 className="display-title text-3xl">Login to view notifications</h1>
          <p className="mt-4 text-sm leading-7 text-brand-muted">
            Incoming interests, updates, and chat access are available after you sign in.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/login" className="button-primary">
              Login
            </Link>
            <Link href="/signup" className="button-secondary">
              Sign up
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-caption">Notifications</p>
          <h1 className="display-title mt-2 text-3xl">Interests and updates</h1>
          <p className="mt-2 text-sm leading-7 text-brand-muted">
            Review incoming interests, recent responses, and new chat activity in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="tag-chip">
            {incoming.length} pending request{incoming.length === 1 ? "" : "s"}
          </span>
          <span className="tag-chip">
            {unreadCount} unread update{unreadCount === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={isMarkingRead || unreadCount === 0}
            className="button-secondary"
          >
            {isMarkingRead ? "Saving..." : "Mark all seen"}
          </button>
        </div>
      </section>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </div>
      ) : null}

      <section className="shell-card p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="section-caption">Incoming interests</p>
            <h2 className="mt-2 text-2xl font-semibold text-brand-text">
              Requests waiting for your response
            </h2>
          </div>
          <p className="text-sm text-brand-muted">
            Accept to unlock chat, or reject to close the request.
          </p>
        </div>

        <div className="mt-5 space-y-4">
          {incoming.length > 0 ? (
            incoming.map((interest) => {
              const profile = interest.profile;
              const avatarLabel = profile?.name || "Profile";

              return (
                <article
                  key={interest._id}
                  className="rounded-[22px] border border-brand-border bg-white px-5 py-5 shadow-brand-sm"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-4">
                      {profile?.avatarUrl ? (
                        <img
                          src={profile.avatarUrl}
                          alt={avatarLabel}
                          className="h-14 w-14 rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-highlight text-sm font-semibold text-brand-primary">
                          {getInitials(avatarLabel)}
                        </div>
                      )}

                      <div>
                        <h3 className="text-lg font-semibold text-brand-text">
                          {profile?.name || "TechBandham member"}
                        </h3>
                        <p className="mt-1 text-sm text-brand-muted">
                          {[profile?.role, profile?.district].filter(Boolean).join(" / ") || "Profile details"}
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.16em] text-brand-muted">
                          Sent on {formatDate(interest.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:w-[240px]">
                      {profile?._id ? (
                        <Link href={`/profiles/${profile._id}`} className="button-secondary w-full">
                          View profile
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => handleRespond(interest._id, "accept")}
                        disabled={activeInterestId === interest._id}
                        className="button-primary w-full"
                      >
                        {activeInterestId === interest._id ? "Saving..." : "Accept interest"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRespond(interest._id, "reject")}
                        disabled={activeInterestId === interest._id}
                        className="button-secondary w-full"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-brand-border bg-brand-canvas/70 px-5 py-6 text-sm text-brand-muted">
              No pending interests right now.
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="shell-card p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-caption">Recent updates</p>
              <h2 className="mt-2 text-2xl font-semibold text-brand-text">Latest activity</h2>
            </div>
            <p className="text-sm text-brand-muted">New interests, responses, and chat updates.</p>
          </div>

          <div className="mt-5 space-y-4">
            {notifications.length > 0 ? (
              notifications.map((notification) => {
                const profile = notification.profile;
                const linkHref = notification.conversationId
                  ? `/chat/${notification.conversationId}`
                  : profile?._id
                    ? `/profiles/${profile._id}`
                    : "/notifications";

                return (
                  <article
                    key={notification._id}
                    className={`rounded-[22px] border px-5 py-5 shadow-brand-sm ${
                      notification.readAt
                        ? "border-brand-border bg-white"
                        : "border-brand-primary/20 bg-brand-highlight/40"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      {profile?.avatarUrl ? (
                        <img
                          src={profile.avatarUrl}
                          alt={profile.name}
                          className="h-12 w-12 rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-sm font-semibold text-brand-primary">
                          {getInitials(profile?.name || notification.title)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h3 className="text-base font-semibold text-brand-text">
                              {notification.title}
                            </h3>
                            <p className="mt-1 text-sm leading-7 text-brand-muted">
                              {notification.message}
                            </p>
                          </div>
                          <p className="text-xs uppercase tracking-[0.16em] text-brand-muted">
                            {formatDateTime(notification.createdAt)}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <Link href={linkHref} className="button-secondary">
                            {notification.conversationId ? "Open chat" : "Open profile"}
                          </Link>
                          {profile?.name ? <span className="tag-chip">{profile.name}</span> : null}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-brand-border bg-brand-canvas/70 px-5 py-6 text-sm text-brand-muted">
                No updates yet. When people send interest or respond, they will appear here.
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="shell-card p-6">
            <p className="section-caption">Matches</p>
            <h2 className="mt-2 text-2xl font-semibold text-brand-text">Ready to chat</h2>
            <div className="mt-5 space-y-3">
              {matches.length > 0 ? (
                matches.map((match) => (
                  <div
                    key={match._id}
                    className="rounded-2xl border border-brand-border bg-white px-4 py-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-brand-text">
                          {match.profile?.name || "Matched profile"}
                        </p>
                        <p className="mt-1 text-sm text-brand-muted">
                          {[match.profile?.role, match.profile?.district].filter(Boolean).join(" / ") || "Connection ready"}
                        </p>
                      </div>
                      {match.conversationId ? (
                        <Link href={`/chat/${match.conversationId}`} className="button-primary">
                          Chat
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm leading-7 text-brand-muted">
                  Accepted interests will appear here and open a chat.
                </p>
              )}
            </div>
          </section>

          <section className="shell-card p-6">
            <p className="section-caption">Sent interests</p>
            <h2 className="mt-2 text-2xl font-semibold text-brand-text">Waiting on a response</h2>
            <div className="mt-5 space-y-3">
              {outgoing.length > 0 ? (
                outgoing.map((interest) => (
                  <div
                    key={interest._id}
                    className="rounded-2xl border border-brand-border bg-white px-4 py-4"
                  >
                    <p className="text-sm font-semibold text-brand-text">
                      {interest.profile?.name || "Profile"}
                    </p>
                    <p className="mt-1 text-sm text-brand-muted">
                      Sent on {formatDate(interest.createdAt)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm leading-7 text-brand-muted">
                  Interests you send will appear here until the other person responds.
                </p>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
