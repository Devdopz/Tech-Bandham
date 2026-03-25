/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ApiError, profilesApi } from "@/lib/api";
import { DISTRICTS, GENDER_OPTIONS, ROLE_OPTIONS, SKILL_SUGGESTIONS } from "@/lib/constants";
import { parseSkillsInput, stringifySkills } from "@/lib/format";
import type { ProfilePayload } from "@/types";

interface ProfileFormState {
  name: string;
  age: string;
  district: string;
  gender: string;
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
  gender: "",
  role: "",
  skills: "",
  bio: "",
  githubUrl: "",
  avatarUrl: "",
};

const normalizeGenderValue = (value: string) => {
  const normalizedValue = value.trim().toLowerCase();

  if (normalizedValue === "man") {
    return "Male";
  }

  if (normalizedValue === "woman") {
    return "Female";
  }

  return value;
};

const getAutomaticMatchGender = (gender: string) => {
  const normalizedGender = normalizeGenderValue(gender);

  if (normalizedGender === "Male") {
    return "Female";
  }

  if (normalizedGender === "Female") {
    return "Male";
  }

  return "";
};

export const ProfileForm = () => {
  const router = useRouter();
  const { isAuthenticated, isReady, token, user } = useAuth();
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState<ProfileFormState>(emptyState);
  const [isLoading, setIsLoading] = useState(true);
  const [isPhotoUploading, setIsPhotoUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasExistingProfile, setHasExistingProfile] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");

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
        const response = await profilesApi.getAll({ userId: user.id }, token);
        const currentProfile = response.profiles[0];

        if (!ignore && currentProfile) {
          setForm({
            name: currentProfile.name,
            age: String(currentProfile.age),
            district: currentProfile.district,
            gender: normalizeGenderValue(currentProfile.gender || ""),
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

  useEffect(() => {
    return () => {
      if (photoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const handlePhotoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!token) {
      setError("Please log in to upload a profile photo");
      event.target.value = "";
      return;
    }

    setError("");
    setNotice("");
    setIsPhotoUploading(true);
    setPhotoPreviewUrl(URL.createObjectURL(file));

    try {
      const response = await profilesApi.uploadPhoto(file, token);

      setForm((current) => ({
        ...current,
        avatarUrl: response.avatarUrl,
      }));
      setPhotoPreviewUrl("");
      setNotice("Photo uploaded. Save your profile to keep it.");
    } catch (caughtError) {
      setPhotoPreviewUrl("");
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Unable to upload your photo right now"
      );
    } finally {
      setIsPhotoUploading(false);
      event.target.value = "";
    }
  };

  const clearPhoto = () => {
    setPhotoPreviewUrl("");
    setForm((current) => ({
      ...current,
      avatarUrl: "",
    }));

    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      setError("Please log in to save your profile");
      return;
    }

    if (isPhotoUploading) {
      setError("Please wait for the photo upload to finish");
      return;
    }

    setError("");
    setNotice("");
    setIsSaving(true);

    const payload: ProfilePayload = {
      name: form.name.trim(),
      age: Number(form.age),
      district: form.district,
      gender: form.gender,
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
    return <div className="shell-card min-h-[520px] animate-pulse bg-brand-canvas/80 p-8" />;
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <section className="shell-card bg-brand-canvas p-8 text-center">
          <h1 className="display-title text-3xl">Login to create your profile</h1>
          <p className="mt-4 text-sm leading-7 text-brand-muted">
            You need an account before you can save a profile and start browsing seriously.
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
  const automaticMatchGender = getAutomaticMatchGender(form.gender);
  const previewAvatarUrl = photoPreviewUrl || form.avatarUrl;
  const previewInitials = (form.name || "TB")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const profileChecklist = [
    {
      label: "Basic details",
      done: Boolean(form.name.trim() && form.age && form.district && form.gender),
    },
    {
      label: "Role",
      done: Boolean(form.role.trim()),
    },
    {
      label: "Skills",
      done: selectedSkills.size > 0,
    },
    {
      label: "Photo",
      done: Boolean(form.avatarUrl),
    },
    {
      label: "Introduction",
      done: Boolean(form.bio.trim()),
    },
  ];
  const completedChecklistCount = profileChecklist.filter((item) => item.done).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="shell-card p-8">
        <p className="section-caption">Profile setup</p>
        <h1 className="display-title mt-2 text-3xl">
          {hasExistingProfile ? "Update your profile" : "Create your profile"}
        </h1>
        <p className="mt-3 text-sm leading-7 text-brand-muted">
          A clear profile is easier to trust, easier to compare, and easier to respond to.
        </p>

        <div className="warm-note mt-5">
          <p>
            Start with your basics, then add work details, skills, a photo, and a short
            introduction. You can come back and update this anytime.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-8">
          <section>
            <p className="section-caption">Basics</p>
            <h2 className="mt-2 text-xl font-semibold text-brand-text">
              Introduce yourself clearly
            </h2>
            <p className="mt-2 text-sm leading-7 text-brand-muted">
              These are the details people notice first when they open your profile.
            </p>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="name" className="field-label">
                  Name
                </label>
                <input
                  id="name"
                  className="input-field"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                  }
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
                  onChange={(event) =>
                    setForm((current) => ({ ...current, age: event.target.value }))
                  }
                  placeholder="29"
                  required
                />
              </div>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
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
                <label htmlFor="gender" className="field-label">
                  Gender
                </label>
                <select
                  id="gender"
                  className="input-field"
                  value={form.gender}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, gender: event.target.value }))
                  }
                  required
                >
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map((gender) => (
                    <option key={gender} value={gender}>
                      {gender}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-brand-muted">
                  {automaticMatchGender
                    ? `Matches will be shown only with ${automaticMatchGender.toLowerCase()} profiles.`
                    : "Choose your gender to set matching automatically."}
                </p>
              </div>
            </div>
          </section>

          <section className="soft-divider pt-8">
            <p className="section-caption">Work and interests</p>
            <h2 className="mt-2 text-xl font-semibold text-brand-text">
              Add your role and skills
            </h2>
            <p className="mt-2 text-sm leading-7 text-brand-muted">
              Help others understand your work background and shared tech interests.
            </p>

            <div className="mt-5">
              <label htmlFor="role" className="field-label">
                Role
              </label>
              <input
                id="role"
                list="profile-role-options"
                className="input-field"
                value={form.role}
                onChange={(event) =>
                  setForm((current) => ({ ...current, role: event.target.value }))
                }
                placeholder="Backend Engineer"
                required
              />
              <datalist id="profile-role-options">
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>
            </div>

            <div className="mt-5">
              <label htmlFor="skills" className="field-label">
                Skills
              </label>
              <input
                id="skills"
                className="input-field"
                value={form.skills}
                onChange={(event) =>
                  setForm((current) => ({ ...current, skills: event.target.value }))
                }
                placeholder="TypeScript, Node.js, AWS"
              />

              <div className="mt-3 flex flex-wrap gap-2">
                {SKILL_SUGGESTIONS.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSuggestedSkill(skill)}
                    className={
                      selectedSkills.has(skill) ? "chip-toggle chip-toggle-active" : "chip-toggle"
                    }
                  >
                    {skill}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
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
            </div>
          </section>

          <section className="soft-divider pt-8">
            <p className="section-caption">Photo and introduction</p>
            <h2 className="mt-2 text-xl font-semibold text-brand-text">
              Make your profile feel complete
            </h2>
            <p className="mt-2 text-sm leading-7 text-brand-muted">
              A profile photo and short introduction make the browsing experience more
              trustworthy.
            </p>

            <div className="mt-5 grid gap-5 lg:grid-cols-[0.92fr_1.08fr]">
              <div className="subtle-panel">
                <label htmlFor="profilePhoto" className="field-label">
                  Profile photo
                </label>
                <input
                  ref={photoInputRef}
                  id="profilePhoto"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  className="input-field cursor-pointer"
                  onChange={handlePhotoUpload}
                />
                <p className="mt-2 text-xs text-brand-muted">
                  Upload a JPG, PNG, WEBP, or AVIF image up to 5 MB.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {form.avatarUrl ? (
                    <button type="button" onClick={clearPhoto} className="button-secondary">
                      Remove photo
                    </button>
                  ) : null}

                  {isPhotoUploading ? (
                    <span className="text-xs font-medium uppercase tracking-[0.16em] text-brand-muted">
                      Uploading photo...
                    </span>
                  ) : form.avatarUrl ? (
                    <span className="text-xs font-medium uppercase tracking-[0.16em] text-brand-muted">
                      Photo ready
                    </span>
                  ) : (
                    <span className="text-xs font-medium uppercase tracking-[0.16em] text-brand-muted">
                      Recommended
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label htmlFor="avatarUrl" className="field-label">
                    Photo URL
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
                  <p className="mt-2 text-xs text-brand-muted">
                    Prefer a hosted image? Paste its URL here instead.
                  </p>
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
                    onChange={(event) =>
                      setForm((current) => ({ ...current, bio: event.target.value }))
                    }
                    placeholder="Write a short introduction about yourself, your work, and what kind of life you are building."
                  />
                </div>
              </div>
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

          <button
            type="submit"
            className="button-primary w-full"
            disabled={isSaving || isPhotoUploading}
          >
            {isPhotoUploading
              ? "Uploading photo..."
              : isSaving
                ? "Saving..."
                : hasExistingProfile
                  ? "Update profile"
                  : "Create profile"}
          </button>
        </form>
      </section>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <section className="shell-card bg-brand-canvas p-6">
          <p className="section-caption">Preview</p>
          <h2 className="mt-2 text-xl font-semibold text-brand-text">
            What people will see first
          </h2>

          <div className="mt-4 flex items-center gap-4">
            {previewAvatarUrl ? (
              <img
                src={previewAvatarUrl}
                alt={form.name || "Profile avatar preview"}
                className="h-20 w-20 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[color:var(--accent-soft)] text-xl font-semibold text-[color:var(--accent-strong)]">
                {previewInitials}
              </div>
            )}

            <div>
              <h2 className="text-xl font-semibold text-brand-text">{form.name || "Your name"}</h2>
              <p className="mt-1 text-sm text-brand-muted">
                {[form.role || "Role", form.district || "District"].join(" / ")}
              </p>
              <p className="mt-1 text-sm text-brand-muted">
                {[form.age ? `${form.age} years old` : "-- years old", form.gender || "Gender"].join(
                  " / "
                )}
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-7 text-brand-muted">
            {form.bio || "Your short introduction will appear here."}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {automaticMatchGender ? (
              <span className="tag-chip">Matches with {automaticMatchGender}</span>
            ) : (
              <span className="tag-chip">Automatic matching preference</span>
            )}
          </div>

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

        <section className="mt-6 shell-card p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="section-caption">Readiness</p>
              <h2 className="mt-2 text-xl font-semibold text-brand-text">Profile checklist</h2>
            </div>
            <span className="eyebrow">
              {completedChecklistCount}/{profileChecklist.length} done
            </span>
          </div>

          <div className="mt-5 space-y-3">
            {profileChecklist.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-2xl border border-brand-border bg-white px-4 py-3"
              >
                <span className="text-sm text-brand-text">{item.label}</span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    item.done
                      ? "bg-brand-highlight text-brand-primary"
                      : "bg-brand-canvas text-brand-muted"
                  }`}
                >
                  {item.done ? "Ready" : "Pending"}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6 shell-card p-6">
          <p className="section-caption">Quick tips</p>
          <div className="mt-4 space-y-3 text-sm leading-7 text-brand-muted">
            <p>Use your current role title so people can understand your background quickly.</p>
            <p>Add a short bio that sounds natural, not too formal or too long.</p>
            <p>A good profile photo helps your profile appear in browsing results.</p>
          </div>
        </section>
      </aside>
    </div>
  );
};
