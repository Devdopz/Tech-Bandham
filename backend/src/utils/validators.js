const mongoose = require("mongoose");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const urlPattern = /^https?:\/\/.+/i;

const isValidEmail = (value) => emailPattern.test(value);

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

const normalizeSkills = (value) => {
  if (!value) {
    return [];
  }

  const rawSkills = Array.isArray(value) ? value : String(value).split(",");

  return rawSkills
    .map((skill) => String(skill).trim())
    .filter(Boolean)
    .filter((skill, index, skills) => skills.indexOf(skill) === index);
};

const validateProfilePayload = (payload) => {
  const errors = [];

  if (!payload.name?.trim()) {
    errors.push("Name is required");
  }

  const age = Number(payload.age);
  if (!Number.isFinite(age) || age < 18 || age > 100) {
    errors.push("Age must be between 18 and 100");
  }

  if (!payload.district?.trim()) {
    errors.push("District is required");
  }

  if (!payload.role?.trim()) {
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

const buildProfilePayload = (payload) => ({
  name: String(payload.name).trim(),
  age: Number(payload.age),
  district: String(payload.district).trim(),
  role: String(payload.role).trim(),
  skills: normalizeSkills(payload.skills),
  bio: payload.bio ? String(payload.bio).trim() : "",
  githubUrl: payload.githubUrl ? String(payload.githubUrl).trim() : "",
  avatarUrl: payload.avatarUrl ? String(payload.avatarUrl).trim() : "",
});

module.exports = {
  buildProfilePayload,
  isValidEmail,
  isValidObjectId,
  normalizeSkills,
  validateProfilePayload,
};
