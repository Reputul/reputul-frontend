// ADDED (logo storage): what the backend accepts for a logo.
export const LOGO_ACCEPT = "image/png,image/jpeg";

/** Why this file can't be a logo, or null when it can. The backend checks the contents too. */
export function logoFileProblem(file) {
  if (!["image/png", "image/jpeg", "image/jpg"].includes(file.type)) return "Use a PNG or JPG picture.";
  if (file.size > 5 * 1024 * 1024) return "That picture is too big. Use one that's 5 MB or smaller.";
  return null;
}
