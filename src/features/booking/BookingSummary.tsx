import { Show } from "solid-js";
import type { BookingController } from "./createBookingController";

type BookingSummaryProps = {
  controller: BookingController;
  /** Preview under the calendar: no card background or padding. */
  preview?: boolean;
};

export function BookingSummary(props: BookingSummaryProps) {
  const booking = props.controller;

  return (
    <div class={`booking-summary${props.preview ? " booking-summary--preview" : ""}`}>
      <strong>{booking.summaryTitle()}</strong>
      <span class="booking-summary-class">{booking.summaryClassLine()}</span>
      <Show when={booking.curriculumLabel()}>
        <span class="booking-summary-curriculum">
          课程方向：{booking.curriculumLabel()}
        </span>
      </Show>

      <Show when={booking.selectedSlot()}>
        <span class="booking-summary-time">{booking.summaryTimeLine()}</span>
        <ul class="booking-summary-dates">
          <li>
            {booking.summaryDateLabel()}
            <Show when={booking.frequency() === "weekly"}> · 首节</Show>
          </li>
          <Show when={booking.frequency() === "weekly"}>
            <li>此后每周同一时间</li>
          </Show>
        </ul>
        <Show when={booking.trialSeriesNote()}>
          {(note) => <small class="booking-summary-note">{note()}</small>}
        </Show>
      </Show>
    </div>
  );
}
