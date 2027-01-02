import { useState } from "react";
import type { Inbox } from "@shared/window-api.ts";
import { BottomBar } from "@/features/inbox/bottom-bar/BottomBar.tsx";
import { BackButton } from "@/features/inbox/conversations/BackButton.tsx";
import { ConversationList } from "@/features/inbox/conversations/ConversationList.tsx";
import { toConversations } from "@/features/inbox/conversations/conversations.ts";
import {
  DoneNotice,
  type DoneChange,
} from "@/features/inbox/done-notice/DoneNotice.tsx";
import { EmptyDone } from "@/features/inbox/empty-done/EmptyDone.tsx";
import { GroupPicker } from "@/features/inbox/group-picker/GroupPicker.tsx";
import { MessageList } from "@/features/inbox/message-list/MessageList.tsx";
import { SelectionBar } from "@/features/inbox/selection/SelectionBar.tsx";
import { useSelection } from "@/features/inbox/selection/use-selection.ts";
import { SiftBar } from "@/features/inbox/sift-bar/SiftBar.tsx";
import {
  alsoMarksRead,
  isSorted,
  sectionOf,
  viewText,
  type MessageView,
} from "@/features/inbox/views.ts";

interface Props {
  inbox: Inbox;
  view: MessageView;
  onSort: () => void;
  onOpen: (messageId: number) => void;
  onFind: (messageId: number) => Promise<void>;
  onSetDone: (messageIds: readonly number[], isDone: boolean) => Promise<void>;
  onPin: (messageId: number, isPinned: boolean) => void;
  onBlock: (messageId: number) => Promise<void>;
  onFollow: (chatId: string, isFollowed: boolean) => Promise<void>;
  onEraseDone: () => Promise<void>;
}

/** One list, by chat, or the messages of the chat that was opened in it. Pinned messages are few, so those are not put by chat. */
export function MessagesPage({
  inbox,
  view,
  onSort,
  onOpen,
  onFind,
  onSetDone,
  onPin,
  onBlock,
  onFollow,
  onEraseDone,
}: Props) {
  const [lastChange, setLastChange] = useState<DoneChange>();
  const [openChatId, setOpenChatId] = useState<string>();
  const { title, about, empty } = viewText[view];
  const section = sectionOf(inbox, view);
  const conversations = toConversations(section.messages);
  const openChat = conversations.find(({ chatId }) => chatId === openChatId);
  // Back to the list once nothing is left, and not into the chat again when it gets a new message.
  if (openChatId !== undefined && !openChat) setOpenChatId(undefined);
  const { messages } = openChat ?? section;
  const selection = useSelection(messages);
  const canBeDone = view !== "done" && view !== "pinned";
  const setDone = (ids: readonly number[], isDone: boolean) => {
    const change = { ids, isDone, marksRead: alsoMarksRead(inbox, view) };
    onSetDone(ids, isDone).then(
      () => {
        setLastChange({ ...change, failed: false });
      },
      () => {
        setLastChange({ ...change, failed: true });
      },
    );
  };
  const markDone = (ids: readonly number[]) => {
    setDone(ids, true);
  };
  const hasMore = section.total > section.messages.length;
  const actions = {
    selectedIds: selection.ids,
    onToggle: selection.toggle,
    canBeDone,
    onDone: markDone,
  };
  return (
    <>
      <header>
        {openChat && (
          <BackButton
            key={openChat.chatId}
            to={title}
            onBack={() => {
              setOpenChatId(undefined);
            }}
          />
        )}
        <h2>{openChat?.name ?? title}</h2>
        {!openChat && <p>{about}</p>}
        {canBeDone && messages.length > 0 && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              // Only what is on the screen, so nothing disappears unseen.
              markDone(messages.map(({ id }) => id));
            }}
          >
            {hasMore
              ? `Mark these ${String(messages.length)} as done`
              : "Mark all as done"}
          </button>
        )}
        {view === "done" && !openChat && section.total > 0 && (
          <EmptyDone total={section.total} onEmpty={onEraseDone} />
        )}
      </header>
      {isSorted(view) && !openChat && <SiftBar inbox={inbox} onSort={onSort} />}
      {view === "followed" && !openChat && (
        <GroupPicker groups={inbox.groups} onFollow={onFollow} />
      )}
      {messages.length === 0 && <p className="empty">{empty}</p>}
      {openChat || view === "pinned" ? (
        <MessageList
          messages={messages}
          onOpen={onOpen}
          onFind={onFind}
          onPin={onPin}
          onBlock={onBlock}
          showsChat={!openChat}
          {...actions}
        />
      ) : (
        <ConversationList
          conversations={conversations}
          onOpenChat={setOpenChatId}
          {...actions}
        />
      )}
      {hasMore && (
        <p className="quiet">
          Only the newest {section.messages.length} of {section.total} messages
          are shown.
        </p>
      )}
      <BottomBar>
        <SelectionBar selection={selection} onDone={markDone} />
        <DoneNotice
          change={lastChange}
          onUndo={({ ids, isDone }) => {
            setDone(ids, !isDone);
          }}
          onClose={() => {
            setLastChange(undefined);
          }}
        />
      </BottomBar>
    </>
  );
}
