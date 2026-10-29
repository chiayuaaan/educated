"use client";
import Link from "next/link";
import { notesLink } from "@/lib/notes";
import { useNotes } from "./NotesProvider";

export function MakeNotesLink({
  threadId,
  topicId,
  onPrepare,
}: {
  threadId?: string;
  topicId?: string;
  onPrepare?: () => void;
}) {
  const notes = useNotes();
  return (
    <div className="make-notes">
      <Link
        href={
          threadId
            ? notesLink(threadId)
            : `/field-notes?topic=${encodeURIComponent(topicId || "")}`
        }
        onClick={onPrepare}
      >
        ▤ Make learning notes <span aria-hidden="true">↗</span>
      </Link>
      <small>
        {notes?.library.remember === false
          ? "History paused. This saves only the conversation you choose."
          : "Recent chats stay on this device for notes. Manage in Field notes."}
      </small>
    </div>
  );
}
