import { expect, test } from "vitest";
import { startupMessage } from "./startup.ts";

test("names the product and its message sources", () => {
  expect(startupMessage()).toBe("Siftara (sources: whatsapp)");
});
