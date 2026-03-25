import mongoose from "mongoose";

import { genderOptions, type Gender } from "../constants/profile";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const urlPattern = /^https?:\/\/.+/i;
const genderValueMap: Record<string, Gender> = {
  female: "Female",
  male: "Male",
  man: "Male",
  woman: "Female",
};

export interface ProfilePayloadInput {
  age?: unknown;
  avatarUrl?: unknown;
  bio?: unknown;
  district?: unknown;
  gender?: unknown;
  githubUrl?: unknown;
  name?: unknown;
  role?: unknown;
  skills?: unknown;
}

export interface ProfilePayload {
  age: number;
  avatarUrl: string;
  bio: string;
  district: string;
  gender: Gender;
  githubUrl: string;
  interestedIn: Gender[];
  name: string;
  role: string;
  skills: string[];
}

export const isValidEmail = (value: string): boolean => emailPattern.test(value);

export const isValidObjectId = (value: string): boolean =>
  mongoose.Types.ObjectId.isValid(value);

export const normalizeGenderValue = (value: unknown): Gender | string => {
  const normalizedValue = String(value ?? "").trim();
  return genderValueMap[normalizedValue.toLowerCase()] ?? normalizedValue;
};

export const getDefaultInterestedIn = (gender: unknown): Gender[] => {
  const normalizedGender = normalizeGenderValue(gender);

  if (normalizedGender === "Male") {
    return ["Female"];
  }

  if (normalizedGender === "Female") {
    return ["Male"];
  }

  return [];
};

export const normalizeStringList = (value: unknown): string[] => {
  if (!value) {
    return [];
  }

  const rawValues = Array.isArray(value) ? value : String(value).split(",");

  return rawValues
    .map((entry) => String(entry).trim())
    .filter(Boolean)
    .filter((entry, index, list) => list.indexOf(entry) === index);
};

export const normalizeSkills = (value: unknown): string[] => normalizeStringList(value);

export const normalizeGenderList = (value: unknown): string[] =>
  normalizeStringList(value).map(normalizeGenderValue);

export const validateProfilePayload = (payload: ProfilePayloadInput): string[] => {
  const errors: string[] = [];

  if (!String(payload.name ?? "").trim()) {
    errors.push("Name is required");
  }

  const age = Number(payload.age);
  if (!Number.isFinite(age) || age < 18 || age > 100) {
    errors.push("Age must be between 18 and 100");
  }

  if (!String(payload.district ?? "").trim()) {
    errors.push("District is required");
  }

  const normalizedGender = normalizeGenderValue(payload.gender);

  if (!normalizedGender) {
    errors.push("Gender is required");
  } else if (!genderOptions.includes(normalizedGender as Gender)) {
    errors.push("Gender must be one of the supported options");
  }

  if (!String(payload.role ?? "").trim()) {
    errors.push("Role is required");
  }

  if (payload.bio && String(payload.bio).trim().length > 600) {
    errors.push("Bio must be 600 characters or fewer");
  }

  if (payload.githubUrl && !urlPattern.test(String(payload.githubUrl).trim())) {
    errors.push("GitHub URL must be a valid http or https URL");
  }

  if (payload.avatarUrl && !urlPattern.test(String(payload.avatarUrl).trim())) {
    errors.push("Avatar URL must be a valid http or https URL");
  }

  return errors;
};

export const buildProfilePayload = (payload: ProfilePayloadInput): ProfilePayload => ({
  age: Number(payload.age),
  avatarUrl: payload.avatarUrl ? String(payload.avatarUrl).trim() : "",
  bio: payload.bio ? String(payload.bio).trim() : "",
  district: String(payload.district).trim(),
  gender: normalizeGenderValue(payload.gender) as Gender,
  githubUrl: payload.githubUrl ? String(payload.githubUrl).trim() : "",
  interestedIn: getDefaultInterestedIn(payload.gender),
  name: String(payload.name).trim(),
  role: String(payload.role).trim(),
  skills: normalizeSkills(payload.skills),
});
