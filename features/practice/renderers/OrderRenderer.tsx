"use client";

import { useState } from "react";
import { stringArray } from "../answer-payloads";
import { useLocale } from "../../../common/i18n/LocaleProvider";
import type { TaskRendererProps } from "./RendererTypes";

export function OrderRenderer({ fixture, value, disabled = false, onChange }: TaskRendererProps) {
  const { t } = useLocale();
  const paragraphs = fixture.paragraphs ?? [];
  const savedOrder = stringArray(value.order);
  const hasSavedOrder = savedOrder.length === paragraphs.length;
  const order = hasSavedOrder ? savedOrder : paragraphs.map((item) => item.id);
  const byId = new Map(paragraphs.map((paragraph) => [paragraph.id, paragraph]));

  // The shuffled order is not an answer: only the first drag or arrow press saves one. Until then the question has
  // no answer, so the footer offers "Bỏ qua" and a quick click past it skips the question instead of sending the shuffle.

  // Dragging a row: `dragId` is the row in hand, `overId` the row it hovers (the dragged row lands in that slot).
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const endDrag = () => { setDragId(null); setOverId(null); };
  function drop(targetId: string) {
    const from = dragId === null ? -1 : order.indexOf(dragId);
    const to = order.indexOf(targetId);
    endDrag();
    if (from < 0 || to < 0 || from === to) return;
    const next = [...order];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange({ order: next });
  }

  function move(index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    onChange({ order: next });
  }

  return (
    <ol className="task-order-list">
      {order.map((id, index) => {
        const paragraph = byId.get(id);
        if (!paragraph) return null;
        return (
          <li key={id}
            className={`task-order-row${dragId === id ? " task-order-dragging" : ""}${overId === id && dragId !== id ? " task-order-over" : ""}`}
            draggable={!disabled}
            onDragStart={(event) => { setDragId(id); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", id); }}
            onDragOver={(event) => { if (dragId === null) return; event.preventDefault(); event.dataTransfer.dropEffect = "move"; if (overId !== id) setOverId(id); }}
            onDrop={(event) => { event.preventDefault(); drop(id); }}
            onDragEnd={endDrag}>
            <span className="task-order-grip" aria-hidden="true">⋮⋮</span>
            <span className="task-order-index">{index + 1}</span>
            <span className="task-order-text">{paragraph.text}</span>
            <span className="task-order-actions">
              <button type="button" className="icon-button" disabled={disabled || index === 0}
                aria-label={`${t("score.moveUp")} ${index + 1}`} onClick={() => move(index, -1)}>↑</button>
              <button type="button" className="icon-button" disabled={disabled || index === order.length - 1}
                aria-label={`${t("score.moveDown")} ${index + 1}`} onClick={() => move(index, 1)}>↓</button>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
