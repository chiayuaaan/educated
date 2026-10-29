import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import {
  NotesProvider,
  useNotes,
  useNotesJournal,
} from "@/components/NotesProvider";
import { NotesStudio } from "@/components/NotesStudio";
import { LearningProvider } from "@/components/LearningProvider";
import { NOTES_KEY, readNotesLibrary, type NotesRequest } from "@/lib/notes";
import { getNoteRecord, preparedNoteContent } from "@/lib/notes-grounding";
import { useState } from "react";
const source = getNoteRecord("artwork:the-great-wave");
beforeEach(() => {
  localStorage.clear();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (!init?.method)
        return { ok: true, json: async () => ({ mode: "demo" }) };
      const req = JSON.parse(String(init.body)) as NotesRequest;
      return {
        ok: true,
        json: async () => ({
          content: preparedNoteContent(req),
          sources: source.sources.map(({ id, label, href }) => ({
            id,
            label,
            href,
          })),
          mode: "demo",
        }),
      };
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const wrapper = (children: React.ReactNode) => (
  <LearningProvider>
    <NotesProvider>{children}</NotesProvider>
  </LearningProvider>
);
describe("notes studio interactions", () => {
  it("generates, reveals a revision answer, edits, saves and restores a visual deck", async () => {
    const view = render(wrapper(<NotesStudio />));
    await screen.findByText("Prepared preview");
    fireEvent.click(
      screen.getByRole("button", { name: "Try The Great Wave ↗" }),
    );
    fireEvent.change(
      screen.getByLabelText("What would you like to remember?"),
      { target: { value: "Help me revise the history" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Generate notes" }));
    await screen.findByRole("button", { name: "Save notes" });
    expect(
      screen.getByText(/Custom instructions require live AI/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /04\s*A quick memory check/ }),
    );
    const viewer = document.querySelector(".ns-viewer") as HTMLElement;
    fireEvent.click(
      within(viewer).getByRole("button", { name: "Reveal answer +" }),
    );
    expect(within(viewer).getByText(/human vulnerability/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /01\s*Cover/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(within(viewer).getByLabelText("Notes title"), {
      target: { value: "My wave revision" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Done editing" }));
    fireEvent.click(screen.getByRole("button", { name: "Save notes" }));
    expect(
      readNotesLibrary(localStorage.getItem(NOTES_KEY)).decks[0].title,
    ).toBe("My wave revision");
    view.unmount();
    render(wrapper(<NotesStudio />));
    fireEvent.click(await screen.findByRole("button", { name: /Saved\s*1/ }));
    fireEvent.click(
      screen.getByRole("button", { name: /My wave revision\s*5 pages/ }),
    );
    expect(document.querySelector(".ns-cover h2")).toHaveTextContent(
      "My wave revision",
    );
    expect(screen.getByRole("button", { name: "Saved ✓" })).toBeDisabled();
  });
  it("includes only selected conversation copies in the generation request", async () => {
    localStorage.setItem(
      NOTES_KEY,
      JSON.stringify({
        version: 1,
        remember: true,
        decks: [],
        threads: [
          {
            id: "artwork:the-great-wave",
            title: "The Great Wave",
            category: "Artwork",
            topicIds: ["artwork:the-great-wave"],
            updatedAt: 1,
            messages: [
              {
                role: "user",
                speaker: "You",
                content: "What is Mount Fuji doing here?",
              },
            ],
          },
          {
            id: "person:donald-trump",
            title: "Donald Trump",
            category: "People",
            topicIds: ["person:donald-trump"],
            updatedAt: 2,
            messages: [
              {
                role: "user",
                speaker: "You",
                content: "This should not be sent",
              },
            ],
          },
        ],
      }),
    );
    render(wrapper(<NotesStudio initialThread="artwork:the-great-wave" />));
    await screen.findByText("Prepared preview");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Generate notes" }),
      ).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Generate notes" }));
    await screen.findByRole("button", { name: "Save notes" });
    const calls = vi
      .mocked(fetch)
      .mock.calls.filter(([, init]) => init?.method === "POST");
    expect(String(calls[0][1]?.body)).toContain(
      "What is Mount Fuji doing here?",
    );
    expect(String(calls[0][1]?.body)).not.toContain("This should not be sent");
  });
  it("keeps notes in memory when browser storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw Error("blocked");
    });
    render(wrapper(<NotesStudio initialTopic="artwork:the-great-wave" />));
    await screen.findByText(/Browser storage is unavailable/);
    fireEvent.click(screen.getByRole("button", { name: "Generate notes" }));
    await screen.findByRole("button", { name: "Save notes" });
    fireEvent.click(screen.getByRole("button", { name: "Save notes" }));
    fireEvent.click(screen.getByRole("button", { name: /Saved\s*1/ }));
    expect(
      screen.getByRole("button", { name: /The Great Wave\s*5 pages/ }),
    ).toBeInTheDocument();
  });
  it("journals completed messages, honours paused history and avoids render loops", async () => {
    function ChatProbe() {
      const notes = useNotes()!;
      const [messages, setMessages] = useState<
        { role: "user"; speaker: string; content: string }[]
      >([]);
      const archive = useNotesJournal({
        id: "person:donald-trump",
        title: "Donald Trump",
        category: "People",
        topicIds: ["person:donald-trump"],
        messages,
      });
      return (
        <>
          <button
            onClick={() =>
              setMessages([
                {
                  role: "user",
                  speaker: "You",
                  content: `Question ${messages.length + 1}`,
                },
              ])
            }
          >
            Ask
          </button>
          <button onClick={() => notes.setRemember(false)}>Pause</button>
          <button onClick={archive}>Use conversation</button>
          <output aria-label="Thread count">
            {notes.library.threads.length}
          </output>
        </>
      );
    }
    render(wrapper(<ChatProbe />));
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Thread count")).toHaveTextContent("1"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    expect(
      readNotesLibrary(localStorage.getItem(NOTES_KEY)).threads[0].messages[0]
        .content,
    ).toBe("Question 1");
    fireEvent.click(screen.getByRole("button", { name: "Use conversation" }));
    expect(
      readNotesLibrary(localStorage.getItem(NOTES_KEY)).threads[0].messages[0]
        .content,
    ).toBe("Question 2");
  });
});
