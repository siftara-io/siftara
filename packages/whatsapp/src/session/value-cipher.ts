import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

/** Encrypts single values. Each is tied to a label, so it cannot be passed off as another one. */
export class ValueCipher {
  readonly #key: Buffer;

  constructor(key: Buffer) {
    this.#key = key;
  }

  encrypt(value: string, label: string): Buffer {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.#key, iv, {
      authTagLength: TAG_LENGTH,
    }).setAAD(Buffer.from(label));
    const body = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]);
  }

  decrypt(encrypted: Uint8Array, label: string): string {
    const bytes = Buffer.from(encrypted);
    const bodyStart = IV_LENGTH + TAG_LENGTH;
    const decipher = createDecipheriv(
      ALGORITHM,
      this.#key,
      bytes.subarray(0, IV_LENGTH),
      { authTagLength: TAG_LENGTH },
    )
      .setAAD(Buffer.from(label))
      .setAuthTag(bytes.subarray(IV_LENGTH, bodyStart));
    return Buffer.concat([
      decipher.update(bytes.subarray(bodyStart)),
      decipher.final(),
    ]).toString("utf8");
  }
}
