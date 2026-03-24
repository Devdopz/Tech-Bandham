/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { formatDate, getInitials } from "@/lib/format";
import type { Profile } from "@/types";

interface ProfileCardProps {
  profile: Profile;
  canLike: boolean;
  isLiked: boolean;
  isLikeLoading: boolean;
  isOwnProfile: boolean;
  onLike: (profile: Profile) => void;
}

export const ProfileCard = ({
  profile,
  canLike,
  isLiked,
  isLikeLoading,
  isOwnProfile,
  onLike,
}: ProfileCardProps) => {
  return (
    <article className="shell-card flex h-full flex-col p-6">
      <div className="flex items-start gap-4">
        {profile.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt={profile.name}
            className="h-16 w-16 rounded-2xl object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[color:var(--accent-soft)] text-lg font-semibold text-[color:var(--accent-strong)]">
            {getInitials(profile.name)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-semibold text-slate-900">{profile.name}</h3>
          <p className="mt-1 text-sm text-slate-500">
            {profile.role} / {profile.district}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {profile.age} years old / Joined {formatDate(profile.createdAt)}
          </p>
        </div>
      </div>

      <p
        className="mt-5 flex-1 text-sm leading-7 text-slate-600"
        style={{
          display: "-webkit-box",
          WebkitLineClamp: 4,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {profile.bio || "No bio added yet."}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {profile.skills.length > 0 ? (
          profile.skills.slice(0, 4).map((skill) => (
            <span key={skill} className="tag-chip">
              {skill}
            </span>
          ))
        ) : (
          <span className="tag-chip">No skills listed</span>
        )}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href={`/profiles/${profile._id}`} className="button-secondary w-full">
          View profile
        </Link>
        <button
          type="button"
          onClick={() => onLike(profile)}
          disabled={isLikeLoading || isLiked || isOwnProfile}
          className="button-primary w-full"
        >
          {isOwnProfile
            ? "Your profile"
            : isLiked
              ? "Liked"
              : isLikeLoading
                ? "Sending..."
                : canLike
                  ? "Like"
                  : "Login to like"}
        </button>
      </div>

      {profile.githubUrl ? (
        <a
          href={profile.githubUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 text-sm font-medium text-[color:var(--accent-strong)]"
        >
          GitHub profile
        </a>
      ) : null}
    </article>
  );
};
