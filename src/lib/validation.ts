import { z } from "zod";

const SAFE_SLUG_REGEX = /^[a-z0-9-]+$/;
const SAFE_PHONE_REGEX = /^[+0-9()\s.-]{7,25}$/;

/**
 * Only permits explicit http:// or https:// URLs.
 * Rejects javascript:, data:, vbscript:, file:, and protocol-relative URLs.
 */
const safeHttpUrlSchema = z
  .url({ message: "Must be a valid URL." })
  .max(2048)
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "URL must use http:// or https:// protocol." },
  );

/**
 * Permits ONLY relative `/api/media/<safe-key>` paths or explicit `https://`/`http://` URLs.
 * Rejects `javascript:`, `data:`, `vbscript:`, `//` protocol-relative URLs, and path traversal.
 */
const SAFE_MEDIA_PATH_REGEX =
  /^\/(?:api\/media|images\/defaults)\/[a-zA-Z0-9][a-zA-Z0-9._%-]{0,160}$/;

const SAFE_VIDEO_PATH_REGEX =
  /^\/videos\/[a-zA-Z0-9][a-zA-Z0-9._%-]{0,160}\.(?:mp4|webm)$/i;

export const safeVideoUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => {
      if (value.includes("..") || value.includes("\\") || value.includes("\0")) {
        return false;
      }
      if (SAFE_VIDEO_PATH_REGEX.test(value)) {
        return true;
      }
      try {
        const parsed = new URL(value);
        const lowerPath = parsed.pathname.toLowerCase();
        return (
          (parsed.protocol === "https:" || parsed.protocol === "http:") &&
          (lowerPath.endsWith(".mp4") || lowerPath.endsWith(".webm"))
        );
      } catch {
        return false;
      }
    },
    { message: "Video URL must be a .mp4 or .webm URL (or /videos/... path)." },
  );

export const safeImageUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => {
      if (value.includes("..") || value.includes("\\") || value.includes("\0")) {
        return false;
      }
      if (SAFE_MEDIA_PATH_REGEX.test(value)) {
        return true;
      }
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    {
      message:
        "Image URL must be an /api/media/... path or a valid https:// / http:// URL.",
    },
  );

export const inquirySchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.email({ message: "Invalid email address." }).trim().max(254),
    phone: z
      .string()
      .trim()
      .regex(SAFE_PHONE_REGEX, { message: "Invalid phone number format." })
      .optional(),
    scopes: z
      .array(z.string().trim().min(1).max(60))
      .min(1, { message: "Select at least one scope." })
      .max(6, { message: "Select at most 6 scopes." }),
    message: z.string().trim().min(10).max(5000),
    /** Bot honeypot — must remain empty. */
    website: z.string().max(0, { message: "Submission rejected." }).optional(),
  })
  .strict();

export const projectStatusSchema = z.enum([
  "SHIPPED",
  "IN_PROGRESS",
  "ARCHIVED",
]);

export const projectSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(SAFE_SLUG_REGEX, {
        message: "Slug may only contain lowercase letters, numbers, and hyphens.",
      }),
    title: z.string().trim().min(2).max(140),
    summary: z.string().trim().min(10).max(500),
    problem: z.string().trim().min(10).max(10000),
    solution: z.string().trim().min(10).max(10000),
    architecture: z.string().trim().min(10).max(10000),
    contribution: z.string().trim().min(10).max(10000),
    stackTags: z
      .array(z.string().trim().min(1).max(50))
      .min(1)
      .max(24),
    liveUrl: safeHttpUrlSchema.optional(),
    repoUrl: safeHttpUrlSchema.optional(),
    status: projectStatusSchema,
    featured: z.boolean(),
    sortOrder: z.number().int().min(0).max(10000),
    coverMediaId: z.cuid({ message: "Invalid coverMediaId." }).nullable().optional(),
    coverImageUrl: safeImageUrlSchema.nullable().optional(),
    coverVideoUrl: safeVideoUrlSchema.nullable().optional(),
    galleryMediaIds: z
      .array(z.cuid({ message: "Invalid gallery media ID." }))
      .max(20, { message: "Maximum 20 gallery images allowed." })
      .optional(),
    galleryUrls: z
      .array(safeImageUrlSchema)
      .max(20, { message: "Maximum 20 gallery URLs allowed." })
      .optional(),
  })
  .strict();

export const cuidIdSchema = z.cuid({ message: "Invalid record identifier." });

export const mfaVerifySchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(6)
      .max(20),
    mode: z.enum(["totp", "recovery"]).optional(),
  })
  .strict();

export const reauthSchema = z
  .object({
    password: z.string().min(1).max(128),
    totpCode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, { message: "TOTP code must be 6 digits." }),
  })
  .strict();

export const sessionDeleteSchema = z
  .object({
    mode: z.enum(["single", "others"]),
    sessionId: z.string().trim().min(1).max(128).optional(),
  })
  .strict();

export const socialLinkSchema = z
  .object({
    label: z.string().trim().min(1).max(40),
    href: safeHttpUrlSchema,
  })
  .strict();

export const settingsSchema = z
  .object({
    heroTitle: z.string().trim().min(2).max(120),
    heroSubtitle: z.string().trim().min(2).max(300),
    availabilityText: z.string().trim().min(2).max(160),
    availabilityActive: z.boolean(),
    heroPortraitUrl: safeImageUrlSchema.nullable().optional(),
    aboutMainImageUrl: safeImageUrlSchema.nullable().optional(),
    aboutSecondaryImageUrl: safeImageUrlSchema.nullable().optional(),
    contactPhotoUrl: safeImageUrlSchema.nullable().optional(),
    aboutJson: z.record(z.string(), z.unknown()),
    contactEmail: z
      .union([z.email().trim().max(254), z.literal("")])
      .optional(),
    socialLinksJson: z.array(socialLinkSchema).max(10),
  })
  .strict();

export const capabilitySchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    description: z.string().trim().min(5).max(1000),
    previewMediaId: z.cuid({ message: "Invalid previewMediaId." }).nullable().optional(),
    visualUrl: safeImageUrlSchema.nullable().optional(),
    sortOrder: z.number().int().min(0).max(10000),
  })
  .strict();

export const experienceSchema = z
  .object({
    organisation: z.string().trim().min(2).max(140),
    role: z.string().trim().min(2).max(140),
    periodLabel: z.string().trim().min(2).max(60),
    description: z.string().trim().min(5).max(2000),
    sortOrder: z.number().int().min(0).max(10000),
    verified: z.boolean(),
  })
  .strict();

export const inquiryStatusSchema = z.enum(["NEW", "REVIEWED", "ARCHIVED"]);

export const inquiryUpdateSchema = z
  .object({
    status: inquiryStatusSchema,
  })
  .strict();

export const mediaAltUpdateSchema = z
  .object({
    altText: z.string().trim().max(200),
  })
  .strict();

export type InquiryInput = z.infer<typeof inquirySchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
export type CapabilityInput = z.infer<typeof capabilitySchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
