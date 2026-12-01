export const LEGAL_VERSION = "2026-12-01";

export const LEGAL_OPERATORS = [
  "Arslon Rajabov",
  "Abdulaziz Yusupaliev",
] as const;

export const LEGAL_DOCUMENT_HASHES = {
  uz: "e4ebe7b99b0b6904169111f924a7bfafa321f91a9be835015c60a24d04578eeb",
  ru: "c72e02eb912efd848147013f661c6ed4c5fed56e7c5cf46f5efe3828e69d95e5",
  en: "0a8a6da7c315036510a2e9d545ddbf0e49bc11bac7b6b5e966516b8b1ca622e0",
} as const;

export function legalContact() {
  return {
    email: process.env.LEGAL_CONTACT_EMAIL?.trim() || null,
    address: process.env.LEGAL_CORRESPONDENCE_ADDRESS?.trim() || null,
  };
}
