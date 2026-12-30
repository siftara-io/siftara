import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

const THIS_COMPUTER = "127.0.0.1";
const LONGEST_WAIT_MS = 5 * 60_000;

export interface Approval {
  code: string;
  redirectUri: string;
}

/**
 * Asks in the user's own browser, so Siftara never sees the password. The browser brings the answer
 * to an address that only this computer can reach, and that is open only while waiting.
 */
export async function askInBrowser(
  addressFor: (redirectUri: string, state: string) => string,
  openBrowser: (address: string) => Promise<void>,
  longestWait = LONGEST_WAIT_MS,
): Promise<Approval> {
  // Other programs and pages can reach the address too, but they cannot know this.
  const state = randomBytes(32).toString("base64url");
  const server = createServer();
  server.listen(0, THIS_COMPUTER);
  try {
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    const redirectUri = `http://${THIS_COMPUTER}:${String(port)}`;
    const [code] = await Promise.all([
      codeFrom(server, state, longestWait),
      openBrowser(addressFor(redirectUri, state)),
    ]);
    return { code, redirectUri };
  } finally {
    server.close();
    server.closeIdleConnections();
  }
}

function codeFrom(
  server: Server,
  state: string,
  longestWait: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Nobody answered in time"));
    }, longestWait);
    server.on("close", () => {
      clearTimeout(timer);
    });
    server.on("request", (request, response) => {
      const answer = new URLSearchParams(request.url?.split("?")[1]);
      const isOurs = answer.get("state") === state;
      response.writeHead(isOurs ? 200 : 404, {
        "Content-Type": "text/plain; charset=utf-8",
        Connection: "close",
      });
      response.end(
        isOurs ? "You can close this page and go back to Siftara." : "",
      );
      if (!isOurs) return;
      const code = answer.get("code");
      if (code) resolve(code);
      else reject(new Error("Access was not given"));
    });
  });
}
