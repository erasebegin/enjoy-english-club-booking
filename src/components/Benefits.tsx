import { For } from "solid-js";
import { benefits } from "../content";
import { BenefitIcon } from "./Icons";

export function Benefits() {
  return (
    <section class="strip" id="approach" aria-label="我们的教学理念">
      <div class="wrap benefits">
        <For each={benefits}>
          {(benefit) => (
            <article class="benefit">
              <BenefitIcon icon={benefit.icon} />
              <div>
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
              </div>
            </article>
          )}
        </For>
      </div>
    </section>
  );
}
