import type { Request, Response } from "express";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";

import { genderOptions } from "../constants/profile";
import Like from "../models/Like";
import Profile, { type ProfileDocument } from "../models/Profile";
import { getR2BucketName, getR2Client } from "../utils/r2";
import asyncHandler from "../utils/asyncHandler";
import {
  buildProfilePayload,
  getDefaultInterestedIn,
  isValidObjectId,
  normalizeSkills,
  type ProfilePayloadInput,
  validateProfilePayload,
} from "../utils/validators";

const AGE_FILTER_MIN = 18;
const AGE_FILTER_MAX = 40;
const MIN_AGE_GAP = 1;

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseAgeFilterValue = (value: unknown, fallback: number): number => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const parsedValue = Number(value);
  if (!Number.isFinite(parsedValue)) {
    return fallback;
  }

  return Math.trunc(parsedValue);
};

const normalizeAgeFilterRange = (
  minAge: number,
  maxAge: number
): { maxAge: number; minAge: number } => {
  let normalizedMinAge = Math.max(AGE_FILTER_MIN, minAge);
  let normalizedMaxAge = Math.min(AGE_FILTER_MAX, maxAge);

  if (normalizedMinAge >= normalizedMaxAge) {
    normalizedMinAge = Math.max(AGE_FILTER_MIN, normalizedMaxAge - MIN_AGE_GAP);
  }

  if (normalizedMinAge >= normalizedMaxAge) {
    normalizedMaxAge = Math.min(AGE_FILTER_MAX, normalizedMinAge + MIN_AGE_GAP);
  }

  if (normalizedMinAge >= normalizedMaxAge) {
    return {
      maxAge: AGE_FILTER_MIN + MIN_AGE_GAP,
      minAge: AGE_FILTER_MIN,
    };
  }

  return {
    maxAge: normalizedMaxAge,
    minAge: normalizedMinAge,
  };
};

const calculateCompatibilityScore = (
  profile: ProfileDocument,
  currentProfile: ProfileDocument | null
): number => {
  if (!currentProfile) {
    return 0;
  }

  const currentRole = String(currentProfile.role ?? "").trim().toLowerCase();
  const currentSkills = new Set(
    (currentProfile.skills ?? []).map((skill) => String(skill).trim().toLowerCase())
  );
  const sharedSkillsCount = (profile.skills ?? []).filter((skill) =>
    currentSkills.has(String(skill).trim().toLowerCase())
  ).length;
  const hasRoleMatch =
    currentRole && currentRole === String(profile.role ?? "").trim().toLowerCase();

  return Math.min(96, 35 + sharedSkillsCount * 12 + (hasRoleMatch ? 18 : 0));
};

export const getProfiles = asyncHandler(async (req: Request, res: Response) => {
  const userIdFilter =
    typeof req.query.userId === "string" ? req.query.userId.trim() : "";

  if (userIdFilter) {
    if (!isValidObjectId(userIdFilter)) {
      return res.status(400).json({ message: "Invalid userId filter" });
    }

    const profiles = await Profile.find({ userId: userIdFilter }).sort({ createdAt: -1 });

    res.status(200).json({
      profiles: profiles.map((profile) => ({
        ...profile.toObject(),
        userId: profile.userId.toString(),
      })),
      total: profiles.length,
    });
    return;
  }

  const ageRange = normalizeAgeFilterRange(
    parseAgeFilterValue(req.query.minAge, AGE_FILTER_MIN),
    parseAgeFilterValue(req.query.maxAge, AGE_FILTER_MAX)
  );

  const filters: Record<string, unknown> = {
    age: {
      $gte: ageRange.minAge,
      $lte: ageRange.maxAge,
    },
    avatarUrl: { $exists: true, $ne: "" },
    district: { $exists: true, $ne: "" },
    gender: { $exists: true, $in: genderOptions },
    name: { $exists: true, $ne: "" },
    role: { $exists: true, $ne: "" },
  };

  if (typeof req.query.district === "string" && req.query.district.trim()) {
    filters.district = new RegExp(`^${escapeRegExp(req.query.district.trim())}$`, "i");
  }

  if (typeof req.query.role === "string" && req.query.role.trim()) {
    filters.role = new RegExp(`^${escapeRegExp(req.query.role.trim())}$`, "i");
  }

  const requestedSkills = normalizeSkills(req.query.skills ?? req.query["skills[]"]);
  if (requestedSkills.length > 0) {
    filters.skills = { $in: requestedSkills };
  }

  let currentProfile: ProfileDocument | null = null;
  let activeInterestedIn: string[] = [];

  if (req.user?.id) {
    const [profile, interests] = await Promise.all([
      Profile.findOne({ userId: req.user.id }),
      Like.find({
        $or: [
          {
            status: { $in: ["accepted", "pending"] },
            userId: req.user.id,
          },
          {
            likedUserId: req.user.id,
            status: "accepted",
          },
        ],
      }).select("likedUserId userId"),
    ]);

    currentProfile = profile;

    const excludedUserIds = [
      req.user.id,
      ...interests.map((interest) =>
        interest.userId.toString() === req.user!.id
          ? interest.likedUserId.toString()
          : interest.userId.toString()
      ),
    ];
    filters.userId = { $nin: excludedUserIds };

    activeInterestedIn = getDefaultInterestedIn(currentProfile?.gender);
  }

  if (activeInterestedIn.length > 0) {
    filters.gender = { $in: activeInterestedIn };
  }

  const profiles = await Profile.find(filters).sort({ createdAt: -1 });

  const profilesWithScore = profiles
    .map((profile) => ({
      ...profile.toObject(),
      compatibilityScore: calculateCompatibilityScore(profile, currentProfile),
      userId: profile.userId.toString(),
    }))
    .sort((left, right) => {
      if (right.compatibilityScore !== left.compatibilityScore) {
        return right.compatibilityScore - left.compatibilityScore;
      }

      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });

  res.status(200).json({
    profiles: profilesWithScore,
    total: profilesWithScore.length,
  });
});

