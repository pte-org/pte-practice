"use client";

import { useEffect, useState } from "react";
import { AppIcon, DuoIcon, Modal, useToast } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { fetchProfile, saveProfile } from "./exam-date-api";
import {
  buildCalendarDays,
  daysUntilExam,
  examDateBounds,
  formatExamDate,
  formatMonthYearHeader,
  formatShortExamDate,
  getWeekdayLabels,
  examDateYears,
  isExamDateInBounds,
  parseManualExamDate,
} from "./exam-date";

/**
 * Target exam date indicator with Google Calendar / Material Date Picker styled modal dialog.
 * Loads the student's planned exam date and allows selecting days visually or typing directly.
 */
export function ExamDateLine() {
  const { t, locale } = useTranslation();
  const { showToast } = useToast();
  const [examDate, setExamDate] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  // Calendar navigation state
  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());
  const [manualInput, setManualInput] = useState<boolean>(false);
  const [showYearPicker, setShowYearPicker] = useState<boolean>(false);
  const [manualDateText, setManualDateText] = useState<string>("");
  const [dateOutOfRange, setDateOutOfRange] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetchProfile()
      .then((profile) => {
        if (active) {
          setExamDate(profile.examDate);
          setSelectedDate(profile.examDate ?? "");
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const bounds = examDateBounds();
  const [minYear, minMonth] = bounds.min.split("-").map(Number);
  const [maxYear, maxMonth] = bounds.max.split("-").map(Number);

  const years = examDateYears(bounds);

  const handleOpen = () => {
    // A date that has passed cannot be kept, so the picker opens on this month with nothing selected.
    const upcoming = examDate && isExamDateInBounds(examDate, bounds) ? examDate : "";
    setSelectedDate(upcoming);
    const [y, m] = (upcoming || bounds.todayStr).split("-").map(Number);
    setViewYear(y || new Date().getFullYear());
    setViewMonth(m ? m - 1 : new Date().getMonth());
    if (upcoming) {
      const [ey, em, ed] = upcoming.split("-");
      setManualDateText(`${ed}/${em}/${ey}`);
    } else {
      setManualDateText("");
    }
    setManualInput(false);
    setShowYearPicker(false);
    setDateOutOfRange(false);
    setOpen(true);
  };

  const toggleManualInput = () => {
    if (!manualInput) {
      if (selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
        const [y, m, d] = selectedDate.split("-");
        setManualDateText(`${d}/${m}/${y}`);
      }
      setManualInput(true);
      setShowYearPicker(false);
    } else {
      setManualInput(false);
    }
  };

  const handleManualDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setManualDateText(val);
    const parsed = parseManualExamDate(val, bounds);
    if (parsed.kind === "incomplete") {
      setDateOutOfRange(false);
      return;
    }
    // A date the server would refuse is not kept as the selection, so Save cannot send it.
    setSelectedDate(parsed.kind === "valid" ? parsed.iso : "");
    setDateOutOfRange(parsed.kind === "outOfRange");
    setViewYear(parsed.year);
    setViewMonth(parsed.monthIndex);
  };

  const handleClose = () => {
    if (busy) return;
    setOpen(false);
  };

  const handleSave = async () => {
    if (!selectedDate || busy) return;
    setBusy(true);
    try {
      await saveProfile(selectedDate);
      setExamDate(selectedDate);
      setOpen(false);
      showToast(t("examDate.saveSuccess"), { tone: "success" });
    } catch {
      showToast(t("examDate.saveError"), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await saveProfile(null);
      setExamDate(null);
      setSelectedDate("");
      setOpen(false);
      showToast(t("examDate.clearSuccess"), { tone: "success" });
    } catch {
      showToast(t("examDate.saveError"), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const isPrevDisabled =
    viewYear < minYear || (viewYear === minYear && viewMonth <= minMonth - 1);
  const isNextDisabled =
    viewYear > maxYear || (viewYear === maxYear && viewMonth >= maxMonth - 1);

  const handlePrevMonth = () => {
    if (isPrevDisabled) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isNextDisabled) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (dateStr: string) => {
    setSelectedDate(dateStr);
    const [y, m, d] = dateStr.split("-");
    setManualDateText(`${d}/${m}/${y}`);
  };

  const handleSelectYear = (year: number) => {
    setViewYear(year);
    setShowYearPicker(false);
    if (selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      const [, m, d] = selectedDate.split("-");
      const daysInMonth = new Date(year, Number(m), 0).getDate();
      const iso = `${year}-${m}-${d}`;
      if (Number(d) <= daysInMonth && isExamDateInBounds(iso, bounds)) {
        setSelectedDate(iso);
        setManualDateText(`${d}/${m}/${year}`);
        setDateOutOfRange(false);
      }
    }
  };

  const formattedDate = formatExamDate(examDate, locale);
  const daysLeft = daysUntilExam(examDate);
  const isPast = daysLeft !== null && daysLeft < 0;
  const headline = (): string => {
    if (loading) return t("examDate.loading");
    if (daysLeft === null) return t("examDate.notScheduled");
    if (isPast) return t("examDate.past");
    if (daysLeft === 0) return t("examDate.today");
    return daysLeft === 1 ? t("examDate.tomorrow") : t("examDate.daysLeft");
  };
  const [beforeCount, afterCount] = headline().split("{count}");
  const shortHeadline =
    formatShortExamDate(selectedDate, locale) ?? t("examDate.chooseDate");
  const weekdays = getWeekdayLabels(locale);
  const calendarData = buildCalendarDays(
    viewYear,
    viewMonth,
    selectedDate,
    bounds.min,
    bounds.max,
    bounds.todayStr,
  );

  return (
    <>
      <button className="exam-date-tile" type="button" title={t("examDate.editAria")} data-past={isPast || undefined}
        disabled={loading} onClick={handleOpen}>
        <DuoIcon name="calendar" tone={isPast ? "orange" : "blue"} size={22} />
        <span className="exam-date-copy">
          <strong>{beforeCount}{afterCount === undefined ? null : <><b>{daysLeft}</b>{afterCount}</>}</strong>
          {formattedDate ? <span>{t("examDate.label")} {formattedDate}</span> : null}
          {!loading && (isPast || !formattedDate)
            ? <span className="exam-date-action">{t(isPast ? "examDate.pickNew" : "examDate.schedule")}</span> : null}
        </span>
        <AppIcon name="edit" size={16} />
      </button>

      <Modal
        open={open}
        onClose={handleClose}
        size="sm"
        className="exam-calendar-dialog"
        isDismissDisabled={busy}
        closeOnBackdropClick={!busy}
      >
        <div className="exam-calendar-modal-content">
          {/* Top bar: Close (✕) and Save (Lưu) */}
          <div className="exam-calendar-topbar">
            <button
              type="button"
              className="exam-calendar-close-btn"
              onClick={handleClose}
              disabled={busy}
              aria-label={t("examDate.close")}
            >
              ✕
            </button>
            <button
              type="button"
              className="exam-calendar-save-btn"
              disabled={busy || !selectedDate || selectedDate === examDate || !isExamDateInBounds(selectedDate, bounds)}
              onClick={handleSave}
            >
              {t("examDate.save")}
            </button>
          </div>

          {/* Selected Date Headline with Edit Pencil / Calendar toggle */}
          <div className="exam-calendar-display">
            <div className="exam-calendar-label">{t("examDate.chooseDate")}</div>
            <div className="exam-calendar-display-row">
              <span className="exam-calendar-big-date">{shortHeadline}</span>
              <button
                type="button"
                className="exam-calendar-toggle-btn"
                onClick={toggleManualInput}
                aria-label={t("examDate.toggleManualInput")}
                title={t("examDate.toggleManualInput")}
              >
                <AppIcon name={manualInput ? "calendar" : "edit"} size={20} />
              </button>
            </div>
          </div>

          {manualInput ? (
            /* Mode 1: Manual Input (Screenshot 1) */
            <div className="exam-calendar-manual-container">
              <div className="exam-calendar-outlined-field">
                <label htmlFor="exam-date-text-input" className="exam-calendar-floating-label">
                  {t("examDate.inputLabel")}
                </label>
                <input
                  id="exam-date-text-input"
                  type="text"
                  inputMode="numeric"
                  className="exam-calendar-outlined-input"
                  placeholder="DD/MM/YYYY"
                  value={manualDateText}
                  onChange={handleManualDateChange}
                  autoFocus
                />
                {dateOutOfRange ? <p className="exam-calendar-field-error" role="alert">{t("examDate.outOfRange")}</p> : null}
              </div>
            </div>
          ) : (
            <>
              {/* Month & Year Navigation Row (Screenshot 2 & 3) */}
              <div className="exam-calendar-nav">
                <button
                  type="button"
                  className="exam-calendar-nav-title"
                  onClick={() => setShowYearPicker((v) => !v)}
                  aria-expanded={showYearPicker}
                >
                  <span>{formatMonthYearHeader(viewYear, viewMonth, locale)}</span>
                  <span className="exam-calendar-triangle">{showYearPicker ? "▲" : "▼"}</span>
                </button>
                <div className="exam-calendar-nav-arrows">
                  <button
                    type="button"
                    className="exam-calendar-nav-btn"
                    disabled={isPrevDisabled}
                    onClick={handlePrevMonth}
                    aria-label={t("examDate.prevMonth")}
                  >
                    <AppIcon name="chevronLeft" size={18} />
                  </button>
                  <button
                    type="button"
                    className="exam-calendar-nav-btn"
                    disabled={isNextDisabled}
                    onClick={handleNextMonth}
                    aria-label={t("examDate.nextMonth")}
                  >
                    <AppIcon name="chevronRight" size={18} />
                  </button>
                </div>
              </div>

              {showYearPicker ? (
                /* Mode 2: Year Selector Grid (Screenshot 2) */
                <div className="exam-calendar-years-container">
                  <div className="exam-calendar-years-grid">
                    {years.map((y) => (
                      <button
                        key={y}
                        type="button"
                        className={`exam-calendar-year-pill${y === viewYear ? " is-active" : ""}`}
                        onClick={() => handleSelectYear(y)}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                /* Mode 3: Calendar Days View (Screenshot 3) */
                <>
                  <div className="exam-calendar-weekdays" aria-hidden="true">
                    {weekdays.map((dayLabel, idx) => (
                      <span key={idx} className="exam-calendar-weekday">
                        {dayLabel}
                      </span>
                    ))}
                  </div>

                  <div className="exam-calendar-grid" role="grid">
                    {Array.from({ length: calendarData.leadingBlankCount }).map((_, i) => (
                      <span key={`blank-${i}`} className="exam-calendar-empty-slot" aria-hidden="true" />
                    ))}
                    {calendarData.days.map((cell) => (
                      <button
                        key={cell.dateStr}
                        type="button"
                        disabled={cell.isDisabled}
                        onClick={() => handleSelectDay(cell.dateStr)}
                        className={`exam-calendar-day${cell.isSelected ? " is-selected" : ""}${
                          cell.isToday && !cell.isSelected ? " is-today" : ""
                        }`}
                        aria-label={cell.dateStr}
                        aria-pressed={cell.isSelected}
                      >
                        {cell.day}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {/* Clear Exam Date action (if date already set) */}
          {examDate && !manualInput && !showYearPicker ? (
            <div className="exam-calendar-footer">
              <button
                type="button"
                className="exam-calendar-clear-btn"
                disabled={busy}
                onClick={handleClear}
              >
                {t("examDate.clear")}
              </button>
            </div>
          ) : null}
        </div>
      </Modal>
    </>
  );
}
