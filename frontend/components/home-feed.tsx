"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useState, useTransition } from "react";
import { useAuth } from "@/components/auth-provider";
import { FilterBar } from "@/components/filter-bar";
import { ProfileCard } from "@/components/profile-card";
import { ProfileCardSkeleton } from "@/components/profile-card-skeleton";
import { ApiError, likesApi, profilesApi } from "@/lib/api";
import type { Profile, ProfileFilters } from "@/types";

const initialFilters: ProfileFilters = {
  district: "",
  role: "",
  skills: "",
};

export const HomeFeed = () => {
  const router = useRouter();
  const { isAuthenticated, token, user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [likedUserIds, setLikedUserIds] = useState<string[]>([]);
  const [filters, setFilters] = useState<ProfileFilters>(initialFilters);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [likeLoadingUserId, setLikeLoadingUserId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const deferredSkills = useDeferredValue(filters.skills);

  useEffect(() => {
    const loadProfiles = async () => {
      setError("");
      setIsLoading(true);

      try {
        const response = await profilesApi.getAll({
          district: filters.district,
          role: filters.role,
          skills: deferredSkills,
        });

        setProfiles(response.profiles);
      } catch (caughtError) {
        setError(
          caughtError instanceof ApiError
            ? caughtError.message
            : "Unable to load profiles right now"
        );
      } finally {
        setIsLoading(false);
      }
    };

    void loadProfiles();
  }, [deferredSkills, filters.district, filters.role]);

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

  const handleLike = async (profile: Profile) => {
    if (!token) {
      router.push("/login");
      return;
    }

    if (likedUserIds.includes(profile.userId)) {
      return;
    }

    setLikeLoadingUserId(profile.userId);
    setNotice("");
    setError("");

    try {
      const response = await likesApi.create(profile.userId, token);
      setLikedUserIds((current) => [...new Set([...current, profile.userId])]);
      setNotice(
        response.isMatch ? "It is a mutual interest." : "Interest sent."
      );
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
      setLikeLoadingUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="shell-card-strong p-8 lg:p-10">
          <p className="eyebrow">Simple introductions for tech professionals</p>
          <h1 className="display-title mt-5 text-4xl sm:text-5xl">
            A calmer matrimony app for people building their lives in tech.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-8 text-slate-600">
            Browse profiles by district, role, and skills. Keep things simple, respectful, and
            easy to understand.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/profile" className="button-primary">
              Create profile
            </Link>
            {!isAuthenticated ? (
              <Link href="/signup" className="button-secondary">
                Create account
              </Link>
            ) : null}
          </div>
        </div>

        <aside className="shell-card p-8">
          <p className="section-caption">How it works</p>
          <div className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
            <p>Create a profile with your basics, role, and skills.</p>
            <p>Browse people by district and professional background.</p>
            <p>Send interest when you find someone you want to know better.</p>
          </div>
          <div className="soft-divider mt-6 pt-6">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-2xl font-semibold text-slate-900">{profiles.length}</p>
                <p className="mt-1 text-xs text-slate-500">Profiles</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-slate-900">{likedUserIds.length}</p>
                <p className="mt-1 text-xs text-slate-500">Liked</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-slate-900">
                  {new Set(profiles.map((profile) => profile.district)).size}
                </p>
                <p className="mt-1 text-xs text-slate-500">Districts</p>
              </div>
            </div>
          </div>
        </aside>
      </section>

      <FilterBar
        filters={filters}
        loading={isLoading || isPending}
        resultCount={profiles.length}
        onChange={(nextFilters) => startTransition(() => setFilters(nextFilters))}
        onReset={() => startTransition(() => setFilters(initialFilters))}
      />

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

      <section className="flex items-end justify-between gap-4">
        <div>
          <p className="section-caption">Profiles</p>
          <h2 className="display-title mt-2 text-3xl">Browse matches</h2>
        </div>
        <div className="text-sm text-slate-500">
          {isAuthenticated ? "You can like profiles here." : "Login to send interest."}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, index) => <ProfileCardSkeleton key={index} />)
          : profiles.map((profile) => (
              <ProfileCard
                key={profile._id}
                profile={profile}
                canLike={isAuthenticated}
                isLiked={likedUserIds.includes(profile.userId)}
                isLikeLoading={likeLoadingUserId === profile.userId}
                isOwnProfile={profile.userId === user?.id}
                onLike={handleLike}
              />
            ))}
      </section>

      {!isLoading && profiles.length === 0 ? (
        <div className="shell-card p-8 text-center">
          <h2 className="text-2xl font-semibold text-slate-900">No profiles found</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Try clearing the filters or choosing broader criteria.
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setFilters(initialFilters)}
              className="button-secondary"
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
