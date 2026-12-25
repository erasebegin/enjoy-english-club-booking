# Enjoy English Club · 中文落地页与预约系统

A Chinese-language marketing and booking experience for **Enjoy English Club**, built with the latest SolidJS (`solid-js` 2.0, `@solidjs/web`, `@solidjs/router` and `@solidjs/vite-plugin`), Vite 8 and TypeScript.

The booking page is connected to the public partner API from the Thinkdrops Education backend.

## Run locally

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev       # start the dev server
npm run build     # type-check and build for production
npm run preview   # preview the production build
npm run typecheck # run TypeScript only
```

## Routes

| Route | Page | Notes |
| --- | --- | --- |
| `/` | Landing page | Hero, teaching benefits, classes, FAQs and closing CTA. |
| `/booking` | Booking page | 1 choose curriculum interests → 2 choose a teacher → 3 choose the class (type, length, single or weekly) → 4 pick a date and time → 5 enter student details (name, age, parent's WeChat ID) → review → confirm. |

The landing page's **预约体验课** buttons link to `/booking`, and **返回首页** brings the visitor back without a full reload. Client-side routing needs an SPA fallback on static hosts; `public/_redirects` provides one for Netlify-style hosts.

## Booking API integration

The API base URL defaults to `https://edu.thinkdrops.co.uk` and can be overridden with `VITE_PUBLIC_API_URL` (see `.env.example`). `https://thinkdrops.co.uk` serves the same public API.

| Endpoint | Used for |
| --- | --- |
| `GET /api/public/teachers` | Live teacher cards: Chinese name (`nameCn`), subject labels, and resolved headshot (`photoUrl`). No API key or cookies are needed. |
| `GET /api/public/slots?teacher=<id>&duration=<minutes>&start=<offset>&days=<count>` | Real availability for the selected teacher and class length. The page requests the current month plus the next two months in 60-day chunks, then converts the UTC `slotStart` instants into the visitor's local timezone. Taken and past slots are dropped. |
| `POST /api/public/bookings` | Submits the chosen class: `{ scheduleId, slotStart, durationMinutes, name, recurrence, isTrial, age, wechatId, curriculumInterests }`. `durationMinutes` is 30 or 60, `recurrence` is `"none"` (单次) or `"weekly"` (每周重复), and `isTrial` is `true` for 体验课. `age`, `wechatId` and `curriculumInterests` are collected in the new steps; the endpoint currently validates/persists `name` (1–100 chars) and ignores the extra profile fields until the backend adds them. |

Behaviour details:

- All active teachers are shown in the order returned by the API. If a teacher has no `photoUrl`, the card falls back to a tinted monogram placeholder.
- Step 1 asks the visitor to choose one or more curriculum interests (Raz, Power Up (Cambridge), Oxford Phonics World, Reading Explore). The selection is shown in the preferences bar on the next step and in the booking summary, and can be edited before continuing.
- Step 3 offers three options with defaults **常规课**, **60 分钟**, **单次**: class type (常规课 / 体验课 → `isTrial`), duration (30 / 60 分钟 — the API also accepts 90), and booking frequency (单次 / 每周重复 → `recurrence: "none" | "weekly"`). Changing any option clears the chosen time; changing duration also reloads availability for that length. The public booking API has no repeat-count field, so there is no 总课次 selector: `recurrence: "weekly"` creates the API's weekly series (observed default: 52 weekly instances).
- Availability is cached per teacher **and duration** for the visit; switching back to a previously opened combination is instant. The cache is cleared after a successful booking or when starting over.
- Slots are limited to the API's 60-day chunk size and cover the full “current + two months” calendar window using two parallel requests per teacher/duration.
- On `409` (slot just taken) the review step shows **重新选择时间**, refreshes that teacher's availability, and returns to the calendar with a notice. Other failures keep the visitor on the review step so they can retry. Loading, empty and error states all have retry actions.
- Step 5 collects **学生姓名**, **年龄（岁）** (0–17) and **家长微信号** (no spaces), with no email field. The name is sent as `name`; age, WeChat ID and curriculum interests are also included on the payload (`age`, `wechatId`, `curriculumInterests`) and shown in review. If the public API adds validation or storage for these profile fields, keep `BookingDetailsForm.tsx`, `createBookingController.ts` and `bookingApi.ts` in sync.
- The booking request is live; a successful submit creates a pending booking and notifies the teacher.

### Where things live

- **API client + wire types:** `src/features/booking/bookingApi.ts`
- **Slot transformation, calendar window and formatting:** `src/features/booking/bookingDates.ts`
- **Flow state (teachers, slots, booking submit, conflict handling):** `src/features/booking/createBookingController.ts`
- **Curriculum data:** `src/features/booking/curriculum.ts`
- **UI:** `CurriculumPicker.tsx`, `TeacherPicker.tsx`, `ClassOptions.tsx`, `SchedulePicker.tsx`, `BookingDetailsForm.tsx`, `BookingReview.tsx`, `BookingSuccess.tsx`, `BookingSummary.tsx`

## Project structure

```text
index.html
.env.example
public/
  favicon.svg
  _redirects                SPA fallback for static hosting
src/
  index.tsx                 app entry
  router.tsx                / and /booking routes
  styles.css                design tokens + landing page styles
  content.ts                landing page classes, FAQs and benefit copy
  assets/hero-lesson.jpg    hero photograph
  lib/usePageMeta.ts        document title / description per route
  pages/
    LandingPage.tsx
    BookingPage.tsx
  components/               landing page building blocks
  features/booking/
    booking.css
    bookingApi.ts           public API client and wire types
    bookingDates.ts         calendar helpers + slot-to-timetable mapping
    curriculum.ts           curriculum interest options
    CurriculumPicker.tsx    step 1 curriculum multi-select
    createBookingController.ts
    TeacherPicker.tsx
    ClassOptions.tsx        class type, duration, single or weekly repeat
    SchedulePicker.tsx      calendar, time grid and schedule preview
    BookingDetailsForm.tsx
    BookingReview.tsx
    BookingSuccess.tsx
    BookingSummary.tsx
```

## Design notes

- Brand palette driven by CSS custom properties (`Brand Gold`, `Light Gold`, `Deep Gold`, `Bronze`, `Ivory`, `White`, `Champagne`, `Sand`, `Warm Charcoal`, `Warm Grey`).
- Self-hosted Noto Sans SC and Noto Serif SC variable fonts, with Chinese copy throughout.
- Landing page: arched hero photo, speech bubble, rays, sparkles, hand-drawn line icons, native `<details>` accordions.
- Booking page: live teacher cards with real photos, a class-options panel (type, duration, single or weekly), weekly calendar with availability dots, local-time slot grid with a live schedule preview, multi-step form, conflict/error handling and confirmation panel.
- Responsive at desktop, tablet and mobile widths, with skip links, keyboard focus styles and reduced-motion support.