export const getProfileById = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const id = String(req.params.id);

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid profile id" });
    }

    const profile = await Profile.findById(id);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    res.status(200).json(profile);
  }
);

export const uploadProfilePhoto = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ message: "Please choose a profile photo to upload" });
  }

  const fileExtension = req.file.mimetype.split("/")[1] ?? "jpg";
  const objectKey = `profile-${req.user!.id}-${Date.now()}-${Math.round(Math.random() * 1e9)}.${fileExtension}`;
  const r2Client = getR2Client();

  await r2Client.send(
    new PutObjectCommand({
      Bucket: getR2BucketName(),
      Key: objectKey,
      Body: req.file.buffer,
      CacheControl: "public, max-age=31536000, immutable",
      ContentType: req.file.mimetype,
    })
  );

  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const avatarUrl = `${baseUrl}/api/profiles/photo/${encodeURIComponent(objectKey)}`;

  res.status(201).json({ avatarUrl });
});

export const getProfilePhoto = asyncHandler(
  async (req: Request<{ objectKey: string }>, res: Response) => {
    try {
      const r2Client = getR2Client();
      const response = await r2Client.send(
        new GetObjectCommand({
          Bucket: getR2BucketName(),
          Key: req.params.objectKey,
        })
      );

      if (!response.Body) {
        return res.status(404).json({ message: "Profile photo not found" });
      }

      const imageData = Buffer.from(await response.Body.transformToByteArray());

      res.setHeader("Cache-Control", response.CacheControl ?? "public, max-age=31536000, immutable");
      res.setHeader("Content-Type", response.ContentType ?? "application/octet-stream");
      res.status(200).send(imageData);
    } catch (error) {
      const missingObject =
        typeof error === "object" &&
        error !== null &&
        "name" in error &&
        error.name === "NoSuchKey";

      if (missingObject) {
        return res.status(404).json({ message: "Profile photo not found" });
      }

      throw error;
    }
  }
);

export const createOrUpdateProfile = asyncHandler(
  async (
    req: Request<Record<string, never>, unknown, ProfilePayloadInput>,
    res: Response
  ) => {
    const errors = validateProfilePayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors.join(". ") });
    }

    const payload = buildProfilePayload(req.body);
    const existingProfile = await Profile.findOne({ userId: req.user!.id });

    let profile;
    if (existingProfile) {
      Object.assign(existingProfile, payload);
      profile = await existingProfile.save();
    } else {
      profile = await Profile.create({
        ...payload,
        userId: req.user!.id,
      });
    }

    res.status(existingProfile ? 200 : 201).json(profile);
  }
);

export const updateProfile = asyncHandler(
  async (
    req: Request<Record<string, never>, unknown, ProfilePayloadInput>,
    res: Response
  ) => {
    const errors = validateProfilePayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors.join(". ") });
    }

    const existingProfile = await Profile.findOne({ userId: req.user!.id });
    if (!existingProfile) {
      return res.status(404).json({ message: "Create a profile before updating it" });
    }

    Object.assign(existingProfile, buildProfilePayload(req.body));
    const profile = await existingProfile.save();

    res.status(200).json(profile);
  }
);
