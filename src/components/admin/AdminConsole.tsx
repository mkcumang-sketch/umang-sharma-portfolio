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
  { id: "projects", label: "PROJECTS" },
  { id: "media", label: "MEDIA" },
  { id: "capabilities", label: "CAPABILITIES" },
  { id: "experience", label: "EXPERIENCE" },
  { id: "settings", label: "SETTINGS" },
  { id: "inquiries", label: "INQUIRIES" },
  { id: "security", label: "SECURITY & SESSIONS" },
  { id: "audit", label: "AUDIT LOGS" },
];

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
}

interface CapabilityRecord {
  id: string;
  title: string;
  description: string;
  previewMediaId: string | null;
  visualUrl?: string | null;
  sortOrder: number;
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
          await loadMedia();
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

  // Assign an image quickly to a SiteSettings slot directly from Media Library
  async function assignToSettingsSlot(slotKey: SettingsSlotKey, asset: PickerMediaAsset) {
    const nextSettings: SiteSettingsRecord = {
      ...settings,
      ...(slotKey === "heroPortraitUrl" ? { heroPortraitUrl: asset.url } : {}),
      ...(slotKey === "aboutMainImageUrl" ? { aboutMainImageUrl: asset.url } : {}),
      ...(slotKey === "aboutSecondaryImageUrl"
        ? { aboutSecondaryImageUrl: asset.url }
        : {}),
      ...(slotKey === "contactPhotoUrl" ? { contactPhotoUrl: asset.url } : {}),
    };

    const run = async () => {
      const res = await adminFetch(
        "/api/admin/settings",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextSettings),
        },
        run,
      );
      if (!res) return;
      if (!res.ok) {
        setErrorMessage("Failed to assign image to slot.");
        return;
      }
      setSettings(nextSettings);
      setStatusMessage("Image assigned to slot.");
    };
    await run();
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

    const payload = {
      slug: editingProject.slug ?? "",
      title: editingProject.title ?? "",
      summary: editingProject.summary ?? "",
      problem: editingProject.problem ?? "",
      solution: editingProject.solution ?? "",
      architecture: editingProject.architecture ?? "",
      contribution: editingProject.contribution ?? "",
      stackTags: stackTagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      ...(editingProject.liveUrl?.trim()
        ? { liveUrl: editingProject.liveUrl.trim() }
        : {}),
      ...(editingProject.repoUrl?.trim()
        ? { repoUrl: editingProject.repoUrl.trim() }
        : {}),
      status: editingProject.status ?? "IN_PROGRESS",
      featured: Boolean(editingProject.featured),
      sortOrder: Number(editingProject.sortOrder ?? 0),
      coverMediaId: editingProject.coverMediaId ?? null,
      coverImageUrl: editingProject.coverImageUrl ?? null,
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
      const err = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;
      setErrorMessage(err?.message ?? "Failed to save project.");
      return;
    }

    setEditingProject(null);
    setStatusMessage("Project saved.");
    await loadTabData("projects");
  }

  async function deleteProject(id: string) {
    const run = async () => {
      const res = await adminFetch(
        `/api/admin/projects/${id}`,
        { method: "DELETE" },
        run,
      );
      if (!res) return;
      if (!res.ok) {
        setErrorMessage("Failed to delete project.");
        return;
      }
      setStatusMessage("Project deleted.");
      await loadTabData("projects");
    };
    await run();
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
    const res = await adminFetch(`/api/admin/media/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ altText }),
    });
    if (!res) return;
    if (!res.ok) {
      setErrorMessage("Failed to update alt text.");
      return;
    }
    setMedia((prev) =>
      prev.map((item) => (item.id === id ? { ...item, altText } : item)),
    );
    setStatusMessage("Alt text updated.");
  }

  async function deleteMedia(id: string) {
    const run = async () => {
      const res = await adminFetch(
        `/api/admin/media/${id}`,
        { method: "DELETE" },
        run,
      );
      if (!res) return;
      if (!res.ok) {
        setErrorMessage("Failed to delete media asset.");
        return;
      }
      setStatusMessage("Media asset deleted.");
      await loadMedia();
    };
    await run();
  }

  // Capabilities
  async function addCapability(e: React.FormEvent) {
    e.preventDefault();
    const res = await adminFetch("/api/admin/capabilities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCap),
    });
    if (!res?.ok) {
      setErrorMessage("Failed to add capability.");
      return;
    }
    setNewCap({
      title: "",
      description: "",
      previewMediaId: null,
      visualUrl: null,
      sortOrder: 0,
    });
    setStatusMessage("Capability added.");
    await loadTabData("capabilities");
  }

  async function deleteCapability(id: string) {
    const run = async () => {
      const res = await adminFetch(
        `/api/admin/capabilities/${id}`,
        { method: "DELETE" },
        run,
      );
      if (!res?.ok) return;
      setStatusMessage("Capability deleted.");
      await loadTabData("capabilities");
    };
    await run();
  }

  // Experience
  async function addExperience(e: React.FormEvent) {
    e.preventDefault();
    const res = await adminFetch("/api/admin/experience", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newExp),
    });
    if (!res?.ok) {
      setErrorMessage("Failed to add experience entry.");
      return;
    }
    setNewExp({
      organisation: "",
      role: "",
      periodLabel: "",
      description: "",
      sortOrder: 0,
      verified: false,
    });
    setStatusMessage("Experience added.");
    await loadTabData("experience");
  }

  async function deleteExperience(id: string) {
    const run = async () => {
      const res = await adminFetch(
        `/api/admin/experience/${id}`,
        { method: "DELETE" },
        run,
      );
      if (!res?.ok) return;
      setStatusMessage("Experience deleted.");
      await loadTabData("experience");
    };
    await run();
  }

  // Settings
  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const run = async () => {
      const res = await adminFetch(
        "/api/admin/settings",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(settings),
        },
        run,
      );
      if (!res) return;
      if (!res.ok) {
        setErrorMessage("Failed to update settings.");
        return;
      }
      setStatusMessage("Site settings & image slots saved.");
    };
    await run();
  }

  // Inquiries
  async function updateInquiryStatus(
    id: string,
    status: "NEW" | "REVIEWED" | "ARCHIVED",
  ) {
    const res = await adminFetch(`/api/admin/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res?.ok) return;
    setStatusMessage(`Inquiry marked ${status}.`);
    await loadTabData("inquiries");
  }

  async function deleteInquiry(id: string) {
    const run = async () => {
      const res = await adminFetch(
        `/api/admin/inquiries/${id}`,
        { method: "DELETE" },
        run,
      );
      if (!res?.ok) return;
      setStatusMessage("Inquiry deleted.");
      await loadTabData("inquiries");
    };
    await run();
  }

  // Security & Sessions
  async function revokeOtherSessions() {
    const run = async () => {
      const res = await adminFetch(
        "/api/admin/sessions",
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "others" }),
        },
        run,
      );
      if (!res?.ok) return;
      setStatusMessage("All other sessions revoked.");
      await loadTabData("security");
    };
    await run();
  }

  async function revokeSingleSession(sessionId: string) {
    const res = await adminFetch("/api/admin/sessions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "single", sessionId }),
    });
    if (!res?.ok) return;
    setStatusMessage("Session revoked.");
    await loadTabData("security");
  }

  async function regenerateRecoveryCodes() {
    const run = async () => {
      const res = await adminFetch(
        "/api/admin/mfa/recovery-codes",
        { method: "POST" },
        run,
      );
      if (!res?.ok) return;
      const d = (await res.json()) as { recoveryCodes?: string[] };
      if (Array.isArray(d.recoveryCodes)) {
        setRecoveryCodes(d.recoveryCodes);
      }
    };
    await run();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-[#F5F5F5] lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 border-b border-[rgba(255,255,255,0.14)] bg-[#0E0E0E] lg:w-64 lg:border-b-0 lg:border-r">
        <div className="border-b border-[rgba(255,255,255,0.14)] px-6 py-5">
          <p className="editorial-index text-[9px] text-[#8A8A8A]">
            ■ RESTRICTED
          </p>
          <p className="font-display mt-1 text-2xl font-bold uppercase tracking-[0.06em]">
            ADMIN CONSOLE
          </p>
        </div>
        <nav aria-label="Admin sections" className="flex flex-wrap lg:flex-col">
          {SIDEBAR_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setStatusMessage(null);
                setErrorMessage(null);
              }}
              className={`cursor-pointer border-b border-r border-[rgba(255,255,255,0.08)] px-5 py-3.5 text-left editorial-index text-[10px] transition-colors lg:border-r-0 ${
                activeTab === item.id
                  ? "bg-[#FFFFFF] text-[#050505]"
                  : "text-[#8A8A8A] hover:bg-[#171717] hover:text-[#F5F5F5]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4">
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-[rgba(255,255,255,0.2)] px-4 py-2.5 editorial-index text-[10px] text-[#F5F5F5] hover:bg-[#FFFFFF] hover:text-[#050505]"
          >
            <LogOut className="h-3.5 w-3.5" />
            SIGN OUT
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 sm:p-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(255,255,255,0.14)] pb-5">
            <h1 className="font-display text-3xl font-bold uppercase sm:text-4xl">
              {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
            </h1>
            <button
              type="button"
              onClick={() => void loadTabData(activeTab)}
              className="inline-flex cursor-pointer items-center gap-2 border border-[rgba(255,255,255,0.2)] px-3.5 py-2 editorial-index text-[10px] hover:bg-[#FFFFFF] hover:text-[#050505]"
            >
              <RefreshCw className="h-3 w-3" />
              REFRESH
            </button>
          </div>

          {statusMessage && (
            <div className="border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-2.5 editorial-index text-[11px] text-[#050505]">
              {statusMessage}
            </div>
          )}
          {errorMessage && (
            <div
              role="alert"
              className="border border-[#FFFFFF] bg-[#0E0E0E] px-4 py-2.5 editorial-index text-[11px] text-[#F5F5F5]"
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
                  className="border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E] p-6"
                >
                  <p className="editorial-index text-[10px] text-[#8A8A8A]">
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
                className="inline-flex cursor-pointer items-center gap-2 bg-[#FFFFFF] px-5 py-2.5 editorial-index text-[11px] font-medium text-[#050505]"
              >
                <Plus className="h-3.5 w-3.5" />
                NEW PROJECT
              </button>

              {editingProject && (
                <form
                  onSubmit={saveProject}
                  className="space-y-5 border border-[#FFFFFF] bg-[#0E0E0E] p-6"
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
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                    className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <input
                      placeholder="Stack tags (comma separated)"
                      required
                      value={stackTagsText}
                      onChange={(e) => setStackTagsText(e.target.value)}
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                    <div className="flex flex-col justify-center gap-2 border border-[rgba(255,255,255,0.14)] bg-[#050505] p-4">
                      <label className="editorial-index text-[10px] text-[#8A8A8A]">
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
                        className="w-full border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E] px-3 py-2 text-sm text-[#F5F5F5] outline-none focus:border-[#FFFFFF]"
                      />
                      <p className="editorial-index text-[9px] text-[#8A8A8A]">
                        Plays muted &amp; looped on card hover (`playsInline muted loop preload=&quot;metadata&quot;`).
                      </p>
                    </div>
                  </div>

                  {/* Ordered Gallery Images Slot */}
                  <div className="space-y-3 border border-[rgba(255,255,255,0.14)] bg-[#050505] p-4">
                    <div className="flex items-center justify-between">
                      <p className="editorial-index text-[10px] text-[#F5F5F5]">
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
                        className="inline-flex cursor-pointer items-center gap-1.5 border border-[#FFFFFF] px-3 py-1.5 editorial-index text-[10px] hover:bg-[#FFFFFF] hover:text-[#050505]"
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
                              className="flex items-center justify-between gap-3 border border-[rgba(255,255,255,0.12)] bg-[#0E0E0E] p-2"
                            >
                              <div className="flex items-center gap-3 overflow-hidden">
                                <div className="aspect-[16/10] w-16 shrink-0 overflow-hidden bg-[#050505]">
                                  {gAsset && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={gAsset.url}
                                      alt={gAsset.altText}
                                      className="h-full w-full object-cover grayscale"
                                    />
                                  )}
                                </div>
                                <span className="truncate editorial-index text-[9px] text-[#8A8A8A]">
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
                                  className="cursor-pointer border border-[rgba(255,255,255,0.2)] p-1 disabled:opacity-30"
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
                                  className="cursor-pointer border border-[rgba(255,255,255,0.2)] p-1 disabled:opacity-30"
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
                                  className="cursor-pointer border border-[rgba(255,255,255,0.2)] p-1 hover:bg-[#FFFFFF] hover:text-[#050505]"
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
                      className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                      className="w-24 border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
                      className="cursor-pointer bg-[#FFFFFF] px-5 py-2 editorial-index text-[11px] font-medium text-[#050505]"
                    >
                      SAVE PROJECT
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProject(null)}
                      className="cursor-pointer border border-[rgba(255,255,255,0.2)] px-5 py-2 editorial-index text-[11px]"
                    >
                      CANCEL
                    </button>
                  </div>
                </form>
              )}

              <div className="divide-y divide-[rgba(255,255,255,0.14)] border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E]">
                {projects.length === 0 ? (
                  <p className="p-6 editorial-index text-xs text-[#8A8A8A]">
                    No projects stored in database.
                  </p>
                ) : (
                  projects.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-4 p-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="aspect-[16/10] w-16 overflow-hidden border border-[rgba(255,255,255,0.14)] bg-[#050505]">
                          {findAsset(p.coverMediaId) && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={findAsset(p.coverMediaId)!.url}
                              alt={p.title}
                              className="h-full w-full object-cover grayscale"
                            />
                          )}
                        </div>
                        <div>
                          <p className="font-display text-xl font-bold uppercase">
                            {p.title}
                          </p>
                          <p className="editorial-index text-[10px] text-[#8A8A8A]">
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
                          className="cursor-pointer border border-[rgba(255,255,255,0.2)] px-3 py-1.5 editorial-index text-[10px] hover:bg-[#FFFFFF] hover:text-[#050505]"
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteProject(p.id)}
                          className="cursor-pointer border border-[rgba(255,255,255,0.2)] p-1.5 hover:bg-[#FFFFFF] hover:text-[#050505]"
                          aria-label={`Delete ${p.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* MEDIA LIBRARY */}
          {activeTab === "media" && (
            <div className="space-y-6">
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
                className={`space-y-3 border border-dashed p-6 transition-colors ${
                  mediaDragging
                    ? "border-[#FFFFFF] bg-[#1A1A1A]"
                    : "border-[rgba(255,255,255,0.24)] bg-[#0E0E0E]"
                }`}
              >
                <div className="flex flex-wrap items-end gap-4">
                  <div className="min-w-[200px] flex-1">
                    <label className="editorial-index mb-2 block text-[10px] text-[#8A8A8A]">
                      ALT TEXT
                    </label>
                    <input
                      value={uploadAltText}
                      onChange={(e) => setUploadAltText(e.target.value)}
                      placeholder="Accessible monochrome photo description"
                      className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
                    />
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 bg-[#FFFFFF] px-5 py-2.5 editorial-index text-[11px] font-medium text-[#050505]">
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
                <p className="editorial-index text-[9px] text-[#8A8A8A]">
                  SANITIZED WEBP · EXIF STRIPPED · MAGIC-BYTE VERIFIED · MAX 5 MIB
                </p>
                {mediaUploading && (
                  <div className="h-1 w-full bg-[rgba(255,255,255,0.14)]">
                    <div
                      className="h-full bg-[#FFFFFF] transition-all duration-150"
                      style={{ width: `${mediaProgress}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {media.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E]"
                  >
                    <div className="aspect-[4/3] overflow-hidden border-b border-[rgba(255,255,255,0.14)] bg-[#050505]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.url}
                        alt={m.altText || m.storageKey}
                        className="h-full w-full object-cover object-center grayscale contrast-110"
                      />
                    </div>
                    <div className="flex flex-1 flex-col gap-2.5 p-4">
                      <span className="w-fit border border-[rgba(255,255,255,0.2)] bg-[#050505] px-2 py-0.5 editorial-index text-[8px] text-[#F5F5F5]">
                        SANITIZED WEBP · EXIF STRIPPED
                      </span>
                      <p className="editorial-index text-[9px] text-[#8A8A8A]">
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
                          className="min-w-0 flex-1 border border-[rgba(255,255,255,0.14)] bg-[#050505] px-2 py-1 text-xs"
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
                          className="cursor-pointer border border-[rgba(255,255,255,0.2)] px-2 py-1 editorial-index text-[9px] hover:bg-[#FFFFFF] hover:text-[#050505]"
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
                        className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-2 py-1.5 editorial-index text-[9px] text-[#F5F5F5]"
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
                          onClick={() => void navigator.clipboard.writeText(m.url)}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 border border-[rgba(255,255,255,0.2)] px-2 py-1.5 editorial-index text-[9px] hover:bg-[#FFFFFF] hover:text-[#050505]"
                        >
                          <Copy className="h-3 w-3" />
                          COPY URL
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteMedia(m.id)}
                          aria-label={`Delete ${m.storageKey}`}
                          className="cursor-pointer border border-[rgba(255,255,255,0.2)] px-2.5 py-1.5 hover:bg-[#FFFFFF] hover:text-[#050505]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CAPABILITIES */}
          {activeTab === "capabilities" && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => void addCapability(e)}
                className="space-y-3 border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E] p-5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <input
                    required
                    placeholder="Title"
                    value={newCap.title}
                    onChange={(e) =>
                      setNewCap({ ...newCap, title: e.target.value })
                    }
                    className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm sm:col-span-4"
                  />
                  <input
                    required
                    placeholder="Description"
                    value={newCap.description}
                    onChange={(e) =>
                      setNewCap({ ...newCap, description: e.target.value })
                    }
                    className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm sm:col-span-5"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newCap.sortOrder}
                    onChange={(e) =>
                      setNewCap({
                        ...newCap,
                        sortOrder: Number(e.target.value),
                      })
                    }
                    className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm sm:col-span-1"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer bg-[#FFFFFF] px-4 py-2 editorial-index text-[10px] font-medium text-[#050505] sm:col-span-2"
                  >
                    ADD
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

              <div className="divide-y divide-[rgba(255,255,255,0.14)] border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E]">
                {capabilities.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-4 p-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="aspect-[16/10] w-16 overflow-hidden border border-[rgba(255,255,255,0.14)] bg-[#050505]">
                        {findAsset(c.previewMediaId) && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={findAsset(c.previewMediaId)!.url}
                            alt={c.title}
                            className="h-full w-full object-cover grayscale"
                          />
                        )}
                      </div>
                      <div>
                        <p className="font-display text-xl font-bold uppercase">
                          {c.title}
                        </p>
                        <p className="text-xs text-[#8A8A8A]">{c.description}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteCapability(c.id)}
                      className="cursor-pointer border border-[rgba(255,255,255,0.2)] p-2 hover:bg-[#FFFFFF] hover:text-[#050505]"
                      aria-label={`Delete ${c.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EXPERIENCE */}
          {activeTab === "experience" && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => void addExperience(e)}
                className="space-y-3 border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E] p-5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    required
                    placeholder="Organisation"
                    value={newExp.organisation}
                    onChange={(e) =>
                      setNewExp({ ...newExp, organisation: e.target.value })
                    }
                    className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Role"
                    value={newExp.role}
                    onChange={(e) =>
                      setNewExp({ ...newExp, role: e.target.value })
                    }
                    className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Period Label"
                    value={newExp.periodLabel}
                    onChange={(e) =>
                      setNewExp({ ...newExp, periodLabel: e.target.value })
                    }
                    className="border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="Description"
                  value={newExp.description}
                  onChange={(e) =>
                    setNewExp({ ...newExp, description: e.target.value })
                  }
                  className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
                />
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-2 editorial-index text-[10px]">
                    <input
                      type="checkbox"
                      checked={newExp.verified}
                      onChange={(e) =>
                        setNewExp({ ...newExp, verified: e.target.checked })
                      }
                    />
                    PRIMARY ROLE
                  </label>
                  <button
                    type="submit"
                    className="cursor-pointer bg-[#FFFFFF] px-5 py-2 editorial-index text-[10px] font-medium text-[#050505]"
                  >
                    ADD EXPERIENCE
                  </button>
                </div>
              </form>

              <div className="divide-y divide-[rgba(255,255,255,0.14)] border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E]">
                {experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <p className="font-display text-xl font-bold uppercase">
                        {exp.organisation}
                      </p>
                      <p className="editorial-index text-[10px] text-[#8A8A8A]">
                        {exp.role} · {exp.periodLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteExperience(exp.id)}
                      className="cursor-pointer border border-[rgba(255,255,255,0.2)] p-2 hover:bg-[#FFFFFF] hover:text-[#050505]"
                      aria-label={`Delete ${exp.organisation}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SITE SETTINGS & IMAGE SLOTS */}
          {activeTab === "settings" && (
            <form
              onSubmit={(e) => void saveSettings(e)}
              className="space-y-6 border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E] p-6"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="editorial-index mb-1 block text-[10px] text-[#8A8A8A]">
                    HERO TITLE
                  </label>
                  <input
                    value={settings.heroTitle}
                    onChange={(e) =>
                      setSettings({ ...settings, heroTitle: e.target.value })
                    }
                    className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="editorial-index mb-1 block text-[10px] text-[#8A8A8A]">
                    CONTACT EMAIL
                  </label>
                  <input
                    type="email"
                    value={settings.contactEmail}
                    onChange={(e) =>
                      setSettings({ ...settings, contactEmail: e.target.value })
                    }
                    className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="editorial-index mb-1 block text-[10px] text-[#8A8A8A]">
                  HERO SUBTITLE
                </label>
                <input
                  value={settings.heroSubtitle}
                  onChange={(e) =>
                    setSettings({ ...settings, heroSubtitle: e.target.value })
                  }
                  className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="editorial-index mb-1 block text-[10px] text-[#8A8A8A]">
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
                  className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2 text-sm"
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
              <div className="border-t border-[rgba(255,255,255,0.14)] pt-6">
                <p className="editorial-index mb-4 text-[10px] text-[#F5F5F5]">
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
                  className="cursor-pointer bg-[#FFFFFF] px-6 py-3 editorial-index text-[11px] font-medium text-[#050505]"
                >
                  SAVE SETTINGS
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
                        ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#050505]"
                        : "border-[rgba(255,255,255,0.2)] text-[#8A8A8A]"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-[rgba(255,255,255,0.14)] border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E]">
                {inquiries.length === 0 ? (
                  <p className="p-6 editorial-index text-xs text-[#8A8A8A]">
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
                          <p className="editorial-index text-[10px] text-[#8A8A8A]">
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
                            className="cursor-pointer border border-[rgba(255,255,255,0.2)] px-2.5 py-1 editorial-index text-[9px] hover:bg-[#FFFFFF] hover:text-[#050505]"
                          >
                            REVIEWED
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateInquiryStatus(inq.id, "ARCHIVED")
                            }
                            className="cursor-pointer border border-[rgba(255,255,255,0.2)] px-2.5 py-1 editorial-index text-[9px] hover:bg-[#FFFFFF] hover:text-[#050505]"
                          >
                            ARCHIVE
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteInquiry(inq.id)}
                            aria-label={`Delete inquiry from ${inq.name}`}
                            className="cursor-pointer border border-[rgba(255,255,255,0.2)] p-1.5 hover:bg-[#FFFFFF] hover:text-[#050505]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm leading-relaxed text-[#F5F5F5]/90">
                        {inq.message}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {inq.scopes.map((s) => (
                          <span
                            key={s}
                            className="border border-[rgba(255,255,255,0.16)] px-2 py-0.5 editorial-index text-[9px] text-[#8A8A8A]"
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
                  className="cursor-pointer border border-[#FFFFFF] px-4 py-2.5 editorial-index text-[10px] hover:bg-[#FFFFFF] hover:text-[#050505]"
                >
                  REVOKE ALL OTHER SESSIONS
                </button>
                <button
                  type="button"
                  onClick={() => void regenerateRecoveryCodes()}
                  className="cursor-pointer bg-[#FFFFFF] px-4 py-2.5 editorial-index text-[10px] font-medium text-[#050505]"
                >
                  REGENERATE RECOVERY CODES
                </button>
              </div>

              {recoveryCodes && (
                <div className="border border-[#FFFFFF] bg-[#0E0E0E] p-5">
                  <p className="editorial-index mb-3 text-[10px]">
                    NEW RECOVERY CODES (SHOWN ONCE):
                  </p>
                  <ul className="grid grid-cols-2 gap-2 font-mono-label text-xs sm:grid-cols-5">
                    {recoveryCodes.map((rc) => (
                      <li
                        key={rc}
                        className="border border-[rgba(255,255,255,0.16)] bg-[#050505] px-2 py-1.5 text-center"
                      >
                        {rc}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="divide-y divide-[rgba(255,255,255,0.14)] border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E]">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <p className="editorial-index text-xs text-[#F5F5F5]">
                        {s.maskedId} {s.isCurrent ? "· CURRENT" : ""} · IP{" "}
                        {s.ipHashLabel}
                      </p>
                      <p className="max-w-lg truncate font-mono-label text-[10px] text-[#8A8A8A]">
                        {s.userAgent}
                      </p>
                    </div>
                    {!s.isCurrent && (
                      <button
                        type="button"
                        onClick={() => void revokeSingleSession(s.id)}
                        className="cursor-pointer border border-[rgba(255,255,255,0.2)] px-3 py-1 editorial-index text-[10px] hover:bg-[#FFFFFF] hover:text-[#050505]"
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
              <div className="flex flex-wrap items-center justify-between gap-4 border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E] p-4">
                <div className="flex items-center gap-2 editorial-index text-[11px]">
                  {chainValid === true && (
                    <>
                      <ShieldCheck className="h-4 w-4 text-[#FFFFFF]" />
                      <span>HASH CHAIN: VALID</span>
                    </>
                  )}
                  {chainValid === false && (
                    <>
                      <ShieldAlert className="h-4 w-4 text-[#FFFFFF]" />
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
                          ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#050505]"
                          : "border-[rgba(255,255,255,0.2)] text-[#8A8A8A]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E]">
                <table className="w-full text-left font-mono-label text-[10px]">
                  <thead className="border-b border-[rgba(255,255,255,0.14)] bg-[#050505] uppercase text-[#8A8A8A]">
                    <tr>
                      <th className="px-4 py-3">TIME</th>
                      <th className="px-4 py-3">ACTOR</th>
                      <th className="px-4 py-3">ACTION</th>
                      <th className="px-4 py-3">RESOURCE</th>
                      <th className="px-4 py-3">RISK</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(255,255,255,0.08)]">
                    {auditEntries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="whitespace-nowrap px-4 py-3 text-[#8A8A8A]">
                          {new Date(entry.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-[#F5F5F5]">
                          {entry.actorEmail ?? "system"}
                        </td>
                        <td className="px-4 py-3 text-[#F5F5F5]">
                          {entry.action}
                        </td>
                        <td className="px-4 py-3 text-[#8A8A8A]">
                          {entry.resourceType}
                        </td>
                        <td className="px-4 py-3">
                          <span className="border border-[rgba(255,255,255,0.25)] px-2 py-0.5 uppercase">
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
