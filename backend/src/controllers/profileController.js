const Profile = require("../models/Profile");
const asyncHandler = require("../utils/asyncHandler");
const {
  buildProfilePayload,
  isValidObjectId,
  normalizeSkills,
  validateProfilePayload,
} = require("../utils/validators");

const getProfiles = asyncHandler(async (req, res) => {
  const filters = {};

  if (req.query.district) {
    filters.district = new RegExp(`^${String(req.query.district).trim()}$`, "i");
  }

  if (req.query.role) {
    filters.role = new RegExp(`^${String(req.query.role).trim()}$`, "i");
  }

  if (req.query.skills) {
    const skills = normalizeSkills(req.query.skills);
    if (skills.length > 0) {
      filters.skills = { $in: skills };
    }
  }

  if (req.query.userId) {
    if (!isValidObjectId(req.query.userId)) {
      return res.status(400).json({ message: "Invalid userId filter" });
    }
    filters.userId = req.query.userId;
  }

  const profiles = await Profile.find(filters).sort({ createdAt: -1 });

  res.status(200).json({
    total: profiles.length,
    profiles,
  });
});

const getProfileById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid profile id" });
  }

  const profile = await Profile.findById(id);
  if (!profile) {
    return res.status(404).json({ message: "Profile not found" });
  }

  res.status(200).json(profile);
});

const createOrUpdateProfile = asyncHandler(async (req, res) => {
  const errors = validateProfilePayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ message: errors.join(". ") });
  }

  const payload = buildProfilePayload(req.body);
  const existingProfile = await Profile.findOne({ userId: req.user.id });

  let profile;
  if (existingProfile) {
    Object.assign(existingProfile, payload);
    profile = await existingProfile.save();
  } else {
    profile = await Profile.create({
      ...payload,
      userId: req.user.id,
    });
  }

  res.status(existingProfile ? 200 : 201).json(profile);
});

const updateProfile = asyncHandler(async (req, res) => {
  const errors = validateProfilePayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ message: errors.join(". ") });
  }

  const existingProfile = await Profile.findOne({ userId: req.user.id });
  if (!existingProfile) {
    return res.status(404).json({ message: "Create a profile before updating it" });
  }

  Object.assign(existingProfile, buildProfilePayload(req.body));
  const profile = await existingProfile.save();

  res.status(200).json(profile);
});

module.exports = {
  createOrUpdateProfile,
  getProfileById,
  getProfiles,
  updateProfile,
};
