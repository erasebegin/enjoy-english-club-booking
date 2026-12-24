import { createRouter } from "@solidjs/router";
import { BookingPage } from "./pages/BookingPage";
import { LandingPage } from "./pages/LandingPage";

export const Router = createRouter({
  routes: [
    { path: "/", component: LandingPage },
    { path: "/booking", component: BookingPage },
    { path: "*404", component: LandingPage },
  ],
});
