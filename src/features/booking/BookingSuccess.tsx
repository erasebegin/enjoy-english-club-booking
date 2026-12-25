import { Show } from "solid-js";
import type { BookingController } from "./createBookingController";

type BookingSuccessProps = {
  controller: BookingController;
  onBookAnother: () => void;
};

export function BookingSuccess(props: BookingSuccessProps) {
  const booking = props.controller;

  return (
    <section class="booking-panel booking-success" aria-labelledby="booking-success-heading">
      <div class="success-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path
            d="M20 6 9 17l-5-5"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>

      <h2 id="booking-success-heading">预约申请已提交</h2>
      <p class="booking-success-lead">老师确认后即完成预约，感谢您的耐心等待。</p>

      <Show when={booking.confirmed()}>
        {(confirmation) => (
          <div class="booking-summary booking-success-summary">
            <strong>{confirmation().summaryTitle}</strong>
            <span class="booking-summary-class">{confirmation().classLine}</span>
            <Show when={confirmation().curriculumLabel}>
              <span class="booking-summary-curriculum">
                课程方向：{confirmation().curriculumLabel}
              </span>
            </Show>
            <span class="booking-summary-time">
              {confirmation().dateLabel}
              {confirmation().weekly ? " · 首节" : ""} {confirmation().timeRangeLabel} ·
              你的当地时间
            </span>
            <Show when={confirmation().weekly}>
              <span>此后每周同一时间</span>
            </Show>
            <Show when={confirmation().trialSeriesNote}>
              {(note) => <small class="booking-summary-note">{note()}</small>}
            </Show>
            <span class="booking-success-contact">学生：{confirmation().name}</span>
          </div>
        )}
      </Show>

      <div class="booking-foot booking-success-foot">
        <button type="button" class="booking-text-button" onClick={props.onBookAnother}>
          再约一节课
        </button>
        <a class="booking-primary" href="/">
          返回首页
        </a>
      </div>
    </section>
  );
}
