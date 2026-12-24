import { createEffect } from "solid-js";

/** Keeps the document title and meta description in sync with the active view. */
export function usePageMeta(title: string, description: string) {
  createEffect(
    () => title,
    (value) => {
      document.title = value;
    },
  );

  createEffect(
    () => description,
    (value) => {
      document.querySelector('meta[name="description"]')?.setAttribute("content", value);
    },
  );
}
