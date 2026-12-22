import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { App } from "./App.tsx";

test("shows the product name as the page heading", () => {
  expect(renderToStaticMarkup(<App />)).toContain("<h1>Siftara</h1>");
});
