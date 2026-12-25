import { Show } from "solid-js";
import { BrandLogo } from "../components/BrandLogo";
import { BookingDetailsForm } from "../features/booking/BookingDetailsForm";
import { BookingReview } from "../features/booking/BookingReview";
import { BookingSuccess } from "../features/booking/BookingSuccess";
import { ClassOptions } from "../features/booking/ClassOptions";
import { createBookingController } from "../features/booking/createBookingController";
import { CurriculumPicker } from "../features/booking/CurriculumPicker";
import { SchedulePicker } from "../features/booking/SchedulePicker";
import { TeacherPicker } from "../features/booking/TeacherPicker";
import "../features/booking/booking.css";
import { usePageMeta } from "../lib/usePageMeta";

const PAGE_TITLE = "预约课程｜Enjoy English Club";
const PAGE_DESCRIPTION =
  "预约 Enjoy English Club 在线课程：选择课程方向、老师、课程类型与时长、日期和时间，填写学生信息，轻松完成预约。";

export function BookingPage() {
  usePageMeta(PAGE_TITLE, PAGE_DESCRIPTION);

  const booking = createBookingController();
  let titleRef: HTMLHeadingElement | undefined;

  /** Mirrors the multi-step page change: bring the page title into focus and scroll up. */
  function focusTitle() {
    requestAnimationFrame(() => {
      titleRef?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  function runAndFocus(action: () => void) {
    action();
    focusTitle();
  }

  const handleCurriculumContinue = () => runAndFocus(booking.continueToChoose);
  const handleEditInterests = () => runAndFocus(booking.backToInterests);
  const handleContinue = () => runAndFocus(booking.continueToDetails);
  const handleBack = () => runAndFocus(booking.backToChoose);
  const handleEdit = () => runAndFocus(booking.editDetails);
  const handleChooseAgain = () => runAndFocus(booking.chooseAnotherTime);
  const handleBookAnother = () => runAndFocus(booking.restart);

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement | null;
    if (form && !form.reportValidity()) return;

    runAndFocus(booking.submitDetails);
  };

  const handleConfirm = async () => {
    const success = await booking.submitBooking();
    if (success) focusTitle();
  };

  return (
    <div class="booking-page">
      <a class="skip-link" href="#booking-main" target="_self">
        跳到预约内容
      </a>

      <header class="booking-header">
        <nav class="booking-nav" aria-label="预约页面导航">
          <BrandLogo href="/" />
          <a class="booking-home-link" href="/">
            返回首页
          </a>
        </nav>
      </header>

      <main class="booking-main" id="booking-main">
        <h1 class="booking-title" ref={titleRef} tabindex="-1">
          预约
          <em class="booking-title-accent">
            <span class="booking-title-word">课程</span>
            <svg class="booking-title-underline" viewBox="0 0 300 16" aria-hidden="true">
              <path d="M0 13Q125 -10 300 10Q146 2 0 16" fill="currentColor" />
            </svg>
          </em>
        </h1>

        <Show when={booking.step() === "interests"}>
          <CurriculumPicker controller={booking} onContinue={handleCurriculumContinue} />
        </Show>

        <Show when={booking.step() === "choose"}>
          <div class="booking-choose" id="booking-choose">
            <div class="booking-prefs">
              <div class="booking-prefs-copy">
                <strong>课程方向</strong>
                <span>{booking.curriculumLabel()}</span>
              </div>
              <button type="button" class="booking-link-button" onClick={handleEditInterests}>
                修改选择
              </button>
            </div>
            <TeacherPicker controller={booking} />
            <Show
              when={
                booking.teachersStatus() === "ready" && booking.teachers().length > 0
              }
            >
              <Show when={booking.selectedTeacher()}>
                <ClassOptions controller={booking} />
                <SchedulePicker controller={booking} onContinue={handleContinue} />
              </Show>
            </Show>
          </div>
        </Show>

        <Show when={booking.step() === "details"}>
          <BookingDetailsForm
            controller={booking}
            onSubmit={handleSubmit}
            onBack={handleBack}
          />
        </Show>

        <Show when={booking.step() === "review"}>
          <BookingReview
            controller={booking}
            onEdit={handleEdit}
            onConfirm={handleConfirm}
            onChooseAgain={handleChooseAgain}
          />
        </Show>

        <Show when={booking.step() === "success"}>
          <BookingSuccess controller={booking} onBookAnother={handleBookAnother} />
        </Show>
      </main>
    </div>
  );
}
