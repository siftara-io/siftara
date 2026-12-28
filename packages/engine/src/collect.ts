import type { MessageSource, SourceStatus } from "@siftara/core";
import type { MessageStore } from "./storage/message-store.ts";

/** Saves everything a source reports. It only listens: nothing here acts on the account. */
export function collect(
  source: Pick<MessageSource, "start">,
  store: MessageStore,
  onStatus: (status: SourceStatus) => void,
): Promise<void> {
  return source.start({
    onStatus,
    onMessage: (message, chat) => void store.save(message, chat),
    onEdited: (ref, content) => void store.edit(ref, content),
    onDeleted: (ref) => void store.markDeleted(ref),
    onChat: (chat) => {
      store.saveChat(chat);
    },
    // Read state is kept in step in issue #7.
    onRead: () => undefined,
  });
}
