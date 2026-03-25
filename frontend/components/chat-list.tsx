"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ApiError, chatsApi } from "@/lib/api";
import { formatDateTime, getInitials } from "@/lib/format";
import type { ConversationSummary } from "@/types";

const pollIntervalMs = 12000;

export const ChatList = () => {
  const { isAuthenticated, isReady, token } = useAuth();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadChats = async (showLoader: boolean) => {
    if (!token) {
      setConversations([]);
      setUnreadCount(0);
      setIsLoading(false);
      return;
    }

    if (showLoader) {
      setIsLoading(true);
    }

    try {
      const response = await chatsApi.list(token);
      setConversations(response.conversations);
      setUnreadCount(response.unreadCount);
      setError("");
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError ? caughtError.message : "Unable to load chats right now"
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
        await loadChats(showLoader);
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

  if (!isReady || isLoading) {
    return <div className="shell-card min-h-[420px] animate-pulse bg-brand-canvas/80 p-8" />;
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <section className="shell-card bg-brand-canvas p-8 text-center">
          <h1 className="display-title text-3xl">Login to open your chats</h1>
          <p className="mt-4 text-sm leading-7 text-brand-muted">
            Accepted interests unlock chat, and your conversations will appear here.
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
          <p className="section-caption">Chats</p>
          <h1 className="display-title mt-2 text-3xl">Your conversations</h1>
          <p className="mt-2 text-sm leading-7 text-brand-muted">
            Once an interest is accepted, you can continue the conversation here.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="tag-chip">
            {conversations.length} chat{conversations.length === 1 ? "" : "s"}
          </span>
          <span className="tag-chip">
            {unreadCount} unread message{unreadCount === 1 ? "" : "s"}
          </span>
        </div>
      </section>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {conversations.length > 0 ? (
        <section className="grid gap-4">
          {conversations.map((conversation) => {
            const profile = conversation.profile;
            const label = profile?.name || "Conversation";

            return (
              <article key={conversation._id} className="shell-card p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4">
                    {profile?.avatarUrl ? (
                      <img
                        src={profile.avatarUrl}
                        alt={label}
                        className="h-14 w-14 rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-highlight text-sm font-semibold text-brand-primary">
                        {getInitials(label)}
                      </div>
                    )}

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-brand-text">{label}</h2>
                        {conversation.unreadCount > 0 ? (
                          <span className="eyebrow">{conversation.unreadCount} new</span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-brand-muted">
                        {[profile?.role, profile?.district].filter(Boolean).join(" / ") || "Matched profile"}
                      </p>
                      <p className="mt-3 text-sm leading-7 text-brand-muted">
                        {conversation.lastMessageText || "No messages yet. Say hello to begin."}
                      </p>
                      <p className="mt-2 text-xs uppercase tracking-[0.16em] text-brand-muted">
                        {conversation.lastMessageAt
                          ? `Updated ${formatDateTime(conversation.lastMessageAt)}`
                          : `Opened ${formatDateTime(conversation.createdAt)}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:w-[210px]">
                    <Link href={`/chat/${conversation._id}`} className="button-primary w-full">
                      Open chat
                    </Link>
                    {profile?._id ? (
                      <Link href={`/profiles/${profile._id}`} className="button-secondary w-full">
                        View profile
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="shell-card p-8 text-center">
          <h2 className="text-2xl font-semibold text-brand-text">No chats yet</h2>
          <p className="mt-3 text-sm leading-7 text-brand-muted">
            Chats appear after someone accepts an interest request.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/notifications" className="button-primary">
              Open notifications
            </Link>
            <Link href="/" className="button-secondary">
              Browse profiles
            </Link>
          </div>
        </section>
      )}
    </div>
  );
};
