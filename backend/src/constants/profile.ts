export const genderOptions = ["Male", "Female"] as const;

export type Gender = (typeof genderOptions)[number];
