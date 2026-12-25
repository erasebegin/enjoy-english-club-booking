import { Show } from "solid-js";
import { BookingSummary } from "./BookingSummary";
import type { BookingController } from "./createBookingController";

type BookingReviewProps = {
  controller: BookingController;
  onEdit: () => void;
  onConfirm: () => void;
  onChooseAgain: () => void;
};

export function BookingReview(props: BookingReviewProps) {
  const booking = props.controller;
  const submitting = () => booking.submitStatus() === "submitting";
  const conflict = () => booking.submitErrorKind() === "conflict";

  return (
    <section
      class="booking-panel booking-review"
      aria-labelledby="booking-review-heading"
      aria-busy={submitting() ? "true" : "false"}
    >
      <h2 class="booking-step-title" id="booking-review-heading">
        核对预约信息
      </h2>

      <BookingSummary controller={booking} />

      <div class="booking-contact">
        <div>学生姓名：{booking.studentName()}</div>
        <div>年龄：{booking.studentAge()} 岁</div>
        <div>家长微信号：{booking.parentWechat()}</div>
      </div>

      <p class="booking-form-note">
        提交后，老师会收到预约通知；确认后即完成预约。
      </p>

      <Show when={booking.submitError()}>
        {(message) => (
          <div class="booking-error" role="alert">
            {message()}
          </div>
        )}
      </Show>

      <div class="booking-foot">
        <button
          type="button"
          class="booking-text-button"
          disabled={submitting()}
          onClick={props.onEdit}
        >
          修改信息
        </button>

        <Show
          when={conflict()}
          fallback={
            <button
              type="button"
              class="booking-primary"
              disabled={submitting()}
              onClick={props.onConfirm}
            >
              {submitting() ? "提交中…" : "确认预约"}
            </button>
          }
        >
          <button type="button" class="booking-primary" onClick={props.onChooseAgain}>
            重新选择时间
          </button>
        </Show>
      </div>
    </section>
  );
}
