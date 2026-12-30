import type { SVGProps } from "react";
import {
  siAirtable,
  siAnthropic,
  siBitwarden,
  siCloudflare,
  siDiscord,
  siDocker,
  siGithub,
  siGmail,
  siGoogle,
  siGoogleanalytics,
  siGoogledocs,
  siGoogledrive,
  siGoogleforms,
  siGooglegemini,
  siGooglesheets,
  siHubspot,
  siHuggingface,
  siInstagram,
  siJsonwebtokens,
  siLangchain,
  siLinux,
  siMeta,
  siMongodb,
  siN8n,
  siNextdotjs,
  siNginx,
  siNotion,
  siObsidian,
  siOllama,
  siOpenapiinitiative,
  siOwasp,
  siPerplexity,
  siPostgresql,
  siPython,
  siReact,
  siReadthedocs,
  siRedis,
  siShopify,
  siStripe,
  siSupabase,
  siTelegram,
  siTypescript,
  siVercel,
  siWhatsapp,
  siWordpress,
  siX,
  siYoutube,
  siZapier,
} from "simple-icons";

export type BrandSlug =
  | "openai"
  | "slack"
  | "linkedin"
  | "google"
  | "gmail"
  | "whatsapp"
  | "telegram"
  | "notion"
  | "github"
  | "googledrive"
  | "googlesheets"
  | "googledocs"
  | "googleforms"
  | "googleanalytics"
  | "googlegemini"
  | "docker"
  | "cloudflare"
  | "vercel"
  | "airtable"
  | "wordpress"
  | "discord"
  | "supabase"
  | "mongodb"
  | "postgresql"
  | "n8n"
  | "instagram"
  | "x"
  | "openapi"
  | "anthropic"
  | "ollama"
  | "huggingface"
  | "perplexity"
  | "langchain"
  | "shopify"
  | "react"
  | "nextjs"
  | "typescript"
  | "python"
  | "linux"
  | "nginx"
  | "redis"
  | "zapier"
  | "meta"
  | "youtube"
  | "hubspot"
  | "stripe"
  | "jwt"
  | "readthedocs"
  | "owasp"
  | "bitwarden"
  | "obsidian";

interface IconEntry {
  title: string;
  path: string;
}

// Official brand silhouettes sourced from simple-icons@16.42.0.
// OpenAI, Slack, and LinkedIn were removed from simple-icons v16 due to trademark policy,
// so their authentic monochrome single-path SVG silhouettes are embedded directly here.
const BRAND_ICON_MAP = new Map<BrandSlug, IconEntry>([
  [
    "openai",
    {
      title: "OpenAI",
      path: "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z",
    },
  ],
  [
    "slack",
    {
      title: "Slack",
      path: "M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zm10.124 2.521a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.52 2.521h-2.522V8.834zm-1.268 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zm-2.523 10.124a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.52v-2.522h2.52zm0-1.268a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z",
    },
  ],
  [
    "linkedin",
    {
      title: "LinkedIn",
      path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
    },
  ],
  ["google", siGoogle],
  ["gmail", siGmail],
  ["whatsapp", siWhatsapp],
  ["telegram", siTelegram],
  ["notion", siNotion],
  ["github", siGithub],
  ["googledrive", siGoogledrive],
  ["googlesheets", siGooglesheets],
  ["googledocs", siGoogledocs],
  ["googleforms", siGoogleforms],
  ["googleanalytics", siGoogleanalytics],
  ["googlegemini", siGooglegemini],
  ["docker", siDocker],
  ["cloudflare", siCloudflare],
  ["vercel", siVercel],
  ["airtable", siAirtable],
  ["wordpress", siWordpress],
  ["discord", siDiscord],
  ["supabase", siSupabase],
  ["mongodb", siMongodb],
  ["postgresql", siPostgresql],
  ["n8n", siN8n],
  ["instagram", siInstagram],
  ["x", siX],
  ["openapi", siOpenapiinitiative],
  ["anthropic", siAnthropic],
  ["ollama", siOllama],
  ["huggingface", siHuggingface],
  ["perplexity", siPerplexity],
  ["langchain", siLangchain],
  ["shopify", siShopify],
  ["react", siReact],
  ["nextjs", siNextdotjs],
  ["typescript", siTypescript],
  ["python", siPython],
  ["linux", siLinux],
  ["nginx", siNginx],
  ["redis", siRedis],
  ["zapier", siZapier],
  ["meta", siMeta],
  ["youtube", siYoutube],
  ["hubspot", siHubspot],
  ["stripe", siStripe],
  ["jwt", siJsonwebtokens],
  ["readthedocs", siReadthedocs],
  ["owasp", siOwasp],
  ["bitwarden", siBitwarden],
  ["obsidian", siObsidian],
]);

export function resolveSocialBrand(label: string): BrandSlug | null {
  const key = label.trim().toLowerCase();
  if (key.includes("github")) return "github";
  if (key.includes("linkedin")) return "linkedin";
  if (key.includes("instagram")) return "instagram";
  if (key === "x" || key.includes("twitter")) return "x";
  if (key.includes("youtube")) return "youtube";
  if (key.includes("discord")) return "discord";
  if (key.includes("telegram")) return "telegram";
  if (key.includes("whatsapp")) return "whatsapp";
  return null;
}

export function BrandIcon({
  slug,
  className = "h-4 w-4",
  label,
  ...props
}: {
  slug: BrandSlug;
  className?: string;
  label?: string;
} & Omit<SVGProps<SVGSVGElement>, "viewBox" | "children">) {
  const icon = BRAND_ICON_MAP.get(slug);
  if (!icon) return null;

  const ariaLabel = label ?? icon.title;
  return (
    <svg
      role={label ? "img" : undefined}
      aria-label={label ? ariaLabel : undefined}
      aria-hidden={label ? undefined : true}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      {...props}
    >
      <path d={icon.path} />
    </svg>
  );
}
