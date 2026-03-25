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
  const visibleSkills = profile.skills.slice(0, 4);
  const remainingSkillsCount = Math.max(profile.skills.length - visibleSkills.length, 0);

  return (
    <article className="profile-card-shell flex h-full flex-col p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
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
            <p className="section-caption">{profile.compatibilityScore ? "Recommended" : "Profile"}</p>
            <h3 className="mt-2 text-xl font-semibold text-brand-text">{profile.name}</h3>
            <p className="mt-1 text-sm font-medium text-brand-text">{profile.role}</p>
            <p className="mt-1 text-sm text-brand-muted">Joined {formatDate(profile.createdAt)}</p>
          </div>
        </div>

        {profile.compatibilityScore ? (
          <span className="eyebrow shrink-0">Match {profile.compatibilityScore}%</span>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="tag-chip">{profile.district}</span>
        <span className="tag-chip">{profile.age} years</span>
        <span className="tag-chip">{profile.gender}</span>
      </div>

      <p
        className="mt-5 flex-1 text-sm leading-7 text-brand-muted"
        style={{
          display: "-webkit-box",
          WebkitLineClamp: 4,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {profile.bio || "No introduction added yet."}
      </p>

      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-muted">
          Skills
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {profile.skills.length > 0 ? (
            <>
              {visibleSkills.map((skill) => (
                <span key={skill} className="tag-chip">
                  {skill}
                </span>
              ))}
              {remainingSkillsCount > 0 ? <span className="tag-chip">+{remainingSkillsCount} more</span> : null}
            </>
          ) : (
            <span className="tag-chip">No skills listed</span>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href={`/profiles/${profile._id}`} className="button-secondary w-full">
          View details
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
              ? "Interest sent"
              : isLikeLoading
                ? "Sending..."
                : canLike
                  ? "Send interest"
                  : "Login to send"}
        </button>
      </div>

      {profile.githubUrl ? (
        <a
          href={profile.githubUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 text-sm font-medium text-brand-primary"
        >
          View GitHub profile
        </a>
      ) : null}
    </article>
  );
};
