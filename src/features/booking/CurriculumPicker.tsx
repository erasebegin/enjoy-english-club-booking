import { For } from "solid-js";
import { CURRICULUM_PROGRAMS, type CurriculumProgram } from "./curriculum";
import type { BookingController } from "./createBookingController";

type CurriculumPickerProps = {
  controller: BookingController;
  onContinue: () => void;
};

function ProgramIcon(props: { program: CurriculumProgram }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40">
      {props.program.icon === "book" && (
        <path d="M20 11Q12 5 3 8V32Q12 29 20 35Q28 29 37 32V8Q28 5 20 11V35M8 14L15 16M8 20L15 22M25 16L32 14M25 22L32 20" />
      )}
      {props.program.icon === "bolt" && <path d="M23 2L6 24H18L16 38L34 15H21Z" />}
      {props.program.icon === "phonics" && (
        <path d="M3 29L11 8L19 29M6 22H16M23 23A6 6 0 1 0 35 23A6 6 0 1 0 23 23M35 17V29" />
      )}
      {props.program.icon === "globe" && (
        <path d="M37 20A17 17 0 1 0 3 20A17 17 0 1 0 37 20M3 20H37M20 3C9 12 9 28 20 37C31 28 31 12 20 3M7 10Q20 16 33 10M7 30Q20 24 33 30" />
      )}
    </svg>
  );
}

export function CurriculumPicker(props: CurriculumPickerProps) {
  const booking = props.controller;

  return (
    <section class="booking-interests" aria-labelledby="booking-interests-heading">
      <h2 class="booking-step-title" id="booking-interests-heading">
        <span class="step-badge" aria-hidden="true">
          1
        </span>
        选择课程方向
      </h2>

      <p class="booking-step-lead">请选择您孩子感兴趣的一门或多门课程。</p>

      <div class="curriculum-grid" role="group" aria-label="选择课程方向">
        <For each={CURRICULUM_PROGRAMS}>
          {(program) => (
            <label class="curriculum-card">
              <input
                type="checkbox"
                name="curriculum"
                value={program.name}
                checked={booking.selectedCurriculumIds().includes(program.id)}
                onChange={() => booking.toggleCurriculum(program.id)}
              />
              <span
                class="curriculum-cover"
                style={`--tint:${program.tint};--tone:${program.tone}`}
                aria-hidden="true"
              >
                <ProgramIcon program={program} />
              </span>
              <span class="curriculum-copy">
                <strong>{program.name}</strong>
                <small>{program.description}</small>
              </span>
            </label>
          )}
        </For>
      </div>

      <div class="booking-foot curriculum-foot">
        <small class="booking-foot-note" aria-live="polite">
          {booking.hasCurriculum()
            ? `已选择 ${booking.selectedCurriculumIds().length} 门课程`
            : "请至少选择一门课程"}
        </small>
        <button
          type="button"
          class="booking-primary"
          disabled={!booking.hasCurriculum()}
          onClick={props.onContinue}
        >
          选择老师
        </button>
      </div>
    </section>
  );
}
