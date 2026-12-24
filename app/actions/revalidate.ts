"use server";

import { revalidatePath } from "next/cache";

export async function purgeCache(slug?: string): Promise<void> {
  revalidatePath("/");
  revalidatePath("/galeries");
  revalidatePath("/contact");
  if (slug) {
    revalidatePath(`/galeries/${slug}`);
  }
}
