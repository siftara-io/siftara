import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

/** For tests that click and type. Each needs `@vitest-environment jsdom` at the top of its file. */
export {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
export { userEvent } from "@testing-library/user-event";
