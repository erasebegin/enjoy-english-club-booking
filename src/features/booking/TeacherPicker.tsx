import { For, Show } from "solid-js";
import type { BookingController } from "./createBookingController";

type TeacherPickerProps = {
  controller: BookingController;
};

const SKELETON_CARDS = [0, 1, 2, 3] as const;
const PORTRAIT_TONES = ["yellow", "blue", "coral", "sage"] as const;

export function TeacherPicker(props: TeacherPickerProps) {
  const booking = props.controller;

  return (
    <section class="booking-pick-teacher" aria-labelledby="booking-teacher-heading">
      <h2 class="booking-step-title" id="booking-teacher-heading">
        <span class="step-badge" aria-hidden="true">
          2
        </span>
        选择老师
      </h2>

      <Show when={booking.teachersStatus() === "loading"}>
        <div class="teacher-grid teacher-grid--loading" aria-hidden="true">
          <For each={SKELETON_CARDS}>
            {() => (
              <div class="teacher-card teacher-skeleton">
                <span class="skeleton skeleton-circle" />
                <span class="skeleton skeleton-line skeleton-line--name" />
                <span class="skeleton skeleton-line skeleton-line--subject" />
              </div>
            )}
          </For>
        </div>
        <p class="sr-only" role="status">
          正在加载老师…
        </p>
      </Show>

      <Show when={booking.teachersStatus() === "error"}>
        <div class="booking-panel booking-state" role="alert">
          <p>{booking.teachersError() ?? "老师信息加载失败，请稍后重试。"}</p>
          <button type="button" class="booking-primary" onClick={booking.retryTeachers}>
            重新加载
          </button>
        </div>
      </Show>

      <Show
        when={booking.teachersStatus() === "ready" && booking.teachers().length > 0}
        fallback={
          <Show when={booking.teachersStatus() === "ready"}>
            <div class="booking-panel booking-state" role="status">
              <p>目前暂无可预约的老师，请稍后再来查看。</p>
              <button type="button" class="booking-text-button" onClick={booking.retryTeachers}>
                刷新
              </button>
            </div>
          </Show>
        }
      >
        <div class="teacher-grid" role="group" aria-label="选择老师">
          <For each={booking.teachers()}>
            {(teacher, index) => (
              <button
                type="button"
                class="teacher-card"
                aria-pressed={booking.selectedTeacherId() === teacher.id ? "true" : "false"}
                onClick={() => booking.selectTeacher(teacher.id)}
              >
                <span
                  class={`teacher-portrait teacher-portrait--${
                    PORTRAIT_TONES[index() % PORTRAIT_TONES.length]
                  }`}
                  aria-hidden="true"
                >
                  <Show
                    when={teacher.photoUrl}
                    fallback={
                      <span class="teacher-monogram">{teacher.displayName.charAt(0)}</span>
                    }
                  >
                    {(photoUrl) => (
                      <img
                        src={photoUrl()}
                        alt=""
                        width="94"
                        height="94"
                        draggable={false}
                      />
                    )}
                  </Show>
                </span>
                <strong>{teacher.displayName}</strong>
                <small class="teacher-subject">{teacher.subjectLabel}</small>
              </button>
            )}
          </For>
        </div>
      </Show>
    </section>
  );
}
