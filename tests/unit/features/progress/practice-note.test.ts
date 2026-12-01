import { describe, expect, it } from "vitest";
import { en } from "@/common/i18n/en";
import { vi } from "@/common/i18n/vi";

describe("progress practice note", () => {
  it("tells the Student in both languages that the figures are not exam scores", () => {
    expect(en.progress.practiceNote).toMatch(/not exam scores/i);
    expect(vi.progress.practiceNote).toMatch(/không phải điểm thi/i);
  });
});
