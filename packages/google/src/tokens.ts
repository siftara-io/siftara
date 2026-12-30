import { z } from "zod";
import type { Client } from "./client-file.ts";

const TOKEN_ADDRESS = "https://oauth2.googleapis.com/token";
const REVOKE_ADDRESS = "https://oauth2.googleapis.com/revoke";
const LONGEST_WAIT_MS = 30_000;

const tokensSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
  scope: z.string(),
});
const firstTokensSchema = tokensSchema.extend({
  refresh_token: z.string().min(1),
});
const errorSchema = z.object({ error: z.string() });

export type Tokens = z.infer<typeof tokensSchema>;

/** Google no longer accepts the sign-in, so only the user can bring it back. */
export class SignedOutError extends Error {
  override readonly name = "SignedOutError";
}

export async function exchangeCode(
  client: Client,
  code: string,
  verifier: string,
  redirectUri: string,
): Promise<z.infer<typeof firstTokensSchema>> {
  const reply = await post(TOKEN_ADDRESS, {
    ...identify(client),
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    redirect_uri: redirectUri,
  });
  return firstTokensSchema.parse(await reply.json());
}

export async function renew(
  client: Client,
  refreshToken: string,
): Promise<Tokens> {
  const reply = await post(TOKEN_ADDRESS, {
    ...identify(client),
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
  return tokensSchema.parse(await reply.json());
}

/** Ends the access at Google, which makes any copy of the token useless. */
export async function revoke(token: string): Promise<void> {
  const reply = await post(REVOKE_ADDRESS, { token });
  await reply.body?.cancel();
}

const identify = ({ id, secret }: Client) => ({
  client_id: id,
  client_secret: secret,
});

async function post(
  address: string,
  form: Record<string, string>,
): Promise<Response> {
  const reply = await fetch(address, {
    method: "POST",
    body: new URLSearchParams(form),
    redirect: "error",
    signal: AbortSignal.timeout(LONGEST_WAIT_MS),
  });
  if (reply.ok) return reply;
  const problem = errorSchema.safeParse(await reply.json().catch(() => null));
  if (problem.data?.error === "invalid_grant")
    throw new SignedOutError("Google no longer accepts this sign-in");
  throw new Error(`Google answered with status ${String(reply.status)}`);
}
