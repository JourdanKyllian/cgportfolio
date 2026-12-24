import { afterEach, describe, expect, it, vi } from "vitest";
import { formatBytes, optimizeImageToWebP } from "@/lib/mediaOptimize";

describe("formatBytes", () => {
  it("formats zero and negative values as 0 o", () => {
    expect(formatBytes(0)).toBe("0 o");
    expect(formatBytes(-42)).toBe("0 o");
  });

  it("formats bytes, kilobytes, megabytes, and gigabytes in French locale", () => {
    expect(formatBytes(512)).toBe("512 o");
    expect(formatBytes(2048)).toBe("2 Ko");
    expect(formatBytes(1.5 * 1024 * 1024)).toBe("1,5 Mo");
    expect(formatBytes(2.25 * 1024 * 1024 * 1024)).toBe("2,25 Go");
  });
});

describe("optimizeImageToWebP", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("passes through non-image files (e.g., mp4 video) untouched", async () => {
    const videoFile = new File(["video-bytes"], "clip.mp4", {
      type: "video/mp4",
    });

    const result = await optimizeImageToWebP(videoFile);
    expect(result.wasConverted).toBe(false);
    expect(result.file).toBe(videoFile);
    expect(result.originalBytes).toBe(videoFile.size);
    expect(result.optimizedBytes).toBe(videoFile.size);
  });

  it("passes through SVG images untouched", async () => {
    const svgFile = new File(["<svg></svg>"], "logo.svg", {
      type: "image/svg+xml",
    });

    const result = await optimizeImageToWebP(svgFile);
    expect(result.wasConverted).toBe(false);
    expect(result.file).toBe(svgFile);
  });

  it("passes through animated GIF images untouched", async () => {
    const gifFile = new File(["GIF89a"], "anim.gif", {
      type: "image/gif",
    });

    const result = await optimizeImageToWebP(gifFile);
    expect(result.wasConverted).toBe(false);
    expect(result.file).toBe(gifFile);
  });

  it("converts and resizes a large JPEG into a smaller WebP file", async () => {
    const originalUrlCreate = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-image");
    const originalUrlRevoke = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => undefined);

    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      imageSmoothingEnabled: true,
      imageSmoothingQuality: "high",
      drawImage,
    } as unknown as CanvasRenderingContext2D);

    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      (cb) => {
        cb(new Blob(["small"], { type: "image/webp" }));
      }
    );

    vi.spyOn(window, "Image").mockImplementation(
      function MockImage(this: HTMLImageElement) {
        Object.defineProperty(this, "naturalWidth", { value: 4000 });
        Object.defineProperty(this, "naturalHeight", { value: 3000 });
        setTimeout(() => this.onload?.(new Event("load")), 0);
      } as unknown as typeof Image
    );

    const largeJpeg = new File([new Uint8Array(5000)], "saumur-cso.jpg", {
      type: "image/jpeg",
    });

    const result = await optimizeImageToWebP(largeJpeg, 2000, 0.85);
    expect(result.wasConverted).toBe(true);
    expect(result.file.name).toBe("saumur-cso.webp");
    expect(result.file.type).toBe("image/webp");
    expect(result.optimizedBytes).toBeLessThan(result.originalBytes);
    expect(drawImage).toHaveBeenCalledTimes(1);
    expect(originalUrlCreate).toHaveBeenCalledTimes(1);
    expect(originalUrlRevoke).toHaveBeenCalledTimes(1);
  });

  it("keeps original file when converted WebP blob is not smaller", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-image");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      imageSmoothingEnabled: true,
      imageSmoothingQuality: "high",
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      (cb) => {
        cb(new Blob([new Uint8Array(2000)], { type: "image/webp" }));
      }
    );
    vi.spyOn(window, "Image").mockImplementation(
      function MockImage(this: HTMLImageElement) {
        Object.defineProperty(this, "naturalWidth", { value: 800 });
        Object.defineProperty(this, "naturalHeight", { value: 600 });
        setTimeout(() => this.onload?.(new Event("load")), 0);
      } as unknown as typeof Image
    );

    const tinyJpeg = new File([new Uint8Array(100)], "tiny.jpg", {
      type: "image/jpeg",
    });

    const result = await optimizeImageToWebP(tinyJpeg);
    expect(result.wasConverted).toBe(false);
    expect(result.file).toBe(tinyJpeg);
  });

  it("keeps original file when canvas context is unavailable", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-image");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.spyOn(window, "Image").mockImplementation(
      function MockImage(this: HTMLImageElement) {
        Object.defineProperty(this, "naturalWidth", { value: 800 });
        Object.defineProperty(this, "naturalHeight", { value: 600 });
        setTimeout(() => this.onload?.(new Event("load")), 0);
      } as unknown as typeof Image
    );

    const img = new File([new Uint8Array(500)], "photo.jpg", {
      type: "image/jpeg",
    });

    const result = await optimizeImageToWebP(img);
    expect(result.wasConverted).toBe(false);
    expect(result.file).toBe(img);
  });

  it("keeps original file when image fails to decode", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-bad");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(window, "Image").mockImplementation(
      function MockImage(this: HTMLImageElement) {
        setTimeout(() => this.onerror?.(new Event("error")), 0);
      } as unknown as typeof Image
    );

    const badImg = new File([new Uint8Array(500)], "corrupt.jpg", {
      type: "image/jpeg",
    });

    const result = await optimizeImageToWebP(badImg);
    expect(result.wasConverted).toBe(false);
    expect(result.file).toBe(badImg);
  });
});
