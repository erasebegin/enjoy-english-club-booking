import { For } from "solid-js";
import { LESSON_DURATIONS, type LessonDuration } from "./bookingDates";
import type { BookingController, BookingFrequency, ClassKind } from "./createBookingController";

type ClassOptionsProps = {
  controller: BookingController;
};

const CLASS_KINDS: readonly { value: ClassKind; label: string }[] = [
  { value: "regular", label: "常规课" },
  { value: "trial", label: "体验课" },
];

const FREQUENCIES: readonly { value: BookingFrequency; label: string }[] = [
  { value: "single", label: "单次" },
  { value: "weekly", label: "每周重复" },
];

function durationLabel(minutes: LessonDuration): string {
  return `${minutes} 分钟`;
}

export function ClassOptions(props: ClassOptionsProps) {
  const booking = props.controller;

  return (
    <section class="booking-class-options" aria-labelledby="booking-options-heading">
      <h2 class="booking-step-title" id="booking-options-heading">
        <span class="step-badge" aria-hidden="true">
          2
        </span>
        选择课程
      </h2>

      <div class="booking-panel class-options">
        <fieldset class="class-option-group">
          <legend>课程类型</legend>
          <div class="segmented-toggle">
            <For each={CLASS_KINDS}>
              {(option) => (
                <button
                  type="button"
                  aria-pressed={booking.classKind() === option.value ? "true" : "false"}
                  onClick={() => booking.setClassKind(option.value)}
                >
                  {option.label}
                </button>
              )}
            </For>
          </div>
        </fieldset>

        <fieldset class="class-option-group">
          <legend>课程时长</legend>
          <div class="segmented-toggle">
            <For each={LESSON_DURATIONS}>
              {(minutes) => (
                <button
                  type="button"
                  aria-pressed={booking.durationMinutes() === minutes ? "true" : "false"}
                  onClick={() => booking.setDurationMinutes(minutes)}
                >
                  {durationLabel(minutes)}
                </button>
              )}
            </For>
          </div>
        </fieldset>

        <fieldset class="class-option-group">
          <legend>预约方式</legend>
          <div class="segmented-toggle">
            <For each={FREQUENCIES}>
              {(option) => (
                <button
                  type="button"
                  aria-pressed={booking.frequency() === option.value ? "true" : "false"}
                  onClick={() => booking.setFrequency(option.value)}
                >
                  {option.label}
                </button>
              )}
            </For>
          </div>
        </fieldset>
      </div>
    </section>
  );
}
