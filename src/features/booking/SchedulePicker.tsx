import { For, Match, Show, Switch } from "solid-js";
import { WEEKDAY_LABELS } from "./bookingDates";
import { BookingSummary } from "./BookingSummary";
import type { BookingController } from "./createBookingController";

type SchedulePickerProps = {
  controller: BookingController;
  onContinue: () => void;
};

function Chevron(props: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={props.direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export function SchedulePicker(props: SchedulePickerProps) {
  const booking = props.controller;
  let prevButton: HTMLButtonElement | undefined;
  let nextButton: HTMLButtonElement | undefined;

  /** Keep keyboard focus in the calendar when the clicked arrow becomes disabled. */
  function changeMonth(delta: number) {
    booking.showMonth(booking.monthOffset() + delta);

    requestAnimationFrame(() => {
      const clicked = delta < 0 ? prevButton : nextButton;
      const fallback = delta < 0 ? nextButton : prevButton;
      if (clicked?.disabled) fallback?.focus({ preventScroll: true });
    });
  }

  function isSelectedTime(scheduleId: string, slotStart: string): boolean {
    const selected = booking.selectedSlot();
    return selected?.scheduleId === scheduleId && selected.slotStart === slotStart;
  }

  return (
    <section class="booking-pick-time" aria-labelledby="booking-time-heading">
      <h2 class="booking-step-title" id="booking-time-heading">
        <span class="step-badge" aria-hidden="true">
          3
        </span>
        选择日期和时间
      </h2>

      <Show when={booking.slotsNotice()}>
        {(notice) => (
          <div class="booking-alert" role="status">
            {notice()}
          </div>
        )}
      </Show>

      <Switch>
        <Match when={booking.slotsStatus() === "loading"}>
          <div class="booking-panel schedule-state" role="status" aria-live="polite">
            <span class="booking-spinner" aria-hidden="true" />
            <p>正在加载可预约时间…</p>
          </div>
        </Match>

        <Match when={booking.slotsStatus() === "error"}>
          <div class="booking-panel schedule-state" role="alert">
            <p>{booking.slotsError() ?? "可预约时间加载失败，请稍后重试。"}</p>
            <button type="button" class="booking-primary" onClick={booking.retrySlots}>
              重试
            </button>
          </div>
        </Match>

        <Match when={booking.slotsStatus() === "ready" && !booking.hasAvailability()}>
          <div class="booking-panel schedule-state" role="status">
            <p>目前暂无可预约的时间，请稍后再来查看。</p>
            <button type="button" class="booking-text-button" onClick={booking.retrySlots}>
              刷新
            </button>
          </div>
        </Match>

        <Match when={booking.slotsStatus() === "ready"}>
          <div class="booking-panel schedule-panel">
            <div class="booking-schedule">
              <div class="calendar-column">
                <div class="calendar-header">
                  <button
                    ref={prevButton}
                    type="button"
                    class="calendar-nav"
                    aria-label="上个月"
                    disabled={!booking.canGoPrev()}
                    onClick={() => changeMonth(-1)}
                  >
                    <Chevron direction="left" />
                  </button>
                  <div class="calendar-month" id="booking-month" aria-live="polite">
                    {booking.monthLabel()}
                  </div>
                  <button
                    ref={nextButton}
                    type="button"
                    class="calendar-nav"
                    aria-label="下个月"
                    disabled={!booking.canGoNext()}
                    onClick={() => changeMonth(1)}
                  >
                    <Chevron direction="right" />
                  </button>
                </div>

                <div class="calendar-weekdays" aria-hidden="true">
                  <For each={WEEKDAY_LABELS}>{(label) => <span>{label}</span>}</For>
                </div>

                <div class="calendar-days" id="booking-days" role="group" aria-label="选择日期">
                  <For each={booking.calendarBlanks()}>
                    {() => <span class="calendar-blank" aria-hidden="true" />}
                  </For>
                  <For each={booking.calendarDays()}>
                    {(day) => (
                      <button
                        type="button"
                        class="calendar-day"
                        disabled={!booking.isDayAvailable(day)}
                        aria-pressed={booking.selectedDay() === day ? "true" : "false"}
                        aria-label={booking.dayAriaLabel(day)}
                        onClick={() => booking.selectDay(day)}
                      >
                        {day}
                      </button>
                    )}
                  </For>
                </div>
              </div>

              <div class="time-column">
                <h3 class="time-date" id="booking-date" aria-live="polite">
                  {booking.selectedDateHeading()}
                </h3>
                <p class="time-info" id="booking-info">
                  {booking.timesLabel()}
                </p>

                <div class="time-grid" id="booking-times" role="group" aria-label="选择时间">
                  <Show
                    when={booking.selectedTimes().length > 0}
                    fallback={<p class="time-empty">当天暂无可预约时间，请选择其他日期。</p>}
                  >
                    <For each={booking.selectedTimes()}>
                      {(time) => (
                        <button
                          type="button"
                          class="time-slot"
                          aria-pressed={
                            isSelectedTime(time.scheduleId, time.slotStart) ? "true" : "false"
                          }
                          onClick={() => booking.selectTime(time)}
                        >
                          {time.timeLabel}
                        </button>
                      )}
                    </For>
                  </Show>
                </div>

                <p class="booking-note timezone-note" id="booking-zone">
                  {booking.timeZoneNote}
                </p>
              </div>
            </div>

            <Show when={booking.selectedSlot()}>
              <div class="schedule-preview" id="schedulePreview" aria-live="polite">
                <BookingSummary controller={booking} preview />
              </div>
            </Show>

            <div class="booking-foot schedule-foot">
              <small class="booking-foot-note">
                线上 1 对 1 课程 · {booking.durationMinutes()} 分钟
              </small>
              <button
                type="button"
                class="booking-primary"
                disabled={!booking.selectedSlot()}
                onClick={props.onContinue}
              >
                下一步
              </button>
            </div>
          </div>
        </Match>
      </Switch>
    </section>
  );
}
