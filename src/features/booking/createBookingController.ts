import { createMemo, createSignal, onCleanup, onSettled } from "solid-js";
import {
  BookingApiError,
  createPublicBooking,
  fetchTeacherSlots,
  fetchTeachers,
  isAbortError,
  type BookingRecurrence,
  type BookingTeacher,
} from "./bookingApi";
import { CURRICULUM_PROGRAMS, type CurriculumId } from "./curriculum";
import {
  BOOKING_MONTHS,
  buildSlotSchedule,
  createBookingWindow,
  dateKeyForDay,
  daysInMonth,
  DEFAULT_LESSON_MINUTES,
  formatDateHeading,
  formatDateWithWeekday,
  formatFullDateLabel,
  formatLocalTime,
  formatMonthLabel,
  localDateKey,
  localTimeZoneLabel,
  mondayFirstBlankCount,
  monthStart,
  parseLocalDateKey,
  type LessonDuration,
  type SlotOption,
  type SlotSchedule,
} from "./bookingDates";

export type BookingStep = "interests" | "choose" | "details" | "review" | "success";
export type LoadStatus = "loading" | "ready" | "error";
export type SlotsStatus = "idle" | "loading" | "ready" | "error";
export type SubmitStatus = "idle" | "submitting" | "error";
export type SubmitErrorKind = "conflict" | "other" | null;
export type ClassKind = "regular" | "trial";
export type BookingFrequency = "single" | "weekly";

export interface BookingConfirmation {
  summaryTitle: string;
  classLine: string;
  dateLabel: string;
  timeRangeLabel: string;
  weekly: boolean;
  trialSeriesNote: string | null;
  name: string;
  curriculumLabel: string;
}

const TEACHERS_ERROR = "老师信息加载失败，请检查网络后重试。";
const SLOTS_ERROR = "可预约时间加载失败，请检查网络后重试。";
const CONFLICT_MESSAGE = "该时间段刚被预约，请选择其他时间。";
const EMPTY_SLOTS: readonly SlotOption[] = [];
const TRIAL_SERIES_NOTE = "首节为体验课，其余为常规课。";

interface FirstAvailability {
  offset: number;
  day: number;
}

/**
 * Owns the live booking flow:
 * teachers from `/api/public/teachers`, availability from `/api/public/slots`
 * (fetched per teacher + class length for the current + next two months), and
 * the booking request (single or weekly, regular or trial) to
 * `/api/public/bookings`.
 */
