import { describe, expect, it } from "vitest";
import {
  deleteMediaFromStorage,
  extractYoutubeId,
  getHeroMedia,
  getMediaUrl,
  getYoutubeEmbedUrl,
  uploadMediaToStorage,
} from "@/lib/storage";

describe("getMediaUrl", () => {
  it("falls back to hero poster when path is empty", () => {
    expect(getMediaUrl("")).toBe("/images/hero-poster.jpg");
  });

  it("returns absolute http, https, and blob URLs unchanged", () => {
    expect(getMediaUrl("http://example.com/a.webp")).toBe(
      "http://example.com/a.webp"
    );
    expect(getMediaUrl("https://media.cgaudiovisuel.fr/a.webp")).toBe(
      "https://media.cgaudiovisuel.fr/a.webp"
    );
    expect(getMediaUrl("blob:http://localhost:3000/1234")).toBe(
      "blob:http://localhost:3000/1234"
    );
  });

  it("normalizes relative paths in local-mock mode", () => {
    expect(
      getMediaUrl("images/test.webp", { driver: "local-mock", baseUrl: "" })
    ).toBe("/images/test.webp");
    expect(
      getMediaUrl("/images/test.webp", { driver: "local-mock", baseUrl: "" })
    ).toBe("/images/test.webp");
  });

  it("keeps bundled /images/ assets local even when R2 driver is enabled", () => {
    expect(
      getMediaUrl("/images/hero-poster.jpg", {
        driver: "r2",
        baseUrl: "https://media.cgaudiovisuel.fr",
      })
    ).toBe("/images/hero-poster.jpg");
    expect(
      getMediaUrl("images/portrait-elevage.jpg", {
        driver: "r2",
        baseUrl: "https://media.cgaudiovisuel.fr",
      })
    ).toBe("/images/portrait-elevage.jpg");
  });

  it("prepends clean Cloudflare R2 base URL when configured", () => {
    expect(
      getMediaUrl("/projects/cso.webp", {
        driver: "r2",
        baseUrl: "https://media.cgaudiovisuel.fr///",
      })
    ).toBe("https://media.cgaudiovisuel.fr/projects/cso.webp");
    expect(
      getMediaUrl("projects/cso.webp", {
        driver: "r2",
        baseUrl: "https://media.cgaudiovisuel.fr",
      })
    ).toBe("https://media.cgaudiovisuel.fr/projects/cso.webp");
  });
});

describe("YouTube helpers", () => {
  const validId = "dQw4w9WgXcQ";

  it("extracts video ID from watch, short, embed, and Shorts URLs", () => {
    expect(extractYoutubeId(`https://www.youtube.com/watch?v=${validId}`)).toBe(
      validId
    );
    expect(extractYoutubeId(`https://youtu.be/${validId}`)).toBe(validId);
    expect(extractYoutubeId(`https://www.youtube.com/embed/${validId}`)).toBe(
      validId
    );
    expect(extractYoutubeId(`https://www.youtube.com/shorts/${validId}`)).toBe(
      validId
    );
  });

  it("returns null for empty or non-YouTube URLs", () => {
    expect(extractYoutubeId("")).toBeNull();
    expect(extractYoutubeId("https://vimeo.com/123456")).toBeNull();
    expect(getYoutubeEmbedUrl("https://vimeo.com/123456")).toBeNull();
  });

  it("builds privacy-enhanced youtube-nocookie embed URL", () => {
    expect(getYoutubeEmbedUrl(`https://youtu.be/${validId}`)).toBe(
      `https://www.youtube-nocookie.com/embed/${validId}?rel=0`
    );
  });
});

describe("getHeroMedia", () => {
  it("returns image mode by default when no video env var is set", () => {
    const hero = getHeroMedia();
    expect(hero.mode).toBe("image");
    expect(hero.videoSrc).toBeNull();
    expect(hero.posterSrc).toBe("/images/hero-poster.jpg");
  });
});

describe("storage actions without Supabase", () => {
  it("returns a clear error when remote storage is not configured", async () => {
    const file = new File(["img"], "photo.webp", { type: "image/webp" });
    const res = await uploadMediaToStorage(file, "projects/test");
    expect(res).toEqual({ error: "Stockage distant non configuré." });
  });

  it("no-ops cleanly when deleting without Supabase or with empty path", async () => {
    await expect(deleteMediaFromStorage("")).resolves.toBeUndefined();
    await expect(
      deleteMediaFromStorage("projects/test/a.webp")
    ).resolves.toBeUndefined();
  });
});
