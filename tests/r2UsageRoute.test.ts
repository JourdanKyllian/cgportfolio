import { afterEach, describe, expect, it } from "vitest";
import { GET } from "@/app/api/admin/r2-usage/route";

describe("GET /api/admin/r2-usage", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns preview mode and 10 Go free tier limit when R2 env vars are absent", async () => {
    delete process.env.R2_ACCOUNT_ID;
    delete process.env.R2_ACCESS_KEY_ID;
    delete process.env.R2_SECRET_ACCESS_KEY;
    delete process.env.R2_BUCKET_NAME;

    const response = await GET();
    const json = (await response.json()) as {
      usedBytes: number;
      limitBytes: number;
      objectCount: number;
      mode: string;
    };

    expect(response.status).toBe(200);
    expect(json.limitBytes).toBe(10_000_000_000);
    expect(json.usedBytes).toBe(0);
    expect(json.objectCount).toBe(0);
    expect(json.mode).toBe("preview");
  });

  it("returns configured mode when all R2 env vars are present", async () => {
    process.env.R2_ACCOUNT_ID = "acc-123";
    process.env.R2_ACCESS_KEY_ID = "key-123";
    process.env.R2_SECRET_ACCESS_KEY = "secret-123";
    process.env.R2_BUCKET_NAME = "cg-media";

    const response = await GET();
    const json = (await response.json()) as { mode: string };

    expect(response.status).toBe(200);
    expect(json.mode).toBe("configured");
  });
});
