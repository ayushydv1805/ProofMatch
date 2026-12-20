export type Profile = {
  full_name: string;
  email: string;
  college: string;
  degree: string;
  branch: string;
  graduation_year: string;
  experience_level: string;
  target_roles: string[];
  preferred_location: string;
};

export const EMPTY_PROFILE: Profile = {
  full_name: "",
  email: "",
  college: "",
  degree: "B.Tech",
  branch: "Computer Science & Engineering",
  graduation_year: "2029",
  experience_level: "Student / Fresher",
  target_roles: ["Software Development Engineer"],
  preferred_location: "India",
};

const STORAGE_KEY = "proofmatch.profile.v1";

export function readLocalProfile(): Profile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...EMPTY_PROFILE, ...JSON.parse(raw) } : EMPTY_PROFILE;
  } catch {
    return EMPTY_PROFILE;
  }
}

export function writeLocalProfile(profile: Profile) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}