export function createBookingController(now: Date = new Date()) {
  const range = createBookingWindow(now);
  const timeZone = localTimeZoneLabel();

  /* Teachers ---------------------------------------------------------------- */
  const [teachers, setTeachers] = createSignal<BookingTeacher[]>([]);
  const [teachersStatus, setTeachersStatus] = createSignal<LoadStatus>("loading");
  const [teachersError, setTeachersError] = createSignal<string | null>(null);
  const [selectedTeacherId, setSelectedTeacherId] = createSignal<string | null>(null);

  /* Slots + calendar -------------------------------------------------------- */
  const [slotsByDate, setSlotsByDate] = createSignal<SlotSchedule>(new Map());
  const [slotsStatus, setSlotsStatus] = createSignal<SlotsStatus>("idle");
  const [slotsError, setSlotsError] = createSignal<string | null>(null);
  const [slotsNotice, setSlotsNotice] = createSignal<string | null>(null);
  const [monthOffset, setMonthOffset] = createSignal(0);
  const [selectedDay, setSelectedDay] = createSignal<number | null>(null);
  const [selectedSlot, setSelectedSlot] = createSignal<SlotOption | null>(null);

  /* Curriculum interests + flow --------------------------------------------- */
  const [selectedCurriculumIds, setSelectedCurriculumIds] = createSignal<CurriculumId[]>([]);

  /* Class options + flow ---------------------------------------------------- */
  const [classKind, _setClassKind] = createSignal<ClassKind>("regular");
  const [durationMinutes, _setDurationMinutes] =
    createSignal<LessonDuration>(DEFAULT_LESSON_MINUTES);
  const [frequency, _setFrequency] = createSignal<BookingFrequency>("single");

  const [step, setStep] = createSignal<BookingStep>("interests");
  const [studentName, setStudentName] = createSignal("");
  const [studentAge, setStudentAge] = createSignal("");
  const [parentWechat, setParentWechat] = createSignal("");
  const [submitStatus, setSubmitStatus] = createSignal<SubmitStatus>("idle");
  const [submitError, setSubmitError] = createSignal<string | null>(null);
  const [submitErrorKind, setSubmitErrorKind] = createSignal<SubmitErrorKind>(null);
  const [confirmed, setConfirmed] = createSignal<BookingConfirmation | null>(null);

  /* Network bookkeeping ----------------------------------------------------- */
  const slotsCache = new Map<string, SlotSchedule>();
  let teachersAbort: AbortController | undefined;
  let slotsAbort: AbortController | undefined;
  let bookingAbort: AbortController | undefined;
  let teachersRequestId = 0;
  let slotsRequestId = 0;
  let bookingRequestId = 0;
  let bookingInFlight = false;

  onCleanup(() => {
    teachersRequestId += 1;
    slotsRequestId += 1;
    bookingRequestId += 1;
    teachersAbort?.abort();
    slotsAbort?.abort();
    bookingAbort?.abort();
  });

  /* Derived state ----------------------------------------------------------- */

  const selectedCurriculum = createMemo(() =>
    CURRICULUM_PROGRAMS.filter((program) =>
      selectedCurriculumIds().includes(program.id),
    ),
  );

  const hasCurriculum = createMemo(() => selectedCurriculum().length > 0);

  const curriculumLabel = createMemo(() =>
    selectedCurriculum()
      .map((program) => program.name)
      .join("、"),
  );

  const selectedTeacher = createMemo(
    () => teachers().find((teacher) => teacher.id === selectedTeacherId()) ?? null,
  );

  const currentMonth = createMemo(() => monthStart(range.today, monthOffset()));
  const monthLabel = createMemo(() => formatMonthLabel(currentMonth()));

  const calendarBlanks = createMemo(() =>
    Array.from({ length: mondayFirstBlankCount(currentMonth()) }, (_, index) => index),
  );

  const calendarDays = createMemo(() =>
    Array.from({ length: daysInMonth(currentMonth()) }, (_, index) => index + 1),
  );

  const selectedDate = createMemo(() => {
    const day = selectedDay();
    if (day === null) return null;
    const month = currentMonth();
    return new Date(month.getFullYear(), month.getMonth(), day);
  });

  const selectedDateKey = createMemo(() => {
    const date = selectedDate();
    return date ? localDateKey(date) : null;
  });

  const selectedTimes = createMemo(() => {
    const key = selectedDateKey();
    if (!key) return EMPTY_SLOTS;
    return slotsByDate().get(key) ?? EMPTY_SLOTS;
  });

  const canGoPrev = createMemo(
    () => monthOffset() > 0 && monthHasAvailability(monthOffset() - 1),
  );
  const canGoNext = createMemo(
    () => monthOffset() + 1 < BOOKING_MONTHS && monthHasAvailability(monthOffset() + 1),
  );

  const hasAvailability = createMemo(() => findFirstAvailability(slotsByDate()) !== null);

  const selectedDateHeading = createMemo(() => {
    const date = selectedDate();
    return date ? formatDateHeading(date) : "请选择日期";
  });

  const classKindLabel = createMemo(() => (classKind() === "trial" ? "体验课" : "常规课"));
  const frequencyLabel = createMemo(() => (frequency() === "weekly" ? "每周重复" : "单次预约"));
  const recurrence = createMemo<BookingRecurrence>(() =>
    frequency() === "weekly" ? "weekly" : "none",
  );
  const trialSeriesNote = createMemo(() =>
    classKind() === "trial" && frequency() === "weekly" ? TRIAL_SERIES_NOTE : null,
  );

  const timesLabel = createMemo(() => {
    const teacher = selectedTeacher();
    return teacher
      ? `与${teacher.displayName}老师上课 · ${durationMinutes()} 分钟`
      : `线上课程 · ${durationMinutes()} 分钟`;
  });

  const timeZoneNote = `你的当地时间 · ${timeZone}`;

  const summaryTitle = createMemo(() => {
    const teacher = selectedTeacher();
    return teacher ? `${teacher.displayName}老师 · ${teacher.subjectLabel}` : "";
  });

  const summaryClassLine = createMemo(
    () => `${classKindLabel()} · ${durationMinutes()} 分钟 · ${frequencyLabel()}`,
  );

  const summaryDateLabel = createMemo(() => {
    const date = selectedDate();
    return date ? formatDateWithWeekday(date) : "";
  });

  const summaryTimeLine = createMemo(() => {
    const slot = selectedSlot();
    return slot ? `${slot.timeRangeLabel} · 你的当地时间` : "";
  });

  /* Schedule helpers -------------------------------------------------------- */

  function firstDayAvailableInMonth(
    schedule: SlotSchedule,
    offset: number,
  ): number | null {
    const month = monthStart(range.today, offset);
    const total = daysInMonth(month);

    for (let day = 1; day <= total; day += 1) {
      if ((schedule.get(dateKeyForDay(month, day))?.length ?? 0) > 0) return day;
    }
    return null;
  }

  function findFirstAvailability(schedule: SlotSchedule): FirstAvailability | null {
    for (let offset = 0; offset < BOOKING_MONTHS; offset += 1) {
      const day = firstDayAvailableInMonth(schedule, offset);
      if (day !== null) return { offset, day };
    }
    return null;
  }

  function monthHasAvailability(offset: number): boolean {
    const month = monthStart(range.today, offset);
    const total = daysInMonth(month);
    const schedule = slotsByDate();

    for (let day = 1; day <= total; day += 1) {
      if ((schedule.get(dateKeyForDay(month, day))?.length ?? 0) > 0) return true;
    }
    return false;
  }

  function isDayAvailable(day: number): boolean {
    const month = currentMonth();
    return (slotsByDate().get(dateKeyForDay(month, day))?.length ?? 0) > 0;
  }

  function dayAriaLabel(day: number): string {
    const month = currentMonth();
    const date = new Date(month.getFullYear(), month.getMonth(), day);
    const label = formatFullDateLabel(date);
    return isDayAvailable(day) ? label : `${label}，不可预约`;
  }

  function preferredAvailability(
    schedule: SlotSchedule,
    preferredDateKey?: string | null,
  ): FirstAvailability | null {
    if (!preferredDateKey) return null;

    const date = parseLocalDateKey(preferredDateKey);
    if (!date) return null;

    const offset =
      (date.getFullYear() - range.today.getFullYear()) * 12 +
      date.getMonth() -
      range.today.getMonth();
    if (offset < 0 || offset >= BOOKING_MONTHS) return null;

    const month = monthStart(range.today, offset);
    const key = dateKeyForDay(month, date.getDate());
    if (key !== preferredDateKey) return null;
    if ((schedule.get(key)?.length ?? 0) === 0) return null;

    return { offset, day: date.getDate() };
  }

  function applySchedule(schedule: SlotSchedule, preferredDateKey?: string | null) {
    setSlotsByDate(schedule);
    setSelectedSlot(null);

    const target = preferredAvailability(schedule, preferredDateKey) ?? findFirstAvailability(schedule);
    if (target) {
      setMonthOffset(target.offset);
      setSelectedDay(target.day);
    } else {
      setMonthOffset(0);
      setSelectedDay(null);
    }
  }

  function slotCacheKey(teacherId: string, duration: LessonDuration): string {
    return `${teacherId}:${duration}`;
  }

  function clearTeacherSlots(teacherId: string) {
    for (const key of slotsCache.keys()) {
      if (key.startsWith(`${teacherId}:`)) slotsCache.delete(key);
    }
  }

  /* Loading: teachers ------------------------------------------------------- */

  async function loadTeachers() {
    const requestId = (teachersRequestId += 1);
    teachersAbort?.abort();
    const controller = new AbortController();
    teachersAbort = controller;

    // A new teacher list invalidates any in-flight schedule work.
    slotsRequestId += 1;
    slotsAbort?.abort();
    slotsCache.clear();

    setTeachersStatus("loading");
    setTeachersError(null);
    setTeachers([]);
    setSelectedTeacherId(null);
    setSlotsStatus("idle");
    setSlotsError(null);
    setSlotsNotice(null);
    setSlotsByDate(new Map());
    setSelectedSlot(null);
    setSelectedDay(null);
    setMonthOffset(0);

    try {
      const list = await fetchTeachers(controller.signal);
      if (requestId !== teachersRequestId) return;

      setTeachers(list);
      setTeachersStatus("ready");

      if (list.length === 0) return;

      const first = list[0];
      setSelectedTeacherId(first.id);
      await startSlotLoad(first, { force: true, clearNotice: true });
    } catch (error) {
      if (isAbortError(error) || requestId !== teachersRequestId) return;
      setTeachersStatus("error");
      setTeachersError(TEACHERS_ERROR);
    }
  }

  /* Loading: slots ---------------------------------------------------------- */

  async function startSlotLoad(
    teacher: BookingTeacher,
    options: {
      force?: boolean;
      clearNotice?: boolean;
      preferredDateKey?: string | null;
      /** Explicit length for event handlers that change duration in the same batch. */
      duration?: LessonDuration;
    } = {},
  ) {
    const {
      force = false,
      clearNotice = true,
      preferredDateKey = null,
      duration: requestedDuration,
    } = options;
    if (clearNotice) setSlotsNotice(null);

    const duration = requestedDuration ?? durationMinutes();
    const cacheKey = slotCacheKey(teacher.id, duration);

    if (!force) {
      const cached = slotsCache.get(cacheKey);
      if (cached) {
        slotsRequestId += 1;
        slotsAbort?.abort();
        slotsAbort = undefined;
        applySchedule(cached, preferredDateKey);
        setSlotsStatus("ready");
        setSlotsError(null);
        return;
      }
    }

    const requestId = (slotsRequestId += 1);
    slotsAbort?.abort();
    const controller = new AbortController();
    slotsAbort = controller;

    setSlotsStatus("loading");
    setSlotsError(null);
    setSlotsByDate(new Map());
    setSelectedSlot(null);
    setSelectedDay(null);
    setMonthOffset(0);

    try {
      const rawSlots = await fetchTeacherSlots(teacher.id, range, duration, controller.signal);
      if (
        requestId !== slotsRequestId ||
        selectedTeacherId() !== teacher.id ||
        durationMinutes() !== duration
      ) {
        return;
      }

      const schedule = buildSlotSchedule(rawSlots, range, new Date());
      slotsCache.set(cacheKey, schedule);
      applySchedule(schedule, preferredDateKey);
      setSlotsStatus("ready");
    } catch (error) {
      if (isAbortError(error) || requestId !== slotsRequestId) return;
      setSlotsStatus("error");
      setSlotsError(SLOTS_ERROR);
    }
  }

  /* User actions ------------------------------------------------------------ */

  function retryTeachers() {
    void loadTeachers();
  }

  function retrySlots() {
    const teacher = selectedTeacher();
    if (!teacher) return;
    void startSlotLoad(teacher, { force: true, clearNotice: true });
  }

  function selectTeacher(teacherId: string) {
    if (submitStatus() === "submitting") return;

    const teacher = teachers().find((item) => item.id === teacherId);
    if (!teacher) return;

    setSelectedTeacherId(teacher.id);
    setSelectedSlot(null);
    setSelectedDay(null);
    setMonthOffset(0);
    setSlotsNotice(null);
    setSubmitError(null);
    setSubmitErrorKind(null);
    setSubmitStatus("idle");

    void startSlotLoad(teacher, { force: false, clearNotice: true });
  }

  /** Changing class type or frequency resets the chosen time but keeps the day. */
  function resetTimeForOptionChange() {
    setSelectedSlot(null);
    setSlotsNotice(null);
    setSubmitError(null);
    setSubmitErrorKind(null);
  }

  function setClassKind(kind: ClassKind) {
    if (submitStatus() === "submitting" || classKind() === kind) return;
    _setClassKind(kind);
    resetTimeForOptionChange();
  }

  function setFrequency(next: BookingFrequency) {
    if (submitStatus() === "submitting" || frequency() === next) return;
    _setFrequency(next);
    resetTimeForOptionChange();
  }

  function setDurationMinutes(next: LessonDuration) {
    if (submitStatus() === "submitting" || durationMinutes() === next) return;

    const preferredDateKey = selectedDateKey();
    _setDurationMinutes(next);
    resetTimeForOptionChange();

    const teacher = selectedTeacher();
    if (!teacher) return;
    void startSlotLoad(teacher, {
      force: false,
      clearNotice: true,
      preferredDateKey,
      duration: next,
    });
  }

  function showMonth(offset: number) {
    if (offset < 0 || offset >= BOOKING_MONTHS) return;
    if (!monthHasAvailability(offset)) return;

    const day = firstDayAvailableInMonth(slotsByDate(), offset);
    setMonthOffset(offset);
    setSelectedDay(day);
    setSelectedSlot(null);
    setSlotsNotice(null);
  }

  function selectDay(day: number) {
    if (!isDayAvailable(day)) return;

    setSelectedDay(day);
    setSelectedSlot(null);
    setSlotsNotice(null);
  }

  function selectTime(slot: SlotOption) {
    const belongsToSelectedDay = selectedTimes().some(
      (option) =>
        option.scheduleId === slot.scheduleId && option.slotStart === slot.slotStart,
    );
    if (!belongsToSelectedDay) return;

    setSelectedSlot(slot);
    setSlotsNotice(null);
  }

  function toggleCurriculum(id: CurriculumId) {
    if (submitStatus() === "submitting") return;

    const current = selectedCurriculumIds();
    setSelectedCurriculumIds(
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function continueToChoose() {
    if (!hasCurriculum()) return;

    setSubmitStatus("idle");
    setSubmitError(null);
    setSubmitErrorKind(null);
    setStep("choose");
  }

  function backToInterests() {
    if (submitStatus() === "submitting") return;

    setSubmitStatus("idle");
    setSubmitError(null);
    setSubmitErrorKind(null);
    setStep("interests");
  }

  function continueToDetails() {
    if (slotsStatus() !== "ready" || !selectedSlot()) return;

    setSubmitStatus("idle");
    setSubmitError(null);
    setSubmitErrorKind(null);
    setStep("details");
  }

  function backToChoose() {
    if (submitStatus() === "submitting") return;

    setSubmitStatus("idle");
    setSubmitError(null);
    setSubmitErrorKind(null);
    setStep("choose");
  }

  function submitDetails() {
    const name = studentName().trim();
    const ageText = studentAge().trim();
    const wechat = parentWechat().trim();
    if (!name || !wechat || /\s/.test(wechat)) return;
    if (!/^\d{1,2}$/.test(ageText)) return;

    const age = Number(ageText);
    if (!Number.isInteger(age) || age < 0 || age > 17) return;

    setStudentName(name);
    setStudentAge(String(age));
    setParentWechat(wechat);
    setSubmitStatus("idle");
    setSubmitError(null);
    setSubmitErrorKind(null);
    setStep("review");
  }

  function editDetails() {
    if (submitStatus() === "submitting") return;

    setSubmitStatus("idle");
    setSubmitError(null);
    setSubmitErrorKind(null);
    setStep("details");
  }

  function failSubmit(message: string, kind: Exclude<SubmitErrorKind, null>) {
    setSubmitStatus("error");
    setSubmitErrorKind(kind);
    setSubmitError(message);
  }

  async function submitBooking(): Promise<boolean> {
    if (bookingInFlight) return false;

    const teacher = selectedTeacher();
    const slot = selectedSlot();
    const date = selectedDate();
    const name = studentName().trim();
    const ageText = studentAge().trim();
    const age = Number(ageText);
    const wechat = parentWechat().trim();
    const curriculum = selectedCurriculum();
    const curriculumNames = curriculum.map((program) => program.name);
    const minutes = durationMinutes();
    const recurrenceValue = recurrence();
    const isTrial = classKind() === "trial";
    if (
      !teacher ||
      !slot ||
      !date ||
      !name ||
      !wechat ||
      !Number.isInteger(age) ||
      age < 0 ||
      age > 17 ||
      curriculumNames.length === 0
    ) {
      return false;
    }

    const requestId = (bookingRequestId += 1);
    bookingAbort?.abort();
    const controller = new AbortController();
    bookingAbort = controller;
    bookingInFlight = true;

    setSubmitStatus("submitting");
    setSubmitError(null);
    setSubmitErrorKind(null);

    try {
      const response = await createPublicBooking(
        {
          scheduleId: slot.scheduleId,
          slotStart: slot.slotStart,
          durationMinutes: minutes,
          name,
          recurrence: recurrenceValue,
          isTrial,
          age,
          wechatId: wechat,
          curriculumInterests: curriculumNames,
        },
        controller.signal,
      );

      if (requestId !== bookingRequestId) return false;

      const returnedStart = response.firstSlotStart || response.slotStart || slot.slotStart;
      const parsedStart = new Date(returnedStart);
      const start = Number.isNaN(parsedStart.getTime()) ? slot.start : parsedStart;
      const end = new Date(start.getTime() + minutes * 60_000);

      setStudentName(name);
      setConfirmed({
        summaryTitle: `${teacher.displayName}老师 · ${teacher.subjectLabel}`,
        classLine: `${isTrial ? "体验课" : "常规课"} · ${minutes} 分钟 · ${
          recurrenceValue === "weekly" ? "每周重复" : "单次预约"
        }`,
        dateLabel: formatDateWithWeekday(start),
        timeRangeLabel: `${formatLocalTime(start)}–${formatLocalTime(end)}`,
        weekly: recurrenceValue === "weekly",
        trialSeriesNote: isTrial && recurrenceValue === "weekly" ? TRIAL_SERIES_NOTE : null,
        name,
        curriculumLabel: curriculumNames.join("、"),
      });
      clearTeacherSlots(teacher.id);
      setSubmitStatus("idle");
      setStep("success");
      return true;
    } catch (error) {
      if (isAbortError(error) || requestId !== bookingRequestId) return false;

      if (error instanceof BookingApiError) {
        if (error.status === 409) failSubmit(CONFLICT_MESSAGE, "conflict");
        else if (error.status === 400 && /name/i.test(error.message))
          failSubmit("请填写正确的姓名（1–100 个字符）。", "other");
        else if (error.status === 400 && /age/i.test(error.message))
          failSubmit("请填写正确的年龄（0–17 岁）。", "other");
        else if (error.status === 400 && /wechat/i.test(error.message))
          failSubmit("请填写正确的微信号（不含空格）。", "other");
        else if (error.status === 400) failSubmit("预约信息有误，请检查后重试。", "other");
        else if (error.status === 0) failSubmit("网络连接失败，请检查网络后重试。", "other");
        else failSubmit("提交失败，请稍后重试。", "other");
      } else {
        failSubmit("提交失败，请稍后重试。", "other");
      }
      return false;
    } finally {
      if (requestId === bookingRequestId) bookingInFlight = false;
    }
  }

  function chooseAnotherTime() {
    bookingRequestId += 1;
    bookingAbort?.abort();
    setSubmitStatus("idle");
    setSubmitError(null);
    setSubmitErrorKind(null);
    const preferredDateKey = selectedDateKey();
    setSelectedSlot(null);
    setStep("choose");
    setSlotsNotice(CONFLICT_MESSAGE);

    const teacher = selectedTeacher();
    if (teacher) {
      void startSlotLoad(teacher, {
        force: true,
        clearNotice: false,
        preferredDateKey,
      });
    }
  }

  function restart() {
    bookingRequestId += 1;
    bookingAbort?.abort();
    slotsCache.clear();

    setStudentName("");
    setStudentAge("");
    setParentWechat("");
    setSelectedCurriculumIds([]);
    _setClassKind("regular");
    _setDurationMinutes(DEFAULT_LESSON_MINUTES);
    _setFrequency("single");
    setSelectedSlot(null);
    setConfirmed(null);
    setSubmitStatus("idle");
    setSubmitError(null);
    setSubmitErrorKind(null);
    setSlotsNotice(null);
    setStep("interests");

    const first = teachers()[0];
    if (!first) return;

    setSelectedTeacherId(first.id);
    void startSlotLoad(first, {
      force: true,
      clearNotice: true,
      duration: DEFAULT_LESSON_MINUTES,
    });
  }

  onSettled(() => {
    void loadTeachers();
  });

  return {
    // status
    teachers,
    teachersStatus,
    teachersError,
    slotsStatus,
    slotsError,
    slotsNotice,
    step,
    submitStatus,
    submitError,
    submitErrorKind,
    confirmed,

    // selection
    selectedCurriculumIds,
    selectedCurriculum,
    hasCurriculum,
    curriculumLabel,
    selectedTeacherId,
    selectedTeacher,
    selectedSlot,
    studentName,
    studentAge,
    parentWechat,
    monthOffset,
    selectedDay,
    classKind,
    durationMinutes,
    frequency,
    classKindLabel,
    frequencyLabel,
    trialSeriesNote,

    // derived view data
    monthLabel,
    calendarBlanks,
    calendarDays,
    canGoPrev,
    canGoNext,
    hasAvailability,
    selectedDateHeading,
    selectedTimes,
    timesLabel,
    timeZoneNote,
    summaryTitle,
    summaryClassLine,
    summaryDateLabel,
    summaryTimeLine,

    // helpers
    isDayAvailable,
    dayAriaLabel,

    // actions
    retryTeachers,
    retrySlots,
    toggleCurriculum,
    continueToChoose,
    backToInterests,
    selectTeacher,
    setClassKind,
    setDurationMinutes,
    setFrequency,
    showMonth,
    selectDay,
    selectTime,
    continueToDetails,
    backToChoose,
    submitDetails,
    editDetails,
    submitBooking,
    chooseAnotherTime,
    restart,
    setStudentName,
    setStudentAge,
    setParentWechat,
  };
}

export type BookingController = ReturnType<typeof createBookingController>;
