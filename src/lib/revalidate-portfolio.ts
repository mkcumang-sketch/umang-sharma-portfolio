import { revalidatePath } from "next/cache";

/**
 * Revalidates all public portfolio routes immediately after an admin mutation
 * so updates appear on the live site without stale cache.
 */
export function revalidatePortfolio(slug?: string | null): void {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/work");
  revalidatePath("/automations");
  revalidatePath("/capabilities");
  revalidatePath("/experience");
  revalidatePath("/contact");
  if (slug) {
    revalidatePath(`/work/${slug}`);
    const encoded = encodeURIComponent(slug);
    if (encoded !== slug) {
      revalidatePath(`/work/${encoded}`);
    }
  }
}
