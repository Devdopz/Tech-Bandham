/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ApiError, profilesApi } from "@/lib/api";
import { DISTRICTS, ROLE_OPTIONS, SKILL_SUGGESTIONS } from "@/lib/constants";
import { parseSkillsInput, stringifySkills } from "@/lib/format";
import type { ProfilePayload } from "@/types";

interface ProfileFormState {
  name: string;
  age: string;
  district: string;
  role: string;
  skills: string;
  bio: string;
  githubUrl: string;
  avatarUrl: string;
}

const emptyState: ProfileFormState = {
  name: "",
  age: "",
  district: "",
  role: "",
  skills: "",
  bio: "",
  githubUrl: "",
  avatarUrl: "",
};

export const ProfileForm = () => {
  const router = useRouter();
  const { isAuthenticated, isReady, token, user } = useAuth();
  const [form, setForm] = useState<ProfileFormState>(emptyState);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasExistingProfile, setHasExistingProfile] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!isReady) {
      return;
    }

    if (!token || !user?.id) {
      setIsLoading(false);
      return;
    }

    let ignore = false;

    const loadProfile = async () => {
      setError("");
      setIsLoading(true);

      try {
        const response = await profilesApi.getAll({ userId: user.id });
        const currentProfile = response.profiles[0];

        if (!ignore && currentProfile) {
          setForm({
            name: currentProfile.name,
            age: String(currentProfile.age),
            district: currentProfile.district,
            role: currentProfile.role,
            skills: stringifySkills(currentProfile.skills),
            bio: currentProfile.bio,
            githubUrl: currentProfile.githubUrl || "",
            avatarUrl: currentProfile.avatarUrl || "",
          });
          setHasExistingProfile(true);
        }
      } catch (caughtError) {
        if (!ignore) {
          setError(
            caughtError instanceof ApiError
              ? caughtError.message
              : "Unable to load your existing profile"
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
  }, [isReady, token, user?.id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      setError("Please log in to save your profile");
      return;
    }

    setError("");
    setNotice("");
    setIsSaving(true);

    const payload: ProfilePayload = {
      name: form.name.trim(),
      age: Number(form.age),
      district: form.district,
      role: form.role.trim(),
      skills: parseSkillsInput(form.skills),
      bio: form.bio.trim(),
      githubUrl: form.githubUrl.trim(),
      avatarUrl: form.avatarUrl.trim(),
    };

    try {
      const profile = hasExistingProfile
        ? await profilesApi.update(payload, token)
        : await profilesApi.upsert(payload, token);

      setNotice("Profile saved successfully");
      setHasExistingProfile(true);
      router.push(`/profiles/${profile._id}`);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Unable to save your profile right now"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSuggestedSkill = (skill: string) => {
    const currentSkills = new Set(parseSkillsInput(form.skills));

    if (currentSkills.has(skill)) {
      currentSkills.delete(skill);
    } else {
      currentSkills.add(skill);
    }

    setForm((current) => ({
      ...current,
      skills: Array.from(currentSkills).join(", "),
    }));
  };

  if (!isReady || isLoading) {
    return <div className="shell-card min-h-[520px] animate-pulse bg-white/70 p-8" />;
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <section className="shell-card p-8 text-center">
          <h1 className="display-title text-3xl">Login to create your profile</h1>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            You need an account before you can save a profile.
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

  const selectedSkills = new Set(parseSkillsInput(form.skills));
  const previewInitials = (form.name || "TB")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="shell-card p-8">
        <p className="section-caption">Profile</p>
        <h1 className="display-title mt-2 text-3xl">
          {hasExistingProfile ? "Update your profile" : "Create your profile"}
        </h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          Keep it simple: basics, role, skills, and a short bio.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="name" className="field-label">
                Name
              </label>
              <input
                id="name"
                className="input-field"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Anand Joseph"
                required
              />
            </div>

            <div>
              <label htmlFor="age" className="field-label">
                Age
              </label>
              <input
                id="age"
                type="number"
                min={18}
                max={100}
                className="input-field"
                value={form.age}
                onChange={(event) => setForm((current) => ({ ...current, age: event.target.value }))}
                placeholder="29"
                required
              />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="district" className="field-label">
                District
              </label>
              <select
                id="district"
                className="input-field"
                value={form.district}
                onChange={(event) =>
                  setForm((current) => ({ ...current, district: event.target.value }))
                }
                required
              >
                <option value="">Select district</option>
                {DISTRICTS.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="role" className="field-label">
                Role
              </label>
              <input
                id="role"
                list="profile-role-options"
                className="input-field"
                value={form.role}
                onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}
                placeholder="Backend Engineer"
                required
              />
              <datalist id="profile-role-options">
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label htmlFor="skills" className="field-label">
              Skills
            </label>
            <input
              id="skills"
              className="input-field"
              value={form.skills}
              onChange={(event) => setForm((current) => ({ ...current, skills: event.target.value }))}
              placeholder="TypeScript, Node.js, AWS"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {SKILL_SUGGESTIONS.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSuggestedSkill(skill)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    selectedSkills.has(skill)
                      ? "bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)]"
                      : "border border-stone-200 bg-stone-50 text-slate-600 hover:bg-stone-100"
                  }`}
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="bio" className="field-label">
              Bio
            </label>
            <textarea
              id="bio"
              rows={5}
              className="input-field resize-none"
              value={form.bio}
              onChange={(event) => setForm((current) => ({ ...current, bio: event.target.value }))}
              placeholder="Write a short introduction about yourself."
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="githubUrl" className="field-label">
                GitHub URL
              </label>
              <input
                id="githubUrl"
                type="url"
                className="input-field"
                value={form.githubUrl}
                onChange={(event) =>
                  setForm((current) => ({ ...current, githubUrl: event.target.value }))
                }
                placeholder="https://github.com/username"
              />
            </div>

            <div>
              <label htmlFor="avatarUrl" className="field-label">
                Avatar URL
              </label>
              <input
                id="avatarUrl"
                type="url"
                className="input-field"
                value={form.avatarUrl}
                onChange={(event) =>
                  setForm((current) => ({ ...current, avatarUrl: event.target.value }))
                }
                placeholder="https://images.example.com/profile.jpg"
              />
            </div>
          </div>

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

          <button type="submit" className="button-primary w-full" disabled={isSaving}>
            {isSaving ? "Saving..." : hasExistingProfile ? "Update profile" : "Create profile"}
          </button>
        </form>
      </section>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <section className="shell-card p-6">
          <p className="section-caption">Preview</p>
          <div className="mt-4 flex items-center gap-4">
            {form.avatarUrl ? (
              <img
                src={form.avatarUrl}
                alt={form.name || "Profile avatar preview"}
                className="h-20 w-20 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[color:var(--accent-soft)] text-xl font-semibold text-[color:var(--accent-strong)]">
                {previewInitials}
              </div>
            )}

            <div>
              <h2 className="text-xl font-semibold text-slate-900">{form.name || "Your name"}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {[form.role || "Role", form.district || "District"].join(" / ")}
              </p>
              <p className="mt-1 text-sm text-slate-500">{form.age || "--"} years old</p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-7 text-slate-600">
            {form.bio || "Your short introduction will appear here."}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {selectedSkills.size > 0 ? (
              Array.from(selectedSkills).map((skill) => (
                <span key={skill} className="tag-chip">
                  {skill}
                </span>
              ))
            ) : (
              <span className="tag-chip">No skills added</span>
            )}
          </div>
        </section>
      </aside>
    </div>
  );
};
