import { PRODUCT_NAME } from "@siftara/core";
import { SOURCE_NAME } from "@siftara/whatsapp";

export function startupMessage(): string {
  return `${PRODUCT_NAME} (sources: ${SOURCE_NAME})`;
}
