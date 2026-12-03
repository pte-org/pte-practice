import type { ReactElement } from "react";
import type { MockTestAction } from "./mock-test-row";
import "./mock-test-emblem.css";

interface MockTestEmblemProps {
  action: MockTestAction;
  answered: number;
  total: number;
  size?: number;
}

/** An exam paper with one line per skill and a clock, which becomes a tick once submitted; decorative, as the row says the same in words. */
export function MockTestEmblem({ action, answered, total, size = 52 }: MockTestEmblemProps): ReactElement {
  const answeredPercent = total > 0 ? Math.min(answered / total, 1) * 100 : 0;
  return (
    <svg className="mock-emblem" width={size} height={size} viewBox="0 0 52 52" aria-hidden="true">
      <path className="mock-emblem-paper" d="M11 6a4 4 0 0 1 4-4h17l10 10v30a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4z" />
      <path className="mock-emblem-fold" d="M32 2v7a3 3 0 0 0 3 3h7z" />
      <path className="mock-emblem-line mock-emblem-speaking" d="M18 17h8" />
      <path className="mock-emblem-line mock-emblem-writing" d="M18 24h16" />
      <path className="mock-emblem-line mock-emblem-reading" d="M18 31h9" />
      <path className="mock-emblem-line mock-emblem-listening" d="M18 38h6" />
      <circle className={action === "RETAKE" ? "mock-emblem-badge mock-emblem-badge-done" : "mock-emblem-badge"} cx={38} cy={36} r={10} />
      <path className="mock-emblem-mark" d={action === "RETAKE" ? "M33.5 36.2l3.1 3.1 6-6.3" : "M38 30.5V36l3.6 2.4"} />
      {action === "CONTINUE" ? (
        <>
          <path className="mock-emblem-track" d="M6 51h40" />
          {answeredPercent > 0 ? <path className="mock-emblem-bar" d="M6 51h40" pathLength={100} strokeDasharray={`${answeredPercent} 200`} /> : null}
        </>
      ) : null}
    </svg>
  );
}
