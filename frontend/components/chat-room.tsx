"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ApiError, chatsApi } from "@/lib/api";
import { formatDateTime, getInitials } from "@/lib/format";
import type { ChatMessage, ConversationSummary } from "@/types";

interface ChatRoomProps {
  conversationId: string;
}

const pollIntervalMs = 5000;

export const ChatRoom = ({ conversationId }: ChatRoomProps) => {
  const { isAuthenticated, isReady, token, user } = useAuth();
  const [conversation, setConversation] = useState<ConversationSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draftMessage, setDraftMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadConversation = async (showLoader: boolean) => {
    if (!token) {
      setConversation(null);
      setMessages([]);
      setIsLoading(false);
      return;
    }

    if (showLoader) {
      setIsLoading(true);
    }

    try {
      const response = await chatsApi.getMessages(conversationId, token);
      setConversation(response.conversation);
      setMessages(response.messages);
      setError("");
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError ? caughtError.message : "Unable to load this chat right now"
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
        await loadConversation(showLoader);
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
  }, [conversationId, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!token || !draftMessage.trim()) {
      return;
    }

    setIsSending(true);
    setError("");

    try {
      const response = await chatsApi.sendMessage(conversationId, draftMessage.trim(), token);
      setDraftMessage("");
      setMessages((current) => [...current, response.message]);
      setConversation((current) =>
        current
          ? {
              ...current,
              lastMessageAt: response.message.createdAt,
              lastMessageText: response.message.content,
            }
          : current
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError ? caughtError.message : "Unable to send this message"
      );
    } finally {
      setIsSending(false);
    }
  };

  if (!isReady || isLoading) {
    return <div className="shell-card min-h-[520px] animate-pulse bg-brand-canvas/80 p-8" />;
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <section className="shell-card bg-brand-canvas p-8 text-center">
          <h1 className="display-title text-3xl">Login to open chat</h1>
          <p className="mt-4 text-sm leading-7 text-brand-muted">
            Accepted interests unlock conversations here.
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

  if (error && !conversation) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <section className="shell-card bg-brand-canvas p-8 text-center">
          <h1 className="display-title text-3xl">Chat unavailable</h1>
          <p className="mt-4 text-sm leading-7 text-brand-muted">{error}</p>
          <div className="mt-6">
            <Link href="/chat" className="button-secondary">
              Back to chats
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const profile = conversation?.profile;
  const label = profile?.name || "Matched profile";

  return (
    <div className="space-y-5">
      <Link href="/chat" className="inline-flex text-sm font-medium text-brand-primary">
        Back to chats
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="shell-card p-6">
          <div className="flex flex-col gap-4 border-b border-brand-border pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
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
                <p className="section-caption">Chat</p>
                <h1 className="mt-2 text-2xl font-semibold text-brand-text">{label}</h1>
                <p className="mt-1 text-sm text-brand-muted">
                  {[profile?.role, profile?.district].filter(Boolean).join(" / ") || "Conversation"}
                </p>
              </div>
            </div>

            {profile?._id ? (
              <Link href={`/profiles/${profile._id}`} className="button-secondary">
                View profile
              </Link>
            ) : null}
          </div>

          <div className="mt-5 h-[420px] overflow-y-auto rounded-2xl border border-brand-border bg-brand-canvas/60 px-4 py-4">
            {messages.length > 0 ? (
              <div className="space-y-3">
                {messages.map((message) => {
                  const isMine = message.senderUserId === user?.id;

                  return (
                    <div
                      key={message._id}
                      className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-[22px] px-4 py-3 text-sm leading-7 shadow-sm ${
                          isMine
                            ? "bg-brand-primary text-white"
                            : "border border-brand-border bg-white text-brand-text"
                        }`}
                      >
                        <p>{message.content}</p>
                        <p
                          className={`mt-2 text-xs uppercase tracking-[0.14em] ${
                            isMine ? "text-white/75" : "text-brand-muted"
                          }`}
                        >
                          {formatDateTime(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-center text-sm text-brand-muted">
                No messages yet. Say hello and start the conversation.
              </div>
            )}
          </div>

          <div className="mt-5 space-y-3">
            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row">
              <textarea
                rows={3}
                value={draftMessage}
                onChange={(event) => setDraftMessage(event.target.value)}
                className="input-field resize-none"
                placeholder="Write your message here..."
              />
              <button
                type="button"
                onClick={handleSendMessage}
                disabled={isSending || !draftMessage.trim()}
                className="button-primary sm:w-[180px]"
              >
                {isSending ? "Sending..." : "Send message"}
              </button>
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <section className="shell-card p-6">
            <p className="section-caption">Conversation</p>
            <h2 className="mt-2 text-2xl font-semibold text-brand-text">Keep it simple</h2>
            <div className="mt-4 space-y-3 text-sm leading-7 text-brand-muted">
              <p>Start with a short introduction and keep the first few messages natural.</p>
              <p>Use this space only after an interest has been accepted by both sides.</p>
              <p>Recent replies appear automatically while this chat stays open.</p>
            </div>
          </section>

          <section className="shell-card bg-brand-canvas p-6">
            <p className="section-caption">Status</p>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-2xl border border-brand-border bg-white px-4 py-3">
                <span className="text-sm text-brand-muted">Messages</span>
                <span className="text-sm font-semibold text-brand-text">{messages.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-brand-border bg-white px-4 py-3">
                <span className="text-sm text-brand-muted">Last update</span>
                <span className="text-sm font-semibold text-brand-text">
                  {conversation?.lastMessageAt
                    ? formatDateTime(conversation.lastMessageAt)
                    : formatDateTime(conversation?.createdAt || new Date().toISOString())}
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
