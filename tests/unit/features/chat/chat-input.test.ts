import { describe, expect, it } from "vitest";
import { CHAT_MAX_INPUT_CHARS } from "@/features/chat/constants";
import { remainingInputChars, validateChatInput } from "@/features/chat/chat-input";

describe("validateChatInput", () => {
  it("accepts a normal question and returns it trimmed", () => {
    expect(validateChatInput("  What is a gerund?  ")).toEqual({ ok: true, text: "What is a gerund?" });
  });

  it("keeps inner whitespace and newlines", () => {
    expect(validateChatInput("line one\n\nline  two")).toEqual({ ok: true, text: "line one\n\nline  two" });
  });

  it.each(["", " ", "   \n\t  "])("rejects empty input %j", (text) => {
    expect(validateChatInput(text)).toEqual({ ok: false, reason: "empty" });
  });

  it("accepts exactly 9999 characters", () => {
    const text = "a".repeat(9999);
    expect(validateChatInput(text)).toEqual({ ok: true, text });
  });

  it("rejects one character past the limit", () => {
    expect(validateChatInput("a".repeat(CHAT_MAX_INPUT_CHARS + 1))).toEqual({ ok: false, reason: "too_long" });
  });

  it("measures length after trimming", () => {
    const padded = `   ${"a".repeat(9999)}   `;
    expect(validateChatInput(padded)).toEqual({ ok: true, text: "a".repeat(9999) });
  });

  it("uses the shared limit constant", () => {
    expect(validateChatInput("b".repeat(CHAT_MAX_INPUT_CHARS)).ok).toBe(true);
    expect(validateChatInput("b".repeat(CHAT_MAX_INPUT_CHARS + 1)).ok).toBe(false);
  });
});

describe("remainingInputChars", () => {
  it("is the full limit for empty text", () => {
    expect(remainingInputChars("")).toBe(9999);
  });

  it("counts down as the student types", () => {
    expect(remainingInputChars("hello")).toBe(9994);
  });

  it("is zero at the limit", () => {
    expect(remainingInputChars("a".repeat(9999))).toBe(0);
  });

  it("goes negative past the limit", () => {
    expect(remainingInputChars("a".repeat(CHAT_MAX_INPUT_CHARS + 5))).toBe(-5);
  });
});
