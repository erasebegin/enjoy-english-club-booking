import {
  countCalendarDaysInclusive,
  type BookingWindow,
  type SlotLike,
} from "./bookingDates";

/**
 * Public partner API from the Thinkdrops Education backend.
 * Override with VITE_PUBLIC_API_URL when pointing at another deployment.
 */
export const PUBLIC_API_BASE_URL = (
  import.meta.env.VITE_PUBLIC_API_URL?.trim() || "https://edu.thinkdrops.co.uk"
).replace(/\/+$/, "");

/** The slots endpoint serves at most 60 days per request. */
const SLOT_CHUNK_DAYS = 60;
/** Extra days requested to absorb server/client timezone date boundaries. */
const SLOT_BUFFER_DAYS = 2;

/* -------------------------------------------------------------------------- */
/* Wire types                                                                  */
/* -------------------------------------------------------------------------- */

export interface ApiSubject {
  id: string;
  slug: string;
  nameEn: string;
  nameCn?: string | null;
}

export interface ApiTeacher {
  id: string;
  slug: string;
  name: string;
  nameCn?: string | null;
  role?: string | null;
  roleCn?: string | null;
  photoUrl?: string | null;
  subjects?: readonly ApiSubject[] | null;
}

export interface ApiSlot extends SlotLike {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  timezone: string;
  taken: boolean;
}

export interface BookingTeacher {
  id: string;
  slug: string;
  name: string;
  displayName: string;
  subjectLabel: string;
  photoUrl: string | null;
}

export type BookingRecurrence = "none" | "weekly";

export interface CreateBookingPayload {
  scheduleId: string;
  slotStart: string;
  durationMinutes: number;
  name: string;
  recurrence: BookingRecurrence;
  isTrial: boolean;
  age?: number;
  wechatId?: string;
  curriculumInterests?: string[];
}

export interface CreateBookingResponse {
  kind?: string;
  id?: string;
  bookingId?: string;
  seriesId?: string;
  status?: string;
  name?: string;
  firstSlotStart?: string;
  slotStart?: string;
  slotEnd?: string;
  [key: string]: unknown;
}

export class BookingApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BookingApiError";
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException) return error.name === "AbortError";
  return error instanceof Error && error.name === "AbortError";
}

/* -------------------------------------------------------------------------- */
/* Request plumbing                                                            */
/* -------------------------------------------------------------------------- */

type ApiRequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  signal?: AbortSignal;
  cache?: RequestCache;
};

function serverMessage(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;

  const record = data as Record<string, unknown>;
  const { error, message } = record;

  if (typeof error === "string" && error.trim()) return error;
  if (typeof message === "string" && message.trim()) return message;
  if (Array.isArray(message)) {
    const joined = message.filter((item): item is string => typeof item === "string").join("；");
    return joined || null;
  }
  return null;
}

async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${PUBLIC_API_BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
      cache: options.cache ?? "no-store",
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new BookingApiError("网络连接失败，请检查网络后重试。", 0);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new BookingApiError(
      serverMessage(data) ?? `请求失败（${response.status}）`,
      response.status,
    );
  }

  return data as T;
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function resolvePhotoUrl(value: unknown): string | null {
  const url = cleanText(value);
  if (!url) return null;
  if (url.startsWith("data:") || url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  if (url.startsWith("//")) return `https:${url}`;
  return `${PUBLIC_API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

function toBookingTeacher(api: ApiTeacher): BookingTeacher {
  const name = cleanText(api.name);
  const displayName = cleanText(api.nameCn) || name || cleanText(api.slug) || "老师";
  const subjects = Array.isArray(api.subjects)
    ? api.subjects
        .map((subject) => cleanText(subject?.nameCn) || cleanText(subject?.nameEn))
        .filter(Boolean)
    : [];
  const subjectLabel =
    subjects.join(" · ") ||
    cleanText(api.roleCn) ||
    cleanText(api.role) ||
    "在线课程";

  return {
    id: api.id,
    slug: cleanText(api.slug) || api.id,
    name: name || displayName,
    displayName,
    subjectLabel,
    photoUrl: resolvePhotoUrl(api.photoUrl),
  };
}

/* -------------------------------------------------------------------------- */
/* Public endpoints                                                            */
/* -------------------------------------------------------------------------- */

export async function fetchTeachers(signal?: AbortSignal): Promise<BookingTeacher[]> {
  const data = await apiRequest<ApiTeacher[]>("/api/public/teachers", {
    signal,
    cache: "no-store",
  });

  if (!Array.isArray(data)) {
    throw new BookingApiError("老师信息格式异常，请稍后重试。", 0);
  }

  return data
    .filter((teacher): teacher is ApiTeacher =>
      Boolean(teacher && typeof teacher === "object" && cleanText(teacher.id)),
    )
    .map(toBookingTeacher);
}

/**
 * Fetches all future slots for one teacher across the whole booking window
 * (current month + next two months), in 60-day chunks as the API requires.
 */
export async function fetchTeacherSlots(
  teacherId: string,
  range: BookingWindow,
  durationMinutes: number,
  signal?: AbortSignal,
): Promise<ApiSlot[]> {
  const totalDays =
    countCalendarDaysInclusive(range.today, range.lastAvailableDate) + SLOT_BUFFER_DAYS;

  const requests: Promise<ApiSlot[]>[] = [];
  for (let start = 0; start < totalDays; start += SLOT_CHUNK_DAYS) {
    const days = Math.min(SLOT_CHUNK_DAYS, totalDays - start);
    const params = new URLSearchParams({
      teacher: teacherId,
      duration: String(durationMinutes),
      start: String(start),
      days: String(days),
    });

    requests.push(
      apiRequest<ApiSlot[]>(`/api/public/slots?${params.toString()}`, {
        signal,
        cache: "no-store",
      }),
    );
  }

  const chunks = await Promise.all(requests);
  return chunks.flatMap((chunk) => (Array.isArray(chunk) ? chunk : []));
}

export function createPublicBooking(
  payload: CreateBookingPayload,
  signal?: AbortSignal,
): Promise<CreateBookingResponse> {
  return apiRequest<CreateBookingResponse>("/api/public/bookings", {
    method: "POST",
    body: payload,
    signal,
    cache: "no-store",
  });
}
