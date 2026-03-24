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
      return;
    }

    const loadLikes = async () => {
      try {
        const response = await likesApi.mine(token);
        setLikedUserIds(response.likedUserIds);
      } catch {
        setLikedUserIds([]);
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
      setNotice(response.isMatch ? "It is a mutual interest." : "Interest sent.");
    } catch (caughtError) {
      if (caughtError instanceof ApiError && caughtError.status === 409) {
        setLikedUserIds((current) => [...new Set([...current, profile.userId])]);
        setNotice("You already liked this profile.");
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
    return <div className="shell-card min-h-[540px] animate-pulse bg-white/70 p-8" />;
  }

  if (error || !profile) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <section className="shell-card p-8 text-center">
          <h1 className="display-title text-3xl">Profile unavailable</h1>
          <p className="mt-4 text-sm leading-7 text-slate-600">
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
  const isLiked = likedUserIds.includes(profile.userId);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="shell-card p-8">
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
            <h1 className="display-title mt-2 text-4xl">{profile.name}</h1>
            <p className="mt-2 text-sm text-slate-500">
              {profile.role} / {profile.district}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {profile.age} years old / Joined {formatDate(profile.createdAt)}
            </p>
          </div>
        </div>

        <div className="soft-divider mt-8 pt-8">
          <p className="section-caption">About</p>
          <p className="mt-3 text-sm leading-8 text-slate-600">
            {profile.bio || "No bio added yet."}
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
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-[color:var(--accent-strong)]"
            >
              GitHub profile
            </a>
          </div>
        ) : null}
      </section>

      <aside className="space-y-6">
        <section className="shell-card p-8">
          <p className="section-caption">Interest</p>
          <h2 className="display-title mt-2 text-2xl">
            {isOwnProfile ? "This is your profile" : "Interested in this profile?"}
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Send a like to show interest.
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleLike}
              disabled={isOwnProfile || isLiked || isLiking}
              className="button-primary w-full"
            >
              {isOwnProfile
                ? "Your profile"
                : isLiked
                  ? "Liked"
                  : isLiking
                    ? "Sending..."
                    : isAuthenticated
                      ? "Like profile"
                      : "Login to like"}
            </button>
            <Link href="/" className="button-secondary w-full">
              Back to profiles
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
        </section>
      </aside>
    </div>
  );
};
