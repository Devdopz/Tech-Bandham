"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useState, useTransition } from "react";
import { useAuth } from "@/components/auth-provider";
import { FilterBar } from "@/components/filter-bar";
import { ProfileCard } from "@/components/profile-card";
import { ProfileCardSkeleton } from "@/components/profile-card-skeleton";
import { ApiError, likesApi, profilesApi } from "@/lib/api";
import { AGE_FILTER_MAX, AGE_FILTER_MIN } from "@/lib/constants";
import type { Profile, ProfileFilters } from "@/types";

const initialFilters: ProfileFilters = {
  district: "",
  role: "",
  skills: [],
  minAge: AGE_FILTER_MIN,
  maxAge: AGE_FILTER_MAX,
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
          minAge: filters.minAge,
          maxAge: filters.maxAge,
        }, token || undefined);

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
  }, [
    deferredSkills,
    filters.district,
    filters.maxAge,
    filters.minAge,
    filters.role,
    token,
  ]);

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
      setProfiles((current) => current.filter((item) => item.userId !== profile.userId));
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
      setLikeLoadingUserId(null);
    }
  };

  return (
    <div className="space-y-6">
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

      <section id="discover-section">
        <div>
          <p className="section-caption">Profiles</p>
          <h2 className="display-title mt-2 text-3xl">Browse profiles</h2>
          <p className="mt-2 text-sm leading-7 text-brand-muted">
            We currently show complete profiles with a photo so the browsing experience stays more
            trustworthy and useful.
          </p>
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
          <h2 className="text-2xl font-semibold text-brand-text">No profiles match these filters</h2>
          <p className="mt-3 text-sm leading-7 text-brand-muted">
            Try broadening the age range, clearing a skill, or removing the district filter.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setFilters(initialFilters)}
              className="button-secondary"
            >
              Reset filters
            </button>
            {!isAuthenticated ? (
              <Link href="/signup" className="button-primary">
                Create account
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};
