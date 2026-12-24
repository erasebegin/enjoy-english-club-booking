import { BookingButton } from "./BookingButton";

export function EndCta() {
  return (
    <section class="wrap end" aria-labelledby="end-cta-title">
      <h2 id="end-cta-title">
        <span class="cta-chunk">准备好说一声</span>
        <span class="cta-chunk">
          <em>「你好」</em>了吗？
        </span>
      </h2>
      <BookingButton />
    </section>
  );
}
