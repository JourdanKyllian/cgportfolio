import { describe, expect, it } from "vitest";
import {
  ALL_ALLOWED_SUBJECTS,
  DEFAULT_CONTACT_SUBJECT,
  PRESTATION_CATEGORIES,
} from "@/lib/data/prestationsCatalog";

describe("prestationsCatalog", () => {
  it("contains non-empty categories with unique IDs", () => {
    expect(PRESTATION_CATEGORIES.length).toBeGreaterThan(0);

    const categoryIds = PRESTATION_CATEGORIES.map((c) => c.id);
    expect(new Set(categoryIds).size).toBe(categoryIds.length);

    const itemIds = PRESTATION_CATEGORIES.flatMap((c) =>
      c.items.map((item) => item.id)
    );
    expect(itemIds.length).toBeGreaterThan(0);
    expect(new Set(itemIds).size).toBe(itemIds.length);
  });

  it("includes default spontaneous subject in allowed contact subjects", () => {
    expect(ALL_ALLOWED_SUBJECTS).toContain(DEFAULT_CONTACT_SUBJECT);
  });

  it("contains no public price symbols (€) in showcase descriptions", () => {
    for (const cat of PRESTATION_CATEGORIES) {
      for (const item of cat.items) {
        expect(item.summary).not.toContain("€");
        for (const deliv of item.deliverables) {
          expect(deliv).not.toContain("€");
        }
      }
    }
  });
});
