import { BookingSummary } from "./BookingSummary";
import type { BookingController } from "./createBookingController";

type BookingDetailsFormProps = {
  controller: BookingController;
  onSubmit: (event: SubmitEvent) => void;
  onBack: () => void;
};

export function BookingDetailsForm(props: BookingDetailsFormProps) {
  const booking = props.controller;

  return (
    <form
      class="booking-panel booking-details"
      id="booking-details"
      autocomplete="off"
      onSubmit={props.onSubmit}
    >
      <h2 class="booking-step-title">
        <span class="step-badge" aria-hidden="true">
          4
        </span>
        填写信息
      </h2>

      <BookingSummary controller={booking} />

      <p class="booking-form-note">
        请填写学生姓名。提交后，老师会收到您的预约通知。
      </p>

      <label class="booking-field">
        学生姓名
        <input
          type="text"
          name="name"
          required
          pattern=".*\S.*"
          maxlength="100"
          autocomplete="name"
          value={booking.studentName()}
          onInput={(event) => booking.setStudentName(event.currentTarget.value)}
        />
      </label>

      <div class="booking-foot">
        <button type="button" class="booking-text-button" onClick={props.onBack}>
          更改课程
        </button>
        <button type="submit" class="booking-primary">
          核对预约
        </button>
      </div>
    </form>
  );
}
