import { createHash, randomBytes } from "node:crypto";
import { hasSecret, SecretStore, type KeyProtector } from "@siftara/secrets";
import { z } from "zod";
import { askInBrowser } from "../sign-in/browser-approval.ts";
import {
  clientSchema,
  readClientFile,
  type Client,
} from "../sign-in/client-file.ts";
import {
  exchangeCode,
  renew,
  revoke,
  SignedOutError,
  type Tokens,
} from "../sign-in/tokens.ts";

const SIGN_IN_ADDRESS = "https://accounts.google.com/o/oauth2/v2/auth";
const FILE_NAME = "google.sqlite";
const ACCOUNT = ["account", "own"] as const;
/** So that access does not end while a request is on its way. */
const RENEW_EARLY_MS = 60_000;

/** All that Siftara can ever ask for. Google itself refuses changes made with these. */
const scopes = {
  calendar: "https://www.googleapis.com/auth/calendar.events.readonly",
  gmail: "https://www.googleapis.com/auth/gmail.readonly",
} as const;
const accessSchema = z.enum(["calendar", "gmail"]);
export type Access = z.infer<typeof accessSchema>;

const savedSchema = z.object({
  client: clientSchema,
  refreshToken: z.string(),
  access: z.array(accessSchema),
});
type Saved = z.infer<typeof savedSchema>;

/** The user's Google sign-in: read-only, encrypted, and used only from this Mac. */
export class GoogleAccount {
  readonly #secrets: SecretStore;
  #saved: Saved | undefined;
  #current: { token: string; endsAt: number } | undefined;
  #renewing: Promise<string> | undefined;

  private constructor(secrets: SecretStore) {
    this.#secrets = secrets;
    const saved = secrets.read(...ACCOUNT);
    if (saved !== undefined) this.#saved = savedSchema.parse(JSON.parse(saved));
  }

  /** Throws SecretsLockedError if the Keychain does not unlock the sign-in. */
  static async open(
    folder: string,
    protector: KeyProtector,
  ): Promise<GoogleAccount> {
    return new GoogleAccount(
      await SecretStore.open(folder, FILE_NAME, protector),
    );
  }

  /** What the user allowed Siftara to read. Empty when not signed in. */
  get access(): readonly Access[] {
    return this.#saved?.access ?? [];
  }

  /** `clientFile` is the text of the file Google offers when the user creates the project. */
  async connect(
    clientFile: string,
    access: readonly Access[],
    openBrowser: (address: string) => Promise<void>,
  ): Promise<void> {
    const client = readClientFile(clientFile);
    const wanted = access.map((name) => scopes[name]);
    const verifier = randomBytes(32).toString("base64url");
    const { code, redirectUri } = await askInBrowser(
      (redirectUri, state) =>
        signInAddress(client, wanted, verifier, redirectUri, state),
      openBrowser,
    );
    const tokens = await exchangeCode(client, code, verifier, redirectUri);
    const refreshToken = tokens.refresh_token;
    const given = new Set(tokens.scope.split(" "));
    if (!wanted.every((scope) => given.has(scope))) {
      await revoke(refreshToken).catch(() => undefined);
      throw new Error("Not every permission was given");
    }
    const saved = { client, refreshToken, access: [...access] };
    this.#secrets.write(...ACCOUNT, JSON.stringify(saved));
    this.#saved = saved;
    this.#use(tokens);
  }

  /** Kept only in memory. Throws SignedOutError when the user has to sign in again. */
  async accessToken(): Promise<string> {
    const saved = this.#saved;
    if (!saved) throw new SignedOutError("No Google account is connected");
    if (this.#current && Date.now() < this.#current.endsAt - RENEW_EARLY_MS)
      return this.#current.token;
    this.#renewing ??= renew(saved.client, saved.refreshToken)
      .then((tokens) => {
        if (this.#saved !== saved) throw new SignedOutError("Disconnected");
        return this.#use(tokens);
      })
      .finally(() => {
        this.#renewing = undefined;
      });
    return this.#renewing;
  }

  /** Forgets the sign-in in any case. Returns whether Google confirmed that it ended. */
  async disconnect(): Promise<boolean> {
    const token = this.#saved?.refreshToken;
    this.#secrets.clear();
    this.#saved = undefined;
    this.#current = undefined;
    if (token === undefined) return true;
    return revoke(token).then(
      () => true,
      () => false,
    );
  }

  close(): void {
    this.#secrets.close();
  }

  #use({ access_token: token, expires_in: seconds }: Tokens): string {
    this.#current = { token, endsAt: Date.now() + seconds * 1000 };
    return token;
  }
}

/** Answers without unlocking the sign-in, so it never brings up a Keychain prompt. */
export function hasGoogleAccount(folder: string): boolean {
  return hasSecret(folder, FILE_NAME, ACCOUNT[0]);
}

/** The verifier stays here, so a stolen code is useless to anyone else. */
function signInAddress(
  client: Client,
  wanted: readonly string[],
  verifier: string,
  redirectUri: string,
  state: string,
): string {
  const address = new URL(SIGN_IN_ADDRESS);
  address.search = new URLSearchParams({
    client_id: client.id,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: wanted.join(" "),
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    state,
  }).toString();
  return address.href;
}
