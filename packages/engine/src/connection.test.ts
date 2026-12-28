import type { SourceEvents } from "@siftara/core";
import { SessionLockedError } from "@siftara/whatsapp";
import { expect, test } from "vitest";
import { Connection, type ConnectionState } from "./connection.ts";

function setUp(failure?: Error) {
  const seen: ConnectionState[] = [];
  const connection = new Connection((state) => void seen.push(state));
  const start = (events: Pick<SourceEvents, "onStatus">) => {
    if (failure) return Promise.reject(failure);
    events.onStatus("connecting");
    return Promise.resolve();
  };
  return { seen, connection, start };
}

test("does nothing until it is started", () => {
  expect(setUp().connection.state).toEqual({ status: "off", linkCode: null });
});

test("shows a code only while it can be scanned", async () => {
  const { connection, start } = setUp();
  await connection.run((onStatus) => start({ onStatus }));
  expect(connection.state.status).toBe("connecting");
  connection.setStatus("needs-linking");
  connection.setLinkCode("code");
  expect(connection.state).toEqual({
    status: "needs-linking",
    linkCode: "code",
  });
  connection.setStatus("connected");
  expect(connection.state).toEqual({ status: "connected", linkCode: null });
});

test("reports every change", async () => {
  const { connection, seen, start } = setUp();
  await connection.run((onStatus) => start({ onStatus }));
  connection.setStatus("connected");
  expect(seen.map(({ status }) => status)).toEqual(["connecting", "connected"]);
});

test.each([
  [new SessionLockedError(new Error("refused")), "locked"],
  [new Error("a private detail"), "failed"],
])("a failed start is shown, not thrown", async (failure, status) => {
  const { connection, start } = setUp(failure);
  await connection.run((onStatus) => start({ onStatus }));
  expect(connection.state).toEqual({ status, linkCode: null });
});
