import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { WelcomePage } from "./WelcomePage.tsx";

test("explains the risk before the account is linked", () => {
  const page = renderToStaticMarkup(
    <WelcomePage onConnect={() => undefined} />,
  );
  expect(page).toContain("may restrict or ban");
  expect(page).toContain("Link WhatsApp</button>");
});
