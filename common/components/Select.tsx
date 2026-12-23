"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { AppIcon } from "./AppIcon";

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

interface SelectChangeEvent {
  target: { value: string; name?: string };
}

export interface SelectProps {
  id?: string;
  name?: string;
  options: readonly SelectOption[];
  placeholder?: string;
  value?: string;
  onChange?: (event: SelectChangeEvent) => void;
  disabled?: boolean;
  className?: string;
  title?: string;
  size?: "sm" | "md";
  "aria-label"?: string;
}

interface ListPosition {
  top: number;
  left: number;
  minWidth: number;
}

const GAP_PX = 6;
const VIEWPORT_PADDING_PX = 8;

/**
 * Listbox select ported from @pte/ui's Select with the same props (the form label, search and table variant are left
 * out: practice has no use for them yet). The list renders in a portal, so a card or scroll area never clips it, and
 * it is styled by the app instead of the browser's native menu.
 */
export const Select = ({
  id, name, options, placeholder, value, onChange, disabled, className, title, size = "md",
  "aria-label": ariaLabel,
}: SelectProps): ReactElement => {
  const [isOpen, setIsOpen] = useState(false);
  const [listPosition, setListPosition] = useState<ListPosition | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const selectedOption = options.find((option) => option.value === value);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const listId = `${id ?? name ?? "select"}-options`;

  const firstEnabledIndex = (fromIndex: number, direction: 1 | -1): number => {
    for (let offset = 0; offset < options.length; offset += 1) {
      const index = (fromIndex + offset * direction + options.length) % options.length;
      if (!options[index]?.disabled) return index;
    }
    return -1;
  };

  useEffect(() => {
    if (!isOpen) return;
    const updateListPosition = (): void => {
      const button = buttonRef.current;
      const list = listRef.current;
      if (!button || !list) return;
      const buttonRect = button.getBoundingClientRect();
      const listRect = list.getBoundingClientRect();
      const opensAbove = buttonRect.bottom + GAP_PX + listRect.height > window.innerHeight
        && buttonRect.top - GAP_PX - listRect.height >= VIEWPORT_PADDING_PX;
      const top = opensAbove ? buttonRect.top - GAP_PX - listRect.height : buttonRect.bottom + GAP_PX;
      // Right-aligned with the button, so a picker at the end of a toolbar opens inwards.
      const preferredLeft = buttonRect.right - Math.max(listRect.width, buttonRect.width);
      const maxLeft = Math.max(VIEWPORT_PADDING_PX, window.innerWidth - listRect.width - VIEWPORT_PADDING_PX);
      setListPosition({
        top: Math.max(VIEWPORT_PADDING_PX, Math.min(top, window.innerHeight - listRect.height - VIEWPORT_PADDING_PX)),
        left: Math.max(VIEWPORT_PADDING_PX, Math.min(preferredLeft, maxLeft)),
        minWidth: buttonRect.width,
      });
    };
    updateListPosition();
    window.addEventListener("resize", updateListPosition);
    window.addEventListener("scroll", updateListPosition, true);
    return () => {
      window.removeEventListener("resize", updateListPosition);
      window.removeEventListener("scroll", updateListPosition, true);
    };
  }, [isOpen, options.length]);

  const openList = (nextIndex?: number): void => {
    setListPosition(null);
    const fallback = selectedIndex >= 0 ? selectedIndex : firstEnabledIndex(0, 1);
    setActiveIndex(nextIndex ?? (fallback >= 0 ? fallback : 0));
    setIsOpen(true);
  };

  const closeList = (): void => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  const selectOption = (option: SelectOption): void => {
    if (option.disabled) return;
    onChange?.({ target: { value: option.value, name } });
    closeList();
  };

  const moveActive = (direction: 1 | -1): void => {
    const nextIndex = firstEnabledIndex(activeIndex + direction, direction);
    if (nextIndex >= 0) setActiveIndex(nextIndex);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!isOpen) openList(direction === 1 ? firstEnabledIndex(0, 1) : firstEnabledIndex(options.length - 1, -1));
      else moveActive(direction);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!isOpen) {
        openList();
        return;
      }
      const option = options[activeIndex];
      if (option) selectOption(option);
      return;
    }
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      closeList();
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        id={id}
        disabled={disabled}
        title={title}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-controls={isOpen ? listId : undefined}
        aria-expanded={isOpen}
        aria-activedescendant={isOpen && options.length > 0 ? `${listId}-${activeIndex}` : undefined}
        onClick={() => (isOpen ? closeList() : openList())}
        onKeyDown={handleKeyDown}
        className={["select-trigger", size === "sm" ? "select-trigger-sm" : "", className ?? ""].filter(Boolean).join(" ")}
        data-open={isOpen || undefined}
      >
        <span className={selectedOption ? "select-value" : "select-value select-placeholder"}>
          {selectedOption?.label ?? placeholder ?? ""}
        </span>
        <AppIcon name="chevronDown" size={16} className="select-chevron" />
      </button>

      {isOpen && typeof document !== "undefined" && createPortal(
        <>
          <button type="button" aria-hidden="true" tabIndex={-1} onClick={closeList} className="select-backdrop" />
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            className="select-list"
            style={{
              top: listPosition?.top ?? 0,
              left: listPosition?.left ?? 0,
              minWidth: listPosition?.minWidth,
              visibility: listPosition ? "visible" : "hidden",
            }}
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={option.disabled || undefined}
                data-active={index === activeIndex || undefined}
                className="select-option"
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectOption(option)}
              >
                <span>{option.label}</span>
                {option.value === value ? <AppIcon name="check" size={16} className="select-check" /> : null}
              </li>
            ))}
          </ul>
        </>,
        document.body,
      )}
    </>
  );
};
