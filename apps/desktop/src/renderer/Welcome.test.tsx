import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Welcome } from "./Welcome.tsx";

test("explains the risk before the account is linked", () => {
  const page = renderToStaticMarkup(<Welcome onConnect={() => undefined} />);
  expect(page).toContain("may restrict or ban");
  expect(page).toContain("Link WhatsApp</button>");
});
