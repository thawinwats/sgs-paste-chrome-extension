import { render, type ComponentChild } from "preact";
import "./fonts.css";
import "./ui.css";

export function start(app: ComponentChild) {
  render(app, document.getElementById("app") as HTMLElement);
}
