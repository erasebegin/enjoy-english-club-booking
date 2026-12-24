/* @refresh reload */
import "@fontsource-variable/noto-sans-sc";
import "@fontsource-variable/noto-serif-sc";
import { render } from "@solidjs/web";
import { Router } from "./router";
import "./styles.css";

render(() => <Router />, document.getElementById("root")!);
