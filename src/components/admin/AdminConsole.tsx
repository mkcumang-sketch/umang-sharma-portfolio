"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ImagePlus,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { ThemeToggle } from "@/components/portfolio/ThemeToggle";
import { ImageMapTab, type ImageMapSlot } from "./ImageMapTab";
import {
  ImagePickerModal,
  uploadMediaWithProgress,
  type PickerMediaAsset,
  type TargetAspect,
} from "./ImagePickerModal";
import { ImageSlotPicker } from "./ImageSlotPicker";

type TabId =
  | "overview"
  | "projects"
  | "media"
  | "capabilities"
  | "experience"
  | "settings"
  | "inquiries"
  | "security"
  | "audit";

type SettingsSlotKey =
  | "heroPortraitUrl"
  | "aboutMainImageUrl"
  | "aboutSecondaryImageUrl"
  | "contactPhotoUrl";

const SETTINGS_SLOTS: Array<{
  key: SettingsSlotKey;
  label: string;
  aspect: TargetAspect;
  recommendedSize: string;
}> = [
  {
    key: "heroPortraitUrl",
    label: "Hero Portrait",
    aspect: "4/5",
    recommendedSize: "1200×1500",
  },
  {
    key: "aboutMainImageUrl",
    label: "About Main Image",
    aspect: "4/5",
    recommendedSize: "1200×1500",
  },
  {
    key: "aboutSecondaryImageUrl",
    label: "About Secondary Image",
    aspect: "4/5",
    recommendedSize: "1200×1500",
  },
  {
    key: "contactPhotoUrl",
    label: "Contact Photo",
    aspect: "4/5",
    recommendedSize: "1200×1500",
  },
];

function formatAspectHint(width: number, height: number): string {
  if (!width || !height) return "—";
  const r = width / height;
  if (Math.abs(r - 0.8) < 0.08) return "4:5";
  if (Math.abs(r - 0.75) < 0.06) return "3:4";
  if (Math.abs(r - 1.6) < 0.1) return "16:10";
  if (Math.abs(r - 1.78) < 0.1) return "16:9";
  if (Math.abs(r - 1) < 0.08) return "1:1";
  return `${r.toFixed(2)}:1`;
}

const SIDEBAR_ITEMS: Array<{ id: TabId; label: string }> = [
  { id: "overview", label: "OVERVIEW" },
  { id: "media", label: "IMAGES / MEDIA" },
  { id: "projects", label: "PROJECTS" },
  { id: "capabilities", label: "CAPABILITIES" },
  { id: "experience", label: "EXPERIENCE" },
  { id: "settings", label: "SETTINGS" },
  { id: "inquiries", label: "INQUIRIES" },
  { id: "security", label: "SECURITY & SESSIONS" },
  { id: "audit", label: "AUDIT LOGS" },
];

async function readApiError(res: Response, fallback: string): Promise<string> {
  const payload = (await res.json().catch(() => null)) as {
    message?: string;
    error?: string;
  } | null;
  if (payload?.message) return `${payload.message} (${res.status})`;
  if (payload?.error) return `${payload.error} (${res.status})`;
  return `${fallback} (HTTP ${res.status})`;
}

interface ProjectRecord {
  id: string;
  slug: string;
  title: string;
  summary: string;
  problem: string;
  solution: string;
  architecture: string;
  contribution: string;
  stackTags: string[];
  liveUrl: string | null;
  repoUrl: string | null;
  status: "SHIPPED" | "IN_PROGRESS" | "ARCHIVED";
  featured: boolean;
  sortOrder: number;
  coverMediaId: string | null;
  coverImageUrl?: string | null;
  coverVideoUrl?: string | null;
  galleryMediaIds?: string[];
  galleryUrls?: string[];
  updatedAt?: string;
}

interface CapabilityRecord {
  id: string;
  title: string;
  description: string;
  previewMediaId: string | null;
  visualUrl?: string | null;
  sortOrder: number;
  updatedAt?: string;
}

interface ExperienceRecord {
  id: string;
  organisation: string;
  role: string;
  periodLabel: string;
  description: string;
  sortOrder: number;
  verified: boolean;
}

interface InquiryRecord {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  scopes: string[];
  message: string;
  status: "NEW" | "REVIEWED" | "ARCHIVED";
  createdAt: string;
}

interface SessionRecord {
  id: string;
  maskedId: string;
  ipHashLabel: string;
  userAgent: string;
  createdAt: string;
  lastReauthAt: string | null;
  isCurrent: boolean;
}

interface AuditRecord {
  id: string;
  actorEmail: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  riskReason: string | null;
  createdAt: string;
}

interface SiteSettingsRecord {
  heroTitle: string;
  heroSubtitle: string;
  availabilityText: string;
  availabilityActive: boolean;
  heroPortraitUrl?: string | null;
  aboutMainImageUrl?: string | null;
  aboutSecondaryImageUrl?: string | null;
  contactPhotoUrl?: string | null;
  aboutJson: Record<string, unknown>;
  contactEmail: string;
  socialLinksJson: Array<{ label: string; href: string }>;
  updatedAt?: string;
}

interface PickerConfig {
  open: boolean;
  title: string;
  aspectRatio: TargetAspect;
  selectedId: string | null;
  onSelect: (asset: PickerMediaAsset) => void;
}

