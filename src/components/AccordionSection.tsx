import { For } from "solid-js";
import type { AccordionItem } from "../content";

type AccordionSectionProps = {
  id: string;
  label: string;
  title: string;
  items: AccordionItem[];
  openFirst?: boolean;
};

export function AccordionSection(props: AccordionSectionProps) {
  return (
    <section class="wrap section" id={props.id}>
      <div class="section-intro">
        <div class="label">{props.label}</div>
        <h2>{props.title}</h2>
      </div>

      <div class="accordion">
        <For each={props.items}>
          {(item, index) => (
            <details open={Boolean(props.openFirst) && index() === 0}>
              <summary>{item.title}</summary>
              <p>{item.body}</p>
            </details>
          )}
        </For>
      </div>
    </section>
  );
}
