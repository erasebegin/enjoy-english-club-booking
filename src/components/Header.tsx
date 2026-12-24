import { For } from "solid-js";
import { BookingButton } from "./BookingButton";
import { BrandLogo } from "./BrandLogo";

const navItems = [
  { href: "#classes", label: "课程内容" },
  { href: "#approach", label: "教学理念" },
  { href: "#faq", label: "常见问题" },
];

export function Header() {
  return (
    <header class="site-header">
      <div class="wrap bar">
        <BrandLogo href="#top" native />
        <nav class="primary-nav" aria-label="主导航">
          <For each={navItems}>
            {(item) => (
              <a href={item.href} target="_self">
                {item.label}
              </a>
            )}
          </For>
        </nav>
        <BookingButton />
      </div>
    </header>
  );
}
