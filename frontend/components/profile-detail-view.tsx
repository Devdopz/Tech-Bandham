/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ApiError, likesApi, profilesApi } from "@/lib/api";
import { formatDate, getInitials } from "@/lib/format";
import type { Profile } from "@/types";

interface ProfileDetailViewProps {
  profileId: string;
}

export const ProfileDetailView = ({ profileId }: ProfileDetailViewProps) => {
  const router = useRouter();
  const { isAuthenticated, token, user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [likedUserIds, setLikedUserIds] = useState<string[]>([]);
  const [matchedConversationByUserId, setMatchedConversationByUserId] = useState<Record<string, string>>({});
  const [matchedUserIds, setMatchedUserIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiking, setIsLiking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadProfile = async () => {
      setError("");
      setIsLoading(true);

      try {
        const data = await profilesApi.getById(profileId);

        if (!ignore) {
          setProfile(data);
        }
      } catch (caughtError) {
        if (!ignore) {
          setError(
            caughtError instanceof ApiError
              ? caughtError.message
              : "Unable to load this profile right now"
          );
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      ignore = true;
    };
  }, [profileId]);

  useEffect(() => {
    if (!token) {
      setLikedUserIds([]);
      setMatchedConversationByUserId({});
      setMatchedUserIds([]);
      return;
    }

    const loadLikes = async () => {
      try {
        const response = await likesApi.mine(token);
        setLikedUserIds(response.likedUserIds);
        setMatchedUserIds(response.matchedUserIds);
        setMatchedConversationByUserId(
          response.matches.reduce<Record<string, string>>((accumulator, match) => {
            if (match.counterpartUserId && match.conversationId) {
              accumulator[match.counterpartUserId] = match.conversationId;
            }

            return accumulator;
          }, {})
        );
      } catch {
        setLikedUserIds([]);
        setMatchedConversationByUserId({});
        setMatchedUserIds([]);
      }
    };

    void loadLikes();
  }, [token]);

  const handleLike = async () => {
    if (!profile) {
      return;
    }

    if (!token) {
      router.push("/login");
      return;
    }

    setIsLiking(true);
    setError("");
    setNotice("");

    try {
      const response = await likesApi.create(profile.userId, token);
      setLikedUserIds((current) => [...new Set([...current, profile.userId])]);
      setNotice(response.message || (response.isMatch ? "It is a mutual interest." : "Interest sent."));
    } catch (caughtError) {
      if (caughtError instanceof ApiError && caughtError.status === 409) {
        setNotice(caughtError.message);
      } else {
        setError(
          caughtError instanceof ApiError ? caughtError.message : "Unable to like this profile"
        );
      }
    } finally {
      setIsLiking(false);
    }
  };

  if (isLoading) {
    return <div className="shell-card min-h-[540px] animate-pulse bg-brand-canvas/80 p-8" />;
  }

  if (error || !profile) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <section className="shell-card bg-brand-canvas p-8 text-center">
          <h1 className="display-title text-3xl">Profile unavailable</h1>
          <p className="mt-4 text-sm leading-7 text-brand-muted">
            {error || "We could not find the profile you were looking for."}
          </p>
          <div className="mt-6">
            <Link href="/" className="button-secondary">
              Back to home
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const isOwnProfile = profile.userId === user?.id;
  const isConnected = matchedUserIds.includes(profile.userId);
  const connectedConversationId = matchedConversationByUserId[profile.userId];
  const isLiked = likedUserIds.includes(profile.userId);
  const quickFacts = [
    { label: "Role", value: profile.role || "Not added" },
    { label: "District", value: profile.district || "Not added" },
    { label: "Age", value: `${profile.age} years` },
    { label: "Gender", value: profile.gender || "Not added" },
  ];
  const secondaryActionHref = isOwnProfile ? "/profile" : isAuthenticated ? "/profile" : "/login";
  const secondaryActionLabel = isOwnProfile
    ? "Edit my profile"
    : isAuthenticated
      ? "Update my profile"
      : "Login to continue";

  return (
    <div className="space-y-5">
      <Link href="/" className="inline-flex text-sm font-medium text-brand-primary">
        Back to profiles
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="shell-card-strong p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="h-24 w-24 rounded-3xl object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-[color:var(--accent-soft)] text-2xl font-semibold text-[color:var(--accent-strong)]">
                {getInitials(profile.name)}
              </div>
            )}

            <div className="flex-1">
              <p className="section-caption">Profile</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="display-title text-4xl">{profile.name}</h1>
                {profile.compatibilityScore ? (
                  <span className="eyebrow">Match {profile.compatibilityScore}%</span>
                ) : null}
              </div>
              <p className="mt-2 text-base font-medium text-brand-text">{profile.role}</p>
              <p className="mt-2 text-sm text-brand-muted">
                Joined {formatDate(profile.createdAt)} from {profile.district}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickFacts.map((fact) => (
              <div key={fact.label} className="mini-stat">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-muted">
                  {fact.label}
                </p>
                <p className="mt-2 text-sm font-semibold text-brand-text">{fact.value}</p>
              </div>
            ))}
          </div>

          <div className="soft-divider mt-8 pt-8">
            <p className="section-caption">About</p>
            <p className="mt-3 text-sm leading-8 text-brand-muted">
              {profile.bio || "No introduction added yet."}
            </p>
          </div>

          <div className="soft-divider mt-8 pt-8">
            <p className="section-caption">Skills</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.skills.length > 0 ? (
                profile.skills.map((skill) => (
                  <span key={skill} className="tag-chip">
                    {skill}
                  </span>
                ))
              ) : (
                <span className="tag-chip">No skills listed</span>
              )}
            </div>
          </div>

          {profile.githubUrl ? (
            <div className="soft-divider mt-8 pt-8">
              <p className="section-caption">Developer profile</p>
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex text-sm font-medium text-brand-primary"
              >
                Open GitHub profile
              </a>
            </div>
          ) : null}
        </section>

        <aside className="space-y-6">
          <section className="shell-card p-8">
            <p className="section-caption">Interest</p>
            <h2 className="display-title mt-2 text-2xl">
              {isOwnProfile
                ? "This is your profile"
                : isConnected
                  ? "You are already connected"
                  : "Interested in this profile?"}
            </h2>
            <p className="mt-3 text-sm leading-7 text-brand-muted">
              {isOwnProfile
                ? "You can go back to your profile page anytime to update these details."
                : isConnected
                  ? "This connection is already active, so you can continue the conversation directly."
                  : "Send interest privately. If the other person accepts, chat will open for both of you."}
            </p>

            <div className="mt-6 flex flex-col gap-3">
              {!isOwnProfile && isConnected && connectedConversationId ? (
                <Link href={`/chat/${connectedConversationId}`} className="button-primary w-full">
                  Open chat
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleLike}
                  disabled={isOwnProfile || isLiked || isLiking || isConnected}
                  className="button-primary w-full"
                >
                  {isOwnProfile
                    ? "Your profile"
                    : isConnected
                      ? "Already connected"
                      : isLiked
                        ? "Interest sent"
                        : isLiking
                          ? "Sending..."
                          : isAuthenticated
                            ? "Send interest"
                            : "Login to send"}
                </button>
              )}

              <Link href={secondaryActionHref} className="button-secondary w-full">
                {secondaryActionLabel}
              </Link>
            </div>

            {error ? (
              <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            {notice ? (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {notice}
              </div>
            ) : null}

            <div className="warm-note mt-5">
              <p>
                Profiles are shown with basic work, location, and skill details to keep the
                experience clear and easy to compare.
              </p>
            </div>
          </section>

          <section className="shell-card bg-brand-canvas p-6">
            <p className="section-caption">Profile summary</p>
            <div className="mt-4 space-y-3">
              {quickFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex items-center justify-between rounded-2xl border border-brand-border bg-white px-4 py-3"
                >
                  <span className="text-sm text-brand-muted">{fact.label}</span>
                  <span className="text-sm font-semibold text-brand-text">{fact.value}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
