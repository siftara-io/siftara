import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { ProfilePage } from "./ProfilePage.tsx";

test("asks what matters, starting from what is already known", () => {
  const profile = { name: "Daniel", preferences: "Family plans" };
  const page = renderToStaticMarkup(
    <ProfilePage profile={profile} onSave={() => Promise.resolve()} />,
  );
  expect(page).toContain("What matters to you?");
  expect(page).toContain("Family plans</textarea>");
});
