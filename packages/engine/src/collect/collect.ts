import type { MessageSource, SourceStatus } from "@siftara/core";
import type { MessageStore } from "../storage/message-store/message-store.ts";

/** Saves everything a source reports. It only listens: nothing here acts on the account. */
export function collect(
  source: Pick<MessageSource, "start">,
  store: MessageStore,
  onStatus: (status: SourceStatus) => void,
  onChange: () => void,
): Promise<void> {
  return source.start({
    onStatus,
    onMessage: (message, chat) => {
      if (store.save(message, chat)) onChange();
    },
    onEdited: (ref, content) => {
      if (store.edit(ref, content)) onChange();
    },
    onDeleted: (ref) => {
      if (store.markDeleted(ref)) onChange();
    },
    onChat: (chat) => {
      store.saveChat(chat);
    },
    // Read state is kept in step in issue #7.
    onRead: () => undefined,
  });
}