export function AdminConsole() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Data states
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [media, setMedia] = useState<PickerMediaAsset[]>([]);
  const [capabilities, setCapabilities] = useState<CapabilityRecord[]>([]);
  const [experiences, setExperiences] = useState<ExperienceRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState<string>("ALL");
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditRecord[]>([]);
  const [chainValid, setChainValid] = useState<boolean | null>(null);
  const [brokenAtId, setBrokenAtId] = useState<string | null>(null);
  const [riskFilter, setRiskFilter] = useState<string>("ALL");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [settings, setSettings] = useState<SiteSettingsRecord>({
    heroTitle: "UMANG SHARMA",
    heroSubtitle:
      "Systems Builder · AI Automation & Workflow Engineer · Shopify Technical Developer",
    availabilityText: "AVAILABLE FOR SELECT SYSTEMS & AUTOMATION WORK",
    availabilityActive: true,
    aboutJson: {},
    contactEmail: "",
    socialLinksJson: [
      { label: "GITHUB", href: "https://github.com/mkcumang-sketch" },
    ],
  });

  // Upload states for Media Library
  const [mediaView, setMediaView] = useState<"map" | "library">("map");
  const [uploadAltText, setUploadAltText] = useState("");
  const [mediaDragging, setMediaDragging] = useState(false);
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaProgress, setMediaProgress] = useState(0);
  const [altDrafts, setAltDrafts] = useState<Record<string, string>>({});

  // Picker modal state
  const [picker, setPicker] = useState<PickerConfig>({
    open: false,
    title: "Select Image",
    aspectRatio: "16/10",
    selectedId: null,
    onSelect: () => undefined,
  });

  // Form states
  const [editingProject, setEditingProject] =
    useState<Partial<ProjectRecord> | null>(null);
  const [editingCapId, setEditingCapId] = useState<string | null>(null);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [stackTagsText, setStackTagsText] = useState("");
  const [newCap, setNewCap] = useState<{
    title: string;
    description: string;
    previewMediaId: string | null;
    visualUrl: string | null;
    sortOrder: number;
  }>({
    title: "",
    description: "",
    previewMediaId: null,
    visualUrl: null,
    sortOrder: 0,
  });
  const [newExp, setNewExp] = useState({
    organisation: "",
    role: "",
    periodLabel: "",
    description: "",
    sortOrder: 0,
    verified: false,
  });

  const findAsset = useCallback(
    (id: string | null | undefined) =>
      id ? media.find((item) => item.id === id) ?? null : null,
    [media],
  );

  const adminFetch = useCallback(
    async (
      url: string,
      init?: RequestInit,
      _retryAction?: () => Promise<void>,
    ): Promise<Response | null> => {
      void _retryAction;
      const response = await fetch(url, init);
      if (response.status === 401) {
        router.push("/admin/login");
        return null;
      }
      return response;
    },
    [router],
  );

  const loadMedia = useCallback(async () => {
    const res = await adminFetch("/api/admin/media");
    if (res?.ok) {
      const d = (await res.json()) as { assets: PickerMediaAsset[] };
      setMedia(d.assets ?? []);
    }
  }, [adminFetch]);

  const loadTabData = useCallback(
    async (tab: TabId) => {
      setErrorMessage(null);
      try {
        if (tab === "overview" || tab === "projects") {
          const [projRes] = await Promise.all([
            adminFetch("/api/admin/projects"),
            loadMedia(),
          ]);
          if (projRes?.ok) {
            const d = (await projRes.json()) as { projects: ProjectRecord[] };
            setProjects(d.projects ?? []);
          }
        }
        if (tab === "overview" || tab === "inquiries") {
          const q = inquiryFilter !== "ALL" ? `?status=${inquiryFilter}` : "";
          const res = await adminFetch(`/api/admin/inquiries${q}`);
          if (res?.ok) {
            const d = (await res.json()) as { inquiries: InquiryRecord[] };
            setInquiries(d.inquiries ?? []);
          }
        }
        if (tab === "overview" || tab === "capabilities") {
          const [res] = await Promise.all([
            adminFetch("/api/admin/capabilities"),
            loadMedia(),
          ]);
          if (res?.ok) {
            const d = (await res.json()) as { capabilities: CapabilityRecord[] };
            setCapabilities(d.capabilities ?? []);
          }
        }
        if (tab === "overview" || tab === "experience") {
          const res = await adminFetch("/api/admin/experience");
          if (res?.ok) {
            const d = (await res.json()) as { experiences: ExperienceRecord[] };
            setExperiences(d.experiences ?? []);
          }
        }
        if (tab === "media") {
          const [projRes, capRes, setRes] = await Promise.all([
            adminFetch("/api/admin/projects"),
            adminFetch("/api/admin/capabilities"),
            adminFetch("/api/admin/settings"),
            loadMedia(),
          ]);
          if (projRes?.ok) {
            const d = (await projRes.json()) as { projects: ProjectRecord[] };
            setProjects(d.projects ?? []);
          }
          if (capRes?.ok) {
            const d = (await capRes.json()) as { capabilities: CapabilityRecord[] };
            setCapabilities(d.capabilities ?? []);
          }
          if (setRes?.ok) {
            const d = (await setRes.json()) as {
              settings: SiteSettingsRecord | null;
            };
            if (d.settings) {
              setSettings({
                heroTitle: d.settings.heroTitle,
                heroSubtitle: d.settings.heroSubtitle,
                availabilityText: d.settings.availabilityText,
                availabilityActive: d.settings.availabilityActive,
                heroPortraitUrl: d.settings.heroPortraitUrl ?? null,
                aboutMainImageUrl: d.settings.aboutMainImageUrl ?? null,
                aboutSecondaryImageUrl: d.settings.aboutSecondaryImageUrl ?? null,
                contactPhotoUrl: d.settings.contactPhotoUrl ?? null,
                aboutJson: d.settings.aboutJson ?? {},
                contactEmail: d.settings.contactEmail ?? "",
                socialLinksJson: Array.isArray(d.settings.socialLinksJson)
                  ? d.settings.socialLinksJson
                  : [],
                updatedAt: d.settings.updatedAt,
              });
            }
          }
        }
        if (tab === "settings") {
          const [res] = await Promise.all([
            adminFetch("/api/admin/settings"),
            loadMedia(),
          ]);
          if (res?.ok) {
            const d = (await res.json()) as {
              settings: SiteSettingsRecord | null;
            };
            if (d.settings) {
              setSettings({
                heroTitle: d.settings.heroTitle,
                heroSubtitle: d.settings.heroSubtitle,
                availabilityText: d.settings.availabilityText,
                availabilityActive: d.settings.availabilityActive,
                heroPortraitUrl: d.settings.heroPortraitUrl ?? null,
                aboutMainImageUrl: d.settings.aboutMainImageUrl ?? null,
                aboutSecondaryImageUrl: d.settings.aboutSecondaryImageUrl ?? null,
                contactPhotoUrl: d.settings.contactPhotoUrl ?? null,
                aboutJson: d.settings.aboutJson ?? {},
                contactEmail: d.settings.contactEmail ?? "",
                socialLinksJson: Array.isArray(d.settings.socialLinksJson)
                  ? d.settings.socialLinksJson
                  : [],
                updatedAt: d.settings.updatedAt,
              });
            }
          }
        }
        if (tab === "security") {
          const res = await adminFetch("/api/admin/sessions");
          if (res?.ok) {
            const d = (await res.json()) as { sessions: SessionRecord[] };
            setSessions(d.sessions ?? []);
          }
        }
        if (tab === "overview" || tab === "audit") {
          const q = riskFilter !== "ALL" ? `?riskLevel=${riskFilter}` : "";
          const res = await adminFetch(`/api/admin/audit${q}`);
          if (res?.ok) {
            const d = (await res.json()) as {
              entries: AuditRecord[];
              chainValid: boolean;
              brokenAtId: string | null;
            };
            setAuditEntries(d.entries ?? []);
            setChainValid(d.chainValid);
            setBrokenAtId(d.brokenAtId);
          }
        }
      } catch {
        setErrorMessage("Failed to load data. Confirm database connection.");
      }
    },
    [adminFetch, inquiryFilter, loadMedia, riskFilter],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTabData(activeTab);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activeTab, loadTabData]);

  async function handleSignOut() {
    await fetch("/api/auth/sign-out", { method: "POST" }).catch(() => undefined);
    router.push("/admin/login");
  }

  function openPicker(config: Omit<PickerConfig, "open">) {
    setPicker({ ...config, open: true });
  }

  function buildSettingsPayload(s: SiteSettingsRecord) {
    return {
      heroTitle: s.heroTitle.trim() || "UMANG SHARMA",
      heroSubtitle:
        s.heroSubtitle.trim() ||
        "Systems Builder · AI Automation & Workflow Engineer",
      availabilityText:
        s.availabilityText.trim() ||
        "AVAILABLE FOR SELECT SYSTEMS & AUTOMATION WORK",
      availabilityActive: Boolean(s.availabilityActive),
      heroPortraitUrl: s.heroPortraitUrl?.trim() || null,
      aboutMainImageUrl: s.aboutMainImageUrl?.trim() || null,
      aboutSecondaryImageUrl: s.aboutSecondaryImageUrl?.trim() || null,
      contactPhotoUrl: s.contactPhotoUrl?.trim() || null,
      aboutJson:
        s.aboutJson && typeof s.aboutJson === "object" && !Array.isArray(s.aboutJson)
          ? s.aboutJson
          : {},
      contactEmail: s.contactEmail?.trim() ?? "",
      socialLinksJson: Array.isArray(s.socialLinksJson)
        ? s.socialLinksJson
            .filter((item) => item.label?.trim() && item.href?.trim())
            .map((item) => ({
              label: item.label.trim(),
              href: item.href.trim(),
            }))
        : [],
    };
  }

  // Assign an image quickly to a SiteSettings slot directly from Media Library or Image Map
  async function persistSettingsSlot(
    slotKey: SettingsSlotKey,
    nextUrl: string | null,
  ): Promise<{ ok: boolean; message: string }> {
    const nextSettings: SiteSettingsRecord = {
      ...settings,
      ...(slotKey === "heroPortraitUrl" ? { heroPortraitUrl: nextUrl } : {}),
      ...(slotKey === "aboutMainImageUrl"
        ? { aboutMainImageUrl: nextUrl }
        : {}),
      ...(slotKey === "aboutSecondaryImageUrl"
        ? { aboutSecondaryImageUrl: nextUrl }
        : {}),
      ...(slotKey === "contactPhotoUrl" ? { contactPhotoUrl: nextUrl } : {}),
    };

    const res = await adminFetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildSettingsPayload(nextSettings)),
    });
    if (!res) return { ok: false, message: "Session expired — please sign in again." };
    if (!res.ok) {
      const msg = await readApiError(res, "Failed to update image slot.");
      setErrorMessage(msg);
      return { ok: false, message: msg };
    }
    const data = (await res.json().catch(() => null)) as {
      settings?: SiteSettingsRecord;
    } | null;
    setSettings({
      ...nextSettings,
      updatedAt: data?.settings?.updatedAt ?? new Date().toISOString(),
    });
    setStatusMessage("Image slot saved & live site revalidated.");
    return { ok: true, message: "Saved & live site updated." };
  }

  async function assignToSettingsSlot(
    slotKey: SettingsSlotKey,
    asset: PickerMediaAsset,
  ) {
    setErrorMessage(null);
    setStatusMessage(null);
    await persistSettingsSlot(slotKey, asset.url);
  }

  async function persistProjectCover(
    project: ProjectRecord,
    nextUrl: string | null,
    asset?: PickerMediaAsset,
  ): Promise<{ ok: boolean; message: string }> {
    const payload = {
      slug: project.slug,
      title: project.title,
      summary: project.summary,
      problem: project.problem,
      solution: project.solution,
      architecture: project.architecture,
      contribution: project.contribution,
      stackTags: project.stackTags.length > 0 ? project.stackTags : ["System"],
      ...(project.liveUrl?.trim() ? { liveUrl: project.liveUrl.trim() } : {}),
      ...(project.repoUrl?.trim() ? { repoUrl: project.repoUrl.trim() } : {}),
      status: project.status,
      featured: Boolean(project.featured),
      sortOrder: Number(project.sortOrder ?? 0),
      coverMediaId: asset ? asset.id : nextUrl ? null : null,
      coverImageUrl: nextUrl,
      coverVideoUrl: project.coverVideoUrl?.trim() || null,
      galleryMediaIds: project.galleryMediaIds ?? [],
      galleryUrls: project.galleryUrls ?? [],
    };
    const res = await adminFetch(`/api/admin/projects/${project.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res) return { ok: false, message: "Session expired — please sign in again." };
    if (!res.ok) {
      const msg = await readApiError(res, "Failed to update project cover.");
      setErrorMessage(msg);
      return { ok: false, message: msg };
    }
    const data = (await res.json().catch(() => null)) as {
      project?: ProjectRecord;
    } | null;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === project.id
          ? {
              ...p,
              coverMediaId: payload.coverMediaId,
              coverImageUrl: nextUrl,
              updatedAt: data?.project?.updatedAt ?? new Date().toISOString(),
            }
          : p,
      ),
    );
    setStatusMessage(`Updated cover for ${project.title}.`);
    return { ok: true, message: "Saved & live site updated." };
  }

  async function persistCapabilityVisual(
    cap: CapabilityRecord,
    nextUrl: string | null,
    asset?: PickerMediaAsset,
  ): Promise<{ ok: boolean; message: string }> {
    const payload = {
      title: cap.title,
      description: cap.description,
      previewMediaId: asset ? asset.id : nextUrl ? null : null,
      visualUrl: nextUrl,
      sortOrder: Number(cap.sortOrder ?? 0),
    };
    const res = await adminFetch(`/api/admin/capabilities/${cap.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res) return { ok: false, message: "Session expired — please sign in again." };
    if (!res.ok) {
      const msg = await readApiError(res, "Failed to update capability visual.");
      setErrorMessage(msg);
      return { ok: false, message: msg };
    }
    const data = (await res.json().catch(() => null)) as {
      capability?: CapabilityRecord;
    } | null;
    setCapabilities((prev) =>
      prev.map((c) =>
        c.id === cap.id
          ? {
              ...c,
              previewMediaId: payload.previewMediaId,
              visualUrl: nextUrl,
              updatedAt: data?.capability?.updatedAt ?? new Date().toISOString(),
            }
          : c,
      ),
    );
    setStatusMessage(`Updated visual for ${cap.title}.`);
    return { ok: true, message: "Saved & live site updated." };
  }

  function getSettingsSlotUrl(slotKey: SettingsSlotKey): string | null {
    if (slotKey === "heroPortraitUrl") return settings.heroPortraitUrl ?? null;
    if (slotKey === "aboutMainImageUrl") return settings.aboutMainImageUrl ?? null;
    if (slotKey === "aboutSecondaryImageUrl")
      return settings.aboutSecondaryImageUrl ?? null;
    return settings.contactPhotoUrl ?? null;
  }

  function setSettingsSlotUrl(slotKey: SettingsSlotKey, value: string | null) {
    setSettings({
      ...settings,
      ...(slotKey === "heroPortraitUrl" ? { heroPortraitUrl: value } : {}),
      ...(slotKey === "aboutMainImageUrl" ? { aboutMainImageUrl: value } : {}),
      ...(slotKey === "aboutSecondaryImageUrl"
        ? { aboutSecondaryImageUrl: value }
        : {}),
      ...(slotKey === "contactPhotoUrl" ? { contactPhotoUrl: value } : {}),
    });
  }

  // Project save/delete + gallery reorder
  function moveGalleryItem(index: number, direction: -1 | 1) {
    if (!editingProject) return;
    const current = [...(editingProject.galleryMediaIds ?? [])];
    const target = index + direction;
    if (target < 0 || target >= current.length) return;
    const item = current.splice(index, 1)[0];
    if (!item) return;
    current.splice(target, 0, item);
    setEditingProject({ ...editingProject, galleryMediaIds: current });
  }

  async function saveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingProject) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setSavingForm(true);

    try {
      const tags = stackTagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        slug: (editingProject.slug ?? "").trim().toLowerCase(),
        title: (editingProject.title ?? "").trim(),
        summary: (editingProject.summary ?? "").trim(),
        problem: (editingProject.problem ?? "").trim(),
        solution: (editingProject.solution ?? "").trim(),
        architecture: (editingProject.architecture ?? "").trim(),
        contribution: (editingProject.contribution ?? "").trim(),
        stackTags: tags,
        ...(editingProject.liveUrl?.trim()
          ? { liveUrl: editingProject.liveUrl.trim() }
          : {}),
        ...(editingProject.repoUrl?.trim()
          ? { repoUrl: editingProject.repoUrl.trim() }
          : {}),
        status: editingProject.status ?? "IN_PROGRESS",
        featured: Boolean(editingProject.featured),
        sortOrder: Number.isFinite(Number(editingProject.sortOrder))
          ? Math.max(0, Math.trunc(Number(editingProject.sortOrder)))
          : 0,
        coverMediaId: editingProject.coverMediaId ?? null,
        coverImageUrl: editingProject.coverImageUrl?.trim() || null,
        coverVideoUrl: editingProject.coverVideoUrl?.trim() || null,
        galleryMediaIds: editingProject.galleryMediaIds ?? [],
        galleryUrls: editingProject.galleryUrls ?? [],
      };

      const isEdit = Boolean(editingProject.id);
      const url = isEdit
        ? `/api/admin/projects/${editingProject.id}`
        : "/api/admin/projects";
      const res = await adminFetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res) return;
      if (!res.ok) {
        setErrorMessage(await readApiError(res, "Failed to save project."));
        return;
      }

      setEditingProject(null);
      setStatusMessage(
        isEdit
          ? "Project updated & live site revalidated."
          : "Project created & live site revalidated.",
      );
      await loadTabData("projects");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Network error while saving project.",
      );
    } finally {
      setSavingForm(false);
    }
  }

  async function deleteProject(id: string) {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await adminFetch(`/api/admin/projects/${id}`, {
      method: "DELETE",
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to delete project."));
      return;
    }
    setStatusMessage("Project deleted & live site revalidated.");
    await loadTabData("projects");
  }

  // Media Library drag-and-drop upload with live progress
  async function handleMediaFile(file: File | undefined) {
    if (!file) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setMediaUploading(true);
    setMediaProgress(0);
    try {
      const { asset } = await uploadMediaWithProgress(
        file,
        uploadAltText,
        setMediaProgress,
      );
      setMedia((prev) => [asset, ...prev]);
      setUploadAltText("");
      setStatusMessage("SANITIZED WEBP · EXIF STRIPPED — Upload complete.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setMediaUploading(false);
      setMediaProgress(0);
    }
  }

  async function saveAltText(id: string, altText: string) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/media/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ altText }),
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to update alt text."));
      return;
    }
    setMedia((prev) =>
      prev.map((item) => (item.id === id ? { ...item, altText } : item)),
    );
    setStatusMessage("Alt text updated & live site revalidated.");
  }

  async function deleteMedia(id: string) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/media/${id}`, {
      method: "DELETE",
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to delete media asset."));
      return;
    }
    setStatusMessage("Media asset deleted & live site revalidated.");
    await loadMedia();
  }

  // Capabilities (create + update)
  async function saveCapability(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSavingForm(true);
    try {
      const payload = {
        title: newCap.title.trim(),
        description: newCap.description.trim(),
        previewMediaId: newCap.previewMediaId ?? null,
        visualUrl: newCap.visualUrl?.trim() || null,
        sortOrder: Number.isFinite(Number(newCap.sortOrder))
          ? Math.max(0, Math.trunc(Number(newCap.sortOrder)))
          : 0,
      };
      const isEdit = Boolean(editingCapId);
      const res = await adminFetch(
        isEdit ? `/api/admin/capabilities/${editingCapId}` : "/api/admin/capabilities",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!res) return;
      if (!res.ok) {
        setErrorMessage(
          await readApiError(
            res,
            isEdit ? "Failed to update capability." : "Failed to add capability.",
          ),
        );
        return;
      }
      setEditingCapId(null);
      setNewCap({
        title: "",
        description: "",
        previewMediaId: null,
        visualUrl: null,
        sortOrder: 0,
      });
      setStatusMessage(
        isEdit
          ? "Capability updated & live site revalidated."
          : "Capability added & live site revalidated.",
      );
      await loadTabData("capabilities");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Network error while saving capability.",
      );
    } finally {
      setSavingForm(false);
    }
  }

  async function deleteCapability(id: string) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/capabilities/${id}`, {
      method: "DELETE",
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to delete capability."));
      return;
    }
    setStatusMessage("Capability deleted & live site revalidated.");
    await loadTabData("capabilities");
  }

  // Experience (create + update)
  async function saveExperience(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSavingForm(true);
    try {
      const payload = {
        organisation: newExp.organisation.trim(),
        role: newExp.role.trim(),
        periodLabel: newExp.periodLabel.trim(),
        description: newExp.description.trim(),
        sortOrder: Number.isFinite(Number(newExp.sortOrder))
          ? Math.max(0, Math.trunc(Number(newExp.sortOrder)))
          : 0,
        verified: Boolean(newExp.verified),
      };
      const isEdit = Boolean(editingExpId);
      const res = await adminFetch(
        isEdit ? `/api/admin/experience/${editingExpId}` : "/api/admin/experience",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!res) return;
      if (!res.ok) {
        setErrorMessage(
          await readApiError(
            res,
            isEdit ? "Failed to update experience." : "Failed to add experience entry.",
          ),
        );
        return;
      }
      setEditingExpId(null);
      setNewExp({
        organisation: "",
        role: "",
        periodLabel: "",
        description: "",
        sortOrder: 0,
        verified: false,
      });
      setStatusMessage(
        isEdit
          ? "Experience updated & live site revalidated."
          : "Experience added & live site revalidated.",
      );
      await loadTabData("experience");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Network error while saving experience.",
      );
    } finally {
      setSavingForm(false);
    }
  }

  async function deleteExperience(id: string) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/experience/${id}`, {
      method: "DELETE",
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to delete experience."));
      return;
    }
    setStatusMessage("Experience deleted & live site revalidated.");
    await loadTabData("experience");
  }

  // Settings
  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSavingForm(true);
    try {
      const res = await adminFetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSettingsPayload(settings)),
      });
      if (!res) return;
      if (!res.ok) {
        setErrorMessage(await readApiError(res, "Failed to update settings."));
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        settings?: SiteSettingsRecord;
      } | null;
      if (data?.settings?.updatedAt) {
        setSettings((prev) => ({
          ...prev,
          updatedAt: data.settings!.updatedAt,
        }));
      }
      setStatusMessage("Site settings & image slots saved & live site revalidated.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Network error while saving settings.",
      );
    } finally {
      setSavingForm(false);
    }
  }

  // Inquiries
  async function updateInquiryStatus(
    id: string,
    status: "NEW" | "REVIEWED" | "ARCHIVED",
  ) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to update inquiry status."));
      return;
    }
    setStatusMessage(`Inquiry marked ${status}.`);
    await loadTabData("inquiries");
  }

  async function deleteInquiry(id: string) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/inquiries/${id}`, {
      method: "DELETE",
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to delete inquiry."));
      return;
    }
    setStatusMessage("Inquiry deleted.");
    await loadTabData("inquiries");
  }

  // Security & Sessions
  async function revokeOtherSessions() {
    setErrorMessage(null);
    const res = await adminFetch("/api/admin/sessions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "others" }),
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to revoke other sessions."));
      return;
    }
    setStatusMessage("All other sessions revoked.");
    await loadTabData("security");
  }

  async function revokeSingleSession(sessionId: string) {
    setErrorMessage(null);
    const res = await adminFetch("/api/admin/sessions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "single", sessionId }),
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to revoke session."));
      return;
    }
    setStatusMessage("Session revoked.");
    await loadTabData("security");
  }

  async function regenerateRecoveryCodes() {
    setErrorMessage(null);
    const res = await adminFetch("/api/admin/mfa/recovery-codes", {
      method: "POST",
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage(await readApiError(res, "Failed to regenerate recovery codes."));
      return;
    }
    const d = (await res.json()) as { recoveryCodes?: string[] };
    if (Array.isArray(d.recoveryCodes)) {
      setRecoveryCodes(d.recoveryCodes);
      setStatusMessage("Recovery codes regenerated.");
    }
  }

  // Build complete Site Image Map slots (Global + Meta + every Project + every Capability)
  const imageMapSlots: ImageMapSlot[] = [
    {
      id: "slot-hero-portrait",
      pageLabel: "Home → Hero Section",
      sectionLabel: "Hero Portrait",
      currentUrl: settings.heroPortraitUrl ?? null,
      defaultUrl: null,
      aspectHint: "4:5 · 1200×1500",
      aspectClass: "aspect-[4/5]",
      status: settings.heroPortraitUrl ? "ACTIVE" : "EMPTY",
      updatedAt: settings.updatedAt ?? null,
      onReplace: (nextUrl) => persistSettingsSlot("heroPortraitUrl", nextUrl),
      onOpenLibrary: () =>
        openPicker({
          title: "Select Hero Portrait",
          aspectRatio: "4/5",
          selectedId: null,
          onSelect: (asset) => void persistSettingsSlot("heroPortraitUrl", asset.url),
        }),
    },
    {
      id: "slot-about-main",
      pageLabel: "About / Home → Split 01",
      sectionLabel: "About Main Frame",
      currentUrl: settings.aboutMainImageUrl ?? null,
      defaultUrl: "/images/defaults/about-main.webp",
      aspectHint: "4:5 · 1200×1500",
      aspectClass: "aspect-[4/5]",
      status: settings.aboutMainImageUrl ? "ACTIVE" : "DEFAULT",
      updatedAt: settings.updatedAt ?? null,
      onReplace: (nextUrl) => persistSettingsSlot("aboutMainImageUrl", nextUrl),
      onOpenLibrary: () =>
        openPicker({
          title: "Select About Main Frame",
          aspectRatio: "4/5",
          selectedId: null,
          onSelect: (asset) => void persistSettingsSlot("aboutMainImageUrl", asset.url),
        }),
    },
    {
      id: "slot-about-secondary",
      pageLabel: "About / Home → Split 02",
      sectionLabel: "About Secondary Frame",
      currentUrl: settings.aboutSecondaryImageUrl ?? null,
      defaultUrl: "/images/defaults/about-secondary.webp",
      aspectHint: "4:5 · 1200×1500",
      aspectClass: "aspect-[4/5]",
      status: settings.aboutSecondaryImageUrl ? "ACTIVE" : "DEFAULT",
      updatedAt: settings.updatedAt ?? null,
      onReplace: (nextUrl) =>
        persistSettingsSlot("aboutSecondaryImageUrl", nextUrl),
      onOpenLibrary: () =>
        openPicker({
          title: "Select About Secondary Frame",
          aspectRatio: "4/5",
          selectedId: null,
          onSelect: (asset) =>
            void persistSettingsSlot("aboutSecondaryImageUrl", asset.url),
        }),
    },
    {
      id: "slot-contact-photo",
      pageLabel: "Contact / Home → Inquiry Panel",
      sectionLabel: "Contact Photo",
      currentUrl: settings.contactPhotoUrl ?? null,
      defaultUrl: "/images/defaults/contact-ambient.webp",
      aspectHint: "4:5 · 1200×1500",
      aspectClass: "aspect-[4/5]",
      status: settings.contactPhotoUrl ? "ACTIVE" : "DEFAULT",
      updatedAt: settings.updatedAt ?? null,
      onReplace: (nextUrl) => persistSettingsSlot("contactPhotoUrl", nextUrl),
      onOpenLibrary: () =>
        openPicker({
          title: "Select Contact Photo",
          aspectRatio: "4/5",
          selectedId: null,
          onSelect: (asset) => void persistSettingsSlot("contactPhotoUrl", asset.url),
        }),
    },
    ...projects.map((p, idx): ImageMapSlot => {
      const explicitUrl = p.coverImageUrl ?? findAsset(p.coverMediaId)?.url ?? null;
      const defaultUrl = `/images/defaults/project-${String((idx % 13) + 1).padStart(2, "0")}.webp`;
      return {
        id: `project-cover-${p.id}`,
        pageLabel: `Work → /work/${p.slug}`,
        sectionLabel: `${p.title} Cover`,
        currentUrl: explicitUrl,
        defaultUrl,
        aspectHint: "16:10 · 1600×1000",
        aspectClass: "aspect-[16/10]",
        status: explicitUrl ? "ACTIVE" : "DEFAULT",
        updatedAt: p.updatedAt ?? null,
        onReplace: (nextUrl, asset) => persistProjectCover(p, nextUrl, asset),
        onOpenLibrary: () =>
          openPicker({
            title: `Cover for ${p.title}`,
            aspectRatio: "16/10",
            selectedId: p.coverMediaId,
            onSelect: (asset) => void persistProjectCover(p, asset.url, asset),
          }),
      };
    }),
    ...capabilities.map((c, idx): ImageMapSlot => {
      const explicitUrl = c.visualUrl ?? findAsset(c.previewMediaId)?.url ?? null;
      const defaultUrl = `/images/defaults/cap-${String((idx % 6) + 1).padStart(2, "0")}.webp`;
      return {
        id: `capability-visual-${c.id}`,
        pageLabel: "Capabilities / Home → Preview",
        sectionLabel: c.title,
        currentUrl: explicitUrl,
        defaultUrl,
        aspectHint: "16:10 · 1280×800",
        aspectClass: "aspect-[16/10]",
        status: explicitUrl ? "ACTIVE" : "DEFAULT",
        updatedAt: c.updatedAt ?? null,
        onReplace: (nextUrl, asset) => persistCapabilityVisual(c, nextUrl, asset),
        onOpenLibrary: () =>
          openPicker({
            title: `Visual for ${c.title}`,
            aspectRatio: "16/10",
            selectedId: c.previewMediaId,
            onSelect: (asset) => void persistCapabilityVisual(c, asset.url, asset),
          }),
      };
    }),
    {
      id: "meta-og-image",
      pageLabel: "Meta → OpenGraph & Twitter",
      sectionLabel: "OG / Social Share Card",
      currentUrl: "/images/defaults/about-main.webp",
      defaultUrl: "/images/defaults/about-main.webp",
      aspectHint: "1.91:1 · 1200×630",
      aspectClass: "aspect-[16/10]",
      status: "DEFAULT",
      updatedAt: null,
      readOnlyReason:
        "Static metadata asset configured in src/app/layout.tsx (replace public/images/defaults/about-main.webp or update metadata).",
    },
    {
      id: "meta-favicon",
      pageLabel: "Meta → Browser Tab",
      sectionLabel: "Favicon",
      currentUrl: "/favicon.ico",
      defaultUrl: "/favicon.ico",
      aspectHint: "1:1 · 32×32 / ICO",
      aspectClass: "aspect-[16/10]",
      status: "DEFAULT",
      updatedAt: null,
      readOnlyReason:
        "Static app icon bundled from src/app/favicon.ico (replace file to update browser icon).",
    },
  ];

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-[var(--bg)] text-[var(--fg)] lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 border-b border-[var(--border)] bg-[var(--surface)] lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-6 lg:block lg:py-5">
          <div className="min-w-0">
            <p className="editorial-index text-[9px] text-[var(--muted)]">
              ■ RESTRICTED
            </p>
            <p className="font-display mt-1 truncate text-xl font-bold uppercase tracking-[0.04em] sm:text-2xl">
              ADMIN CONSOLE
            </p>
          </div>
          <ThemeToggle className="lg:mt-3" />
        </div>
        <nav aria-label="Admin sections" className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-col">
          {SIDEBAR_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setStatusMessage(null);
                setErrorMessage(null);
              }}
              className={`min-h-[44px] cursor-pointer border-b border-r border-[var(--border-faint)] px-3.5 py-3 text-left editorial-index text-[10px] transition-colors sm:px-5 lg:border-r-0 ${
                activeTab === item.id
                  ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-3 sm:p-4">
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 border border-[var(--border-strong)] px-4 py-2.5 editorial-index text-[10px] text-[var(--fg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            SIGN OUT
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:p-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
            <h1 className="font-display text-2xl font-bold uppercase sm:text-4xl">
              {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
            </h1>
            <button
              type="button"
              onClick={() => void loadTabData(activeTab)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[var(--border-strong)] px-3.5 py-2 editorial-index text-[10px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
            >
              <RefreshCw className="h-3 w-3" />
              REFRESH
            </button>
          </div>

          {statusMessage && (
            <div
              role="status"
              className="border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-4 py-2.5 editorial-index text-[11px] text-[var(--cta-fg)]"
            >
              {statusMessage}
            </div>
          )}
          {errorMessage && (
            <div
              role="alert"
              className="border border-[var(--fg)] bg-[var(--surface)] px-4 py-2.5 editorial-index text-[11px] text-[var(--fg)]"
            >
              {errorMessage}
            </div>
          )}

          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "PROJECTS", value: projects.length },
                { label: "MEDIA ASSETS", value: media.length },
                { label: "INQUIRIES", value: inquiries.length },
                {
                  label: "AUDIT CHAIN",
                  value:
                    chainValid === null
                      ? "—"
                      : chainValid
                        ? "VALID"
                        : "TAMPERED",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                  <p className="editorial-index text-[10px] text-[var(--muted)]">
                    {stat.label}
                  </p>
                  <p className="font-display mt-3 text-4xl font-bold uppercase">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* PROJECTS */}
          {activeTab === "projects" && (
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => {
                  setEditingProject({
                    slug: "",
                    title: "",
                    summary: "",
                    problem: "",
                    solution: "",
                    architecture: "",
                    contribution: "",
                    status: "IN_PROGRESS",
                    featured: false,
                    sortOrder: projects.length,
                    coverMediaId: null,
                    galleryMediaIds: [],
                  });
                  setStackTagsText("");
                }}
                className="inline-flex cursor-pointer items-center gap-2 bg-[var(--cta-bg)] px-5 py-2.5 editorial-index text-[11px] font-medium text-[var(--cta-fg)]"
              >
                <Plus className="h-3.5 w-3.5" />
                NEW PROJECT
              </button>

              {editingProject && (
                <form
                  onSubmit={saveProject}
                  className="space-y-5 border border-[var(--fg)] bg-[var(--surface)] p-6"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <input
                      placeholder="slug (lowercase-hyphens)"
                      required
                      value={editingProject.slug ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          slug: e.target.value,
                        })
                      }
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Title"
                      required
                      value={editingProject.title ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          title: e.target.value,
                        })
                      }
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    placeholder="Summary (min 10 chars)"
                    required
                    value={editingProject.summary ?? ""}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        summary: e.target.value,
                      })
                    }
                    className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <textarea
                      placeholder="Problem"
                      required
                      rows={3}
                      value={editingProject.problem ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          problem: e.target.value,
                        })
                      }
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                    <textarea
                      placeholder="Solution"
                      required
                      rows={3}
                      value={editingProject.solution ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          solution: e.target.value,
                        })
                      }
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                    <textarea
                      placeholder="Architecture"
                      required
                      rows={3}
                      value={editingProject.architecture ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          architecture: e.target.value,
                        })
                      }
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                    <textarea
                      placeholder="Contribution"
                      required
                      rows={3}
                      value={editingProject.contribution ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          contribution: e.target.value,
                        })
                      }
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <input
                      placeholder="Stack tags (comma separated)"
                      required
                      value={stackTagsText}
                      onChange={(e) => setStackTagsText(e.target.value)}
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Live URL (optional)"
                      value={editingProject.liveUrl ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          liveUrl: e.target.value,
                        })
                      }
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Repo URL (optional)"
                      value={editingProject.repoUrl ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          repoUrl: e.target.value,
                        })
                      }
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                  </div>

                  {/* Cover Image Slot + Optional Video Preview URL */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="max-w-xs">
                      <ImageSlotPicker
                        label="Project Cover"
                        recommendedSize="1600×1000"
                        aspectRatio="16/10"
                        previewUrl={
                          editingProject.coverImageUrl ??
                          findAsset(editingProject.coverMediaId)?.url ??
                          null
                        }
                        previewAlt={editingProject.title ?? "Project cover"}
                        onChooseLibrary={() =>
                          openPicker({
                            title: "Select Project Cover",
                            aspectRatio: "16/10",
                            selectedId: editingProject.coverMediaId ?? null,
                            onSelect: (asset) =>
                              setEditingProject((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      coverMediaId: asset.id,
                                      coverImageUrl: asset.url,
                                    }
                                  : prev,
                              ),
                          })
                        }
                        onPasteUrl={(url) =>
                          setEditingProject((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  coverMediaId: null,
                                  coverImageUrl: url,
                                }
                              : prev,
                          )
                        }
                        onClear={() =>
                          setEditingProject((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  coverMediaId: null,
                                  coverImageUrl: null,
                                }
                              : prev,
                          )
                        }
                      />
                    </div>
                    <div className="flex flex-col justify-center gap-2 border border-[var(--border)] bg-[var(--bg)] p-4">
                      <label className="editorial-index text-[10px] text-[var(--muted)]">
                        OPTIONAL HOVER VIDEO URL (.MP4 / .WEBM)
                      </label>
                      <input
                        type="text"
                        placeholder="https://.../preview.mp4 or /videos/preview.webm"
                        value={editingProject.coverVideoUrl ?? ""}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            coverVideoUrl: e.target.value,
                          })
                        }
                        className="w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                      <p className="editorial-index text-[9px] text-[var(--muted)]">
                        Plays muted &amp; looped on card hover (`playsInline muted loop preload=&quot;metadata&quot;`).
                      </p>
                    </div>
                  </div>

                  {/* Ordered Gallery Images Slot */}
                  <div className="space-y-3 border border-[var(--border)] bg-[var(--bg)] p-4">
                    <div className="flex items-center justify-between">
                      <p className="editorial-index text-[10px] text-[var(--fg)]">
                        GALLERY IMAGES ({(editingProject.galleryMediaIds ?? []).length})
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          openPicker({
                            title: "Add Gallery Image",
                            aspectRatio: "16/10",
                            selectedId: null,
                            onSelect: (asset) =>
                              setEditingProject((prev) => {
                                if (!prev) return prev;
                                const list = prev.galleryMediaIds ?? [];
                                if (list.includes(asset.id)) return prev;
                                return {
                                  ...prev,
                                  galleryMediaIds: [...list, asset.id],
                                };
                              }),
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--fg)] px-3 py-1.5 editorial-index text-[10px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                      >
                        <ImagePlus className="h-3 w-3" />
                        SELECT IMAGE
                      </button>
                    </div>
                    {(editingProject.galleryMediaIds ?? []).length > 0 && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(editingProject.galleryMediaIds ?? []).map((gid, idx) => {
                          const gAsset = findAsset(gid);
                          return (
                            <div
                              key={gid}
                              className="flex items-center justify-between gap-3 border border-[var(--border)] bg-[var(--surface)] p-2"
                            >
                              <div className="flex items-center gap-3 overflow-hidden">
                                <div className="aspect-[16/10] w-16 shrink-0 overflow-hidden bg-[var(--bg)]">
                                  {gAsset && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={gAsset.url}
                                      alt={gAsset.altText}
                                      className="h-full w-full object-cover grayscale"
                                    />
                                  )}
                                </div>
                                <span className="truncate editorial-index text-[9px] text-[var(--muted)]">
                                  {String(idx + 1).padStart(2, "0")} ·{" "}
                                  {gAsset?.altText || gAsset?.storageKey || gid}
                                </span>
                              </div>
                              <div className="flex shrink-0 gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveGalleryItem(idx, -1)}
                                  aria-label="Move up"
                                  className="cursor-pointer border border-[var(--border-strong)] p-1 disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    idx ===
                                    (editingProject.galleryMediaIds?.length ?? 1) - 1
                                  }
                                  onClick={() => moveGalleryItem(idx, 1)}
                                  aria-label="Move down"
                                  className="cursor-pointer border border-[var(--border-strong)] p-1 disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingProject({
                                      ...editingProject,
                                      galleryMediaIds: (
                                        editingProject.galleryMediaIds ?? []
                                      ).filter((id) => id !== gid),
                                    })
                                  }
                                  aria-label="Remove gallery image"
                                  className="cursor-pointer border border-[var(--border-strong)] p-1 hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <select
                      value={editingProject.status ?? "IN_PROGRESS"}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          status: e.target.value as ProjectRecord["status"],
                        })
                      }
                      className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    >
                      <option value="SHIPPED">SHIPPED</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={editingProject.sortOrder ?? 0}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          sortOrder: Number(e.target.value),
                        })
                      }
                      className="w-24 border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                    />
                    <label className="inline-flex items-center gap-2 editorial-index text-[10px]">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProject.featured)}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            featured: e.target.checked,
                          })
                        }
                      />
                      FEATURED
                    </label>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={savingForm}
                      className="min-h-[44px] cursor-pointer bg-[var(--cta-bg)] px-5 py-2 editorial-index text-[11px] font-medium text-[var(--cta-fg)] disabled:opacity-50"
                    >
                      {savingForm ? "SAVING…" : "SAVE PROJECT"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProject(null)}
                      className="min-h-[44px] cursor-pointer border border-[var(--border-strong)] px-5 py-2 editorial-index text-[11px]"
                    >
                      CANCEL
                    </button>
                  </div>
                </form>
              )}

              <div className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)]">
                {projects.length === 0 ? (
                  <p className="p-6 editorial-index text-xs text-[var(--muted)]">
                    No projects stored in database.
                  </p>
                ) : (
                  projects.map((p, idx) => {
                    const thumbUrl =
                      p.coverImageUrl ??
                      findAsset(p.coverMediaId)?.url ??
                      `/images/defaults/project-${String((idx % 13) + 1).padStart(2, "0")}.webp`;
                    return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-4 p-4"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="aspect-[16/10] w-16 shrink-0 overflow-hidden border border-[var(--border)] bg-[var(--bg)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={thumbUrl}
                            alt={p.title}
                            className="h-full w-full object-cover grayscale"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display truncate text-xl font-bold uppercase">
                            {p.title}
                          </p>
                          <p className="editorial-index truncate text-[10px] text-[var(--muted)]">
                            #{p.sortOrder} · {p.slug} · {p.status}
                            {p.featured ? " · FEATURED" : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProject({
                              ...p,
                              galleryMediaIds: p.galleryMediaIds ?? [],
                            });
                            setStackTagsText(p.stackTags.join(", "));
                          }}
                          className="min-h-[40px] cursor-pointer border border-[var(--border-strong)] px-3 py-1.5 editorial-index text-[10px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteProject(p.id)}
                          className="min-h-[40px] min-w-[40px] cursor-pointer border border-[var(--border-strong)] p-2 hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                          aria-label={`Delete ${p.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* IMAGES / MEDIA MAP + LIBRARY */}
          {activeTab === "media" && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setMediaView("map")}
                  className={`min-h-[44px] cursor-pointer border px-4 py-2 editorial-index text-[10px] transition-colors ${
                    mediaView === "map"
                      ? "border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                      : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  SITE IMAGE MAP ({imageMapSlots.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMediaView("library")}
                  className={`min-h-[44px] cursor-pointer border px-4 py-2 editorial-index text-[10px] transition-colors ${
                    mediaView === "library"
                      ? "border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                      : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  UPLOADED LIBRARY ({media.length})
                </button>
              </div>

              {mediaView === "map" ? (
                <ImageMapTab
                  slots={imageMapSlots}
                  onUploadedAsset={(asset) => setMedia((prev) => [asset, ...prev])}
                />
              ) : (
                <>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setMediaDragging(true);
                    }}
                    onDragLeave={() => setMediaDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setMediaDragging(false);
                      void handleMediaFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`space-y-3 border border-dashed p-5 transition-colors sm:p-6 ${
                      mediaDragging
                        ? "border-[var(--fg)] bg-[var(--surface-hover)]"
                        : "border-[var(--border-strong)] bg-[var(--surface)]"
                    }`}
                  >
                    <div className="flex flex-wrap items-end gap-4">
                      <div className="min-w-[200px] flex-1">
                        <label className="editorial-index mb-2 block text-[10px] text-[var(--muted)]">
                          ALT TEXT
                        </label>
                        <input
                          value={uploadAltText}
                          onChange={(e) => setUploadAltText(e.target.value)}
                          placeholder="Accessible monochrome photo description"
                          className="min-h-[44px] w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
                        />
                      </div>
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-[var(--cta-bg)] px-5 py-2.5 editorial-index text-[11px] font-medium text-[var(--cta-fg)]">
                        <Upload className="h-3.5 w-3.5" />
                        {mediaUploading
                          ? `UPLOADING ${mediaProgress}%`
                          : "DROP OR UPLOAD IMAGE"}
                        <input
                          type="file"
                          disabled={mediaUploading}
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          onChange={(e) => {
                            void handleMediaFile(e.target.files?.[0]);
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <p className="editorial-index text-[9px] text-[var(--muted)]">
                      SANITIZED WEBP · EXIF STRIPPED · MAGIC-BYTE VERIFIED · MAX 5 MIB
                    </p>
                    {mediaUploading && (
                      <div className="h-1 w-full bg-[var(--tint-strong)]">
                        <div
                          className="h-full bg-[var(--fg)] transition-all duration-150"
                          style={{ width: `${mediaProgress}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {media.length === 0 ? (
                    <div className="border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
                      <p className="editorial-index text-xs text-[var(--muted)]">
                        No uploaded assets yet. On Vercel production, configure STORAGE_PROVIDER=&quot;r2&quot; for persistent uploads or paste https:// URLs in the Site Image Map tab.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {media.map((m) => (
                        <div
                          key={m.id}
                          className="flex flex-col border border-[var(--border)] bg-[var(--surface)]"
                        >
                          <div className="aspect-[4/3] overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={m.url}
                              alt={m.altText || m.storageKey}
                              className="h-full w-full object-cover object-center grayscale contrast-110"
                            />
                          </div>
                          <div className="flex flex-1 flex-col gap-2.5 p-4">
                            <span className="w-fit border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-0.5 editorial-index text-[8px] text-[var(--fg)]">
                              SANITIZED WEBP · EXIF STRIPPED
                            </span>
                            <p className="editorial-index text-[9px] text-[var(--muted)]">
                              {formatAspectHint(m.width, m.height)} · {m.width}×{m.height} ·{" "}
                              {Math.round(m.sizeBytes / 1024)} KB · SHA{" "}
                              {m.sha256.slice(0, 10)}…
                            </p>

                            {/* Editable Alt Text */}
                            <div className="flex gap-1.5">
                              <input
                                value={
                                  altDrafts[m.id] !== undefined
                                    ? altDrafts[m.id]
                                    : m.altText
                                }
                                onChange={(e) =>
                                  setAltDrafts((prev) => ({
                                    ...prev,
                                    [m.id]: e.target.value,
                                  }))
                                }
                                placeholder="Alt text"
                                className="min-h-[38px] min-w-0 flex-1 border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs text-[var(--fg)]"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  void saveAltText(
                                    m.id,
                                    altDrafts[m.id] !== undefined
                                      ? altDrafts[m.id]!
                                      : m.altText,
                                  )
                                }
                                className="min-h-[38px] cursor-pointer border border-[var(--border-strong)] px-2.5 py-1 editorial-index text-[9px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                              >
                                SAVE
                              </button>
                            </div>

                            {/* Quick Assign To Slot */}
                            <select
                              defaultValue=""
                              onChange={(e) => {
                                const slot = e.target.value as SettingsSlotKey | "";
                                if (slot) {
                                  void assignToSettingsSlot(slot, m);
                                }
                                e.target.value = "";
                              }}
                              aria-label={`Assign ${m.storageKey} to slot`}
                              className="min-h-[38px] border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 editorial-index text-[9px] text-[var(--fg)]"
                            >
                              <option value="">ASSIGN TO SLOT…</option>
                              <option value="heroPortraitUrl">
                                HERO PORTRAIT (4:5)
                              </option>
                              <option value="aboutMainImageUrl">
                                ABOUT MAIN IMAGE (4:5)
                              </option>
                              <option value="aboutSecondaryImageUrl">
                                ABOUT SECONDARY IMAGE (4:5)
                              </option>
                              <option value="contactPhotoUrl">
                                CONTACT PHOTO (4:5)
                              </option>
                            </select>

                            <div className="mt-auto flex gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  void navigator.clipboard
                                    .writeText(m.url)
                                    .then(() => setStatusMessage("Image URL copied."))
                                    .catch(() =>
                                      setErrorMessage("Clipboard copy blocked."),
                                    );
                                }}
                                className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 border border-[var(--border-strong)] px-2 py-1.5 editorial-index text-[9px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                              >
                                <Copy className="h-3 w-3" />
                                COPY URL
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteMedia(m.id)}
                                aria-label={`Delete ${m.storageKey}`}
                                className="min-h-[38px] min-w-[38px] cursor-pointer border border-[var(--border-strong)] px-2.5 py-1.5 hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* CAPABILITIES */}
          {activeTab === "capabilities" && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => void saveCapability(e)}
                className="space-y-3 border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="editorial-index text-[10px] text-[var(--muted)]">
                    {editingCapId ? "EDITING CAPABILITY" : "NEW CAPABILITY"}
                  </p>
                  {editingCapId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCapId(null);
                        setNewCap({
                          title: "",
                          description: "",
                          previewMediaId: null,
                          visualUrl: null,
                          sortOrder: 0,
                        });
                      }}
                      className="cursor-pointer border border-[var(--border-strong)] px-2.5 py-1 editorial-index text-[9px]"
                    >
                      CANCEL EDIT
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <input
                    required
                    minLength={2}
                    placeholder="Title (min 2 chars)"
                    value={newCap.title}
                    onChange={(e) =>
                      setNewCap({ ...newCap, title: e.target.value })
                    }
                    className="min-h-[44px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] sm:col-span-4"
                  />
                  <input
                    required
                    minLength={5}
                    placeholder="Description (min 5 chars)"
                    value={newCap.description}
                    onChange={(e) =>
                      setNewCap({ ...newCap, description: e.target.value })
                    }
                    className="min-h-[44px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] sm:col-span-5"
                  />
                  <input
                    type="number"
                    min={0}
                    aria-label="Sort order"
                    value={newCap.sortOrder}
                    onChange={(e) =>
                      setNewCap({
                        ...newCap,
                        sortOrder: Number(e.target.value),
                      })
                    }
                    className="min-h-[44px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] sm:col-span-1"
                  />
                  <button
                    type="submit"
                    disabled={savingForm}
                    className="min-h-[44px] cursor-pointer bg-[var(--cta-bg)] px-4 py-2 editorial-index text-[10px] font-medium text-[var(--cta-fg)] disabled:opacity-50 sm:col-span-2"
                  >
                    {savingForm ? "SAVING…" : editingCapId ? "UPDATE" : "ADD"}
                  </button>
                </div>
                <div className="max-w-xs">
                  <ImageSlotPicker
                    label="Capability Visual"
                    recommendedSize="1280×800"
                    aspectRatio="16/10"
                    previewUrl={
                      newCap.visualUrl ??
                      findAsset(newCap.previewMediaId)?.url ??
                      null
                    }
                    onChooseLibrary={() =>
                      openPicker({
                        title: "Select Capability Visual",
                        aspectRatio: "16/10",
                        selectedId: newCap.previewMediaId,
                        onSelect: (asset) =>
                          setNewCap((prev) => ({
                            ...prev,
                            previewMediaId: asset.id,
                            visualUrl: asset.url,
                          })),
                      })
                    }
                    onPasteUrl={(url) =>
                      setNewCap((prev) => ({
                        ...prev,
                        previewMediaId: null,
                        visualUrl: url,
                      }))
                    }
                    onClear={() =>
                      setNewCap((prev) => ({
                        ...prev,
                        previewMediaId: null,
                        visualUrl: null,
                      }))
                    }
                  />
                </div>
              </form>

              <div className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)]">
                {capabilities.map((c, idx) => {
                  const thumbUrl =
                    c.visualUrl ??
                    findAsset(c.previewMediaId)?.url ??
                    `/images/defaults/cap-${String((idx % 6) + 1).padStart(2, "0")}.webp`;
                  return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="aspect-[16/10] w-16 shrink-0 overflow-hidden border border-[var(--border)] bg-[var(--bg)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumbUrl}
                          alt={c.title}
                          className="h-full w-full object-cover grayscale"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display truncate text-xl font-bold uppercase">
                          {c.title}
                        </p>
                        <p className="line-clamp-2 text-xs text-[var(--muted)]">
                          {c.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCapId(c.id);
                          setNewCap({
                            title: c.title,
                            description: c.description,
                            previewMediaId: c.previewMediaId,
                            visualUrl: c.visualUrl ?? null,
                            sortOrder: c.sortOrder,
                          });
                        }}
                        className="min-h-[40px] cursor-pointer border border-[var(--border-strong)] px-3 py-1.5 editorial-index text-[10px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                      >
                        EDIT
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteCapability(c.id)}
                        className="min-h-[40px] min-w-[40px] cursor-pointer border border-[var(--border-strong)] p-2 hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                        aria-label={`Delete ${c.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* EXPERIENCE */}
          {activeTab === "experience" && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => void saveExperience(e)}
                className="space-y-3 border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="editorial-index text-[10px] text-[var(--muted)]">
                    {editingExpId ? "EDITING EXPERIENCE" : "NEW EXPERIENCE"}
                  </p>
                  {editingExpId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExpId(null);
                        setNewExp({
                          organisation: "",
                          role: "",
                          periodLabel: "",
                          description: "",
                          sortOrder: 0,
                          verified: false,
                        });
                      }}
                      className="cursor-pointer border border-[var(--border-strong)] px-2.5 py-1 editorial-index text-[9px]"
                    >
                      CANCEL EDIT
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    required
                    minLength={2}
                    placeholder="Organisation (min 2 chars)"
                    value={newExp.organisation}
                    onChange={(e) =>
                      setNewExp({ ...newExp, organisation: e.target.value })
                    }
                    className="min-h-[44px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
                  />
                  <input
                    required
                    minLength={2}
                    placeholder="Role (min 2 chars)"
                    value={newExp.role}
                    onChange={(e) =>
                      setNewExp({ ...newExp, role: e.target.value })
                    }
                    className="min-h-[44px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
                  />
                  <input
                    required
                    minLength={2}
                    placeholder="Period Label (e.g. 2024–PRESENT)"
                    value={newExp.periodLabel}
                    onChange={(e) =>
                      setNewExp({ ...newExp, periodLabel: e.target.value })
                    }
                    className="min-h-[44px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
                  />
                </div>
                <textarea
                  required
                  minLength={5}
                  rows={2}
                  placeholder="Description (min 5 chars)"
                  value={newExp.description}
                  onChange={(e) =>
                    setNewExp({ ...newExp, description: e.target.value })
                  }
                  className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
                />
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex min-h-[44px] items-center gap-2 editorial-index text-[10px]">
                    <input
                      type="checkbox"
                      checked={newExp.verified}
                      onChange={(e) =>
                        setNewExp({ ...newExp, verified: e.target.checked })
                      }
                    />
                    PRIMARY ROLE
                  </label>
                  <label className="inline-flex items-center gap-2 editorial-index text-[10px] text-[var(--muted)]">
                    ORDER
                    <input
                      type="number"
                      min={0}
                      value={newExp.sortOrder}
                      onChange={(e) =>
                        setNewExp({
                          ...newExp,
                          sortOrder: Number(e.target.value),
                        })
                      }
                      className="min-h-[40px] w-20 border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm text-[var(--fg)]"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={savingForm}
                    className="min-h-[44px] cursor-pointer bg-[var(--cta-bg)] px-5 py-2 editorial-index text-[10px] font-medium text-[var(--cta-fg)] disabled:opacity-50"
                  >
                    {savingForm
                      ? "SAVING…"
                      : editingExpId
                        ? "UPDATE EXPERIENCE"
                        : "ADD EXPERIENCE"}
                  </button>
                </div>
              </form>

              <div className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)]">
                {experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div className="min-w-0">
                      <p className="font-display truncate text-xl font-bold uppercase">
                        {exp.organisation}
                      </p>
                      <p className="editorial-index truncate text-[10px] text-[var(--muted)]">
                        #{exp.sortOrder} · {exp.role} · {exp.periodLabel}
                        {exp.verified ? " · PRIMARY" : ""}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExpId(exp.id);
                          setNewExp({
                            organisation: exp.organisation,
                            role: exp.role,
                            periodLabel: exp.periodLabel,
                            description: exp.description,
                            sortOrder: exp.sortOrder,
                            verified: exp.verified,
                          });
                        }}
                        className="min-h-[40px] cursor-pointer border border-[var(--border-strong)] px-3 py-1.5 editorial-index text-[10px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                      >
                        EDIT
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteExperience(exp.id)}
                        className="min-h-[40px] min-w-[40px] cursor-pointer border border-[var(--border-strong)] p-2 hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                        aria-label={`Delete ${exp.organisation}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SITE SETTINGS & IMAGE SLOTS */}
          {activeTab === "settings" && (
            <form
              onSubmit={(e) => void saveSettings(e)}
              className="space-y-6 border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="editorial-index mb-1 block text-[10px] text-[var(--muted)]">
                    HERO TITLE
                  </label>
                  <input
                    value={settings.heroTitle}
                    onChange={(e) =>
                      setSettings({ ...settings, heroTitle: e.target.value })
                    }
                    className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="editorial-index mb-1 block text-[10px] text-[var(--muted)]">
                    CONTACT EMAIL
                  </label>
                  <input
                    type="email"
                    value={settings.contactEmail}
                    onChange={(e) =>
                      setSettings({ ...settings, contactEmail: e.target.value })
                    }
                    className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="editorial-index mb-1 block text-[10px] text-[var(--muted)]">
                  HERO SUBTITLE
                </label>
                <input
                  value={settings.heroSubtitle}
                  onChange={(e) =>
                    setSettings({ ...settings, heroSubtitle: e.target.value })
                  }
                  className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="editorial-index mb-1 block text-[10px] text-[var(--muted)]">
                  AVAILABILITY TEXT
                </label>
                <input
                  value={settings.availabilityText}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      availabilityText: e.target.value,
                    })
                  }
                  className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 editorial-index text-[10px]">
                <input
                  type="checkbox"
                  checked={settings.availabilityActive}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      availabilityActive: e.target.checked,
                    })
                  }
                />
                AVAILABILITY DOT ACTIVE
              </label>

              {/* Dedicated Editorial Image Slots Grid */}
              <div className="border-t border-[var(--border)] pt-6">
                <p className="editorial-index mb-4 text-[10px] text-[var(--fg)]">
                  ■ EDITORIAL IMAGE SLOTS
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {SETTINGS_SLOTS.map((slot) => {
                    const currentUrl = getSettingsSlotUrl(slot.key);
                    return (
                      <ImageSlotPicker
                        key={slot.key}
                        label={slot.label}
                        recommendedSize={slot.recommendedSize}
                        aspectRatio={slot.aspect}
                        previewUrl={currentUrl}
                        onChooseLibrary={() =>
                          openPicker({
                            title: `Select ${slot.label}`,
                            aspectRatio: slot.aspect,
                            selectedId: null,
                            onSelect: (asset) =>
                              setSettingsSlotUrl(slot.key, asset.url),
                          })
                        }
                        onPasteUrl={(url) => setSettingsSlotUrl(slot.key, url)}
                        onClear={() => setSettingsSlotUrl(slot.key, null)}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="min-h-[44px] cursor-pointer bg-[var(--cta-bg)] px-6 py-3 editorial-index text-[11px] font-medium text-[var(--cta-fg)] disabled:opacity-50"
                >
                  {savingForm ? "SAVING…" : "SAVE SETTINGS"}
                </button>
              </div>
            </form>
          )}

          {/* INQUIRIES */}
          {activeTab === "inquiries" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                {["ALL", "NEW", "REVIEWED", "ARCHIVED"].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setInquiryFilter(status)}
                    className={`cursor-pointer border px-3 py-1.5 editorial-index text-[10px] ${
                      inquiryFilter === status
                        ? "border-[var(--fg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                        : "border-[var(--border-strong)] text-[var(--muted)]"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)]">
                {inquiries.length === 0 ? (
                  <p className="p-6 editorial-index text-xs text-[var(--muted)]">
                    No inquiries found.
                  </p>
                ) : (
                  inquiries.map((inq) => (
                    <div key={inq.id} className="space-y-3 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="font-display text-xl font-bold uppercase">
                            {inq.name}
                          </p>
                          <p className="editorial-index text-[10px] text-[var(--muted)]">
                            {inq.email}
                            {inq.phone ? ` · ${inq.phone}` : ""} · {inq.status}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void updateInquiryStatus(inq.id, "REVIEWED")
                            }
                            className="cursor-pointer border border-[var(--border-strong)] px-2.5 py-1 editorial-index text-[9px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                          >
                            REVIEWED
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateInquiryStatus(inq.id, "ARCHIVED")
                            }
                            className="cursor-pointer border border-[var(--border-strong)] px-2.5 py-1 editorial-index text-[9px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                          >
                            ARCHIVE
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteInquiry(inq.id)}
                            aria-label={`Delete inquiry from ${inq.name}`}
                            className="cursor-pointer border border-[var(--border-strong)] p-1.5 hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--fg-soft)]">
                        {inq.message}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {inq.scopes.map((s) => (
                          <span
                            key={s}
                            className="border border-[var(--border-medium)] px-2 py-0.5 editorial-index text-[9px] text-[var(--muted)]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SECURITY & SESSIONS */}
          {activeTab === "security" && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void revokeOtherSessions()}
                  className="cursor-pointer border border-[var(--fg)] px-4 py-2.5 editorial-index text-[10px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                >
                  REVOKE ALL OTHER SESSIONS
                </button>
                <button
                  type="button"
                  onClick={() => void regenerateRecoveryCodes()}
                  className="cursor-pointer bg-[var(--cta-bg)] px-4 py-2.5 editorial-index text-[10px] font-medium text-[var(--cta-fg)]"
                >
                  REGENERATE RECOVERY CODES
                </button>
              </div>

              {recoveryCodes && (
                <div className="border border-[var(--fg)] bg-[var(--surface)] p-5">
                  <p className="editorial-index mb-3 text-[10px]">
                    NEW RECOVERY CODES (SHOWN ONCE):
                  </p>
                  <ul className="grid grid-cols-2 gap-2 font-mono-label text-xs sm:grid-cols-5">
                    {recoveryCodes.map((rc) => (
                      <li
                        key={rc}
                        className="border border-[var(--border-medium)] bg-[var(--bg)] px-2 py-1.5 text-center"
                      >
                        {rc}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)]">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <p className="editorial-index text-xs text-[var(--fg)]">
                        {s.maskedId} {s.isCurrent ? "· CURRENT" : ""} · IP{" "}
                        {s.ipHashLabel}
                      </p>
                      <p className="max-w-lg truncate font-mono-label text-[10px] text-[var(--muted)]">
                        {s.userAgent}
                      </p>
                    </div>
                    {!s.isCurrent && (
                      <button
                        type="button"
                        onClick={() => void revokeSingleSession(s.id)}
                        className="cursor-pointer border border-[var(--border-strong)] px-3 py-1 editorial-index text-[10px] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                      >
                        REVOKE
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AUDIT LOGS */}
          {activeTab === "audit" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-2 editorial-index text-[11px]">
                  {chainValid === true && (
                    <>
                      <ShieldCheck className="h-4 w-4 text-[var(--fg)]" />
                      <span>HASH CHAIN: VALID</span>
                    </>
                  )}
                  {chainValid === false && (
                    <>
                      <ShieldAlert className="h-4 w-4 text-[var(--fg)]" />
                      <span>
                        HASH CHAIN: TAMPER DETECTED ({brokenAtId ?? "UNKNOWN"})
                      </span>
                    </>
                  )}
                  {chainValid === null && <span>HASH CHAIN: UNVERIFIED</span>}
                </div>
                <div className="flex gap-1.5">
                  {["ALL", "LOW", "MEDIUM", "HIGH", "CRITICAL"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRiskFilter(r)}
                      className={`cursor-pointer border px-2.5 py-1 editorial-index text-[9px] ${
                        riskFilter === r
                          ? "border-[var(--fg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                          : "border-[var(--border-strong)] text-[var(--muted)]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)]">
                <table className="w-full text-left font-mono-label text-[10px]">
                  <thead className="border-b border-[var(--border)] bg-[var(--bg)] uppercase text-[var(--muted)]">
                    <tr>
                      <th className="px-4 py-3">TIME</th>
                      <th className="px-4 py-3">ACTOR</th>
                      <th className="px-4 py-3">ACTION</th>
                      <th className="px-4 py-3">RESOURCE</th>
                      <th className="px-4 py-3">RISK</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-faint)]">
                    {auditEntries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="whitespace-nowrap px-4 py-3 text-[var(--muted)]">
                          {new Date(entry.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-[var(--fg)]">
                          {entry.actorEmail ?? "system"}
                        </td>
                        <td className="px-4 py-3 text-[var(--fg)]">
                          {entry.action}
                        </td>
                        <td className="px-4 py-3 text-[var(--muted)]">
                          {entry.resourceType}
                        </td>
                        <td className="px-4 py-3">
                          <span className="border border-[var(--border-strong)] px-2 py-0.5 uppercase">
                            {entry.riskLevel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      <ImagePickerModal
        open={picker.open}
        title={picker.title}
        aspectRatio={picker.aspectRatio}
        assets={media}
        selectedId={picker.selectedId}
        onClose={() => setPicker((prev) => ({ ...prev, open: false }))}
        onSelect={picker.onSelect}
        onUploaded={(asset) => setMedia((prev) => [asset, ...prev])}
      />
    </div>
  );
}
