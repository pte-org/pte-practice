import { vi } from "vitest";

// The app defaults to Vietnamese, but the unit tests assert the English copy: run them with English as the default.
vi.mock("@/common/i18n/constants", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/common/i18n/constants")>()),
  DEFAULT_LOCALE: "en",
}));
