import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LearningAssistant } from "@/components/LearningAssistant";
import { LearningProvider } from "@/components/LearningProvider";
import { NotesProvider } from "@/components/NotesProvider";
import { ASSISTANT_KEY, readAssistantThreads } from "@/lib/assistant";
import { NOTES_KEY, readNotesLibrary } from "@/lib/notes";
import {
  assistantDemoAnswer,
  retrieveAssistantRecords,
} from "@/lib/assistant-guide";
const wrap = (node: React.ReactNode) => (
  <LearningProvider>
    <NotesProvider>{node}</NotesProvider>
  </LearningProvider>
);
function reply(message: string) {
  const answer = assistantDemoAnswer(message);
  const sources = retrieveAssistantRecords(message)
    .flatMap((r) => r.sources)
    .filter((s) => answer.sourceIds.includes(s.id))
    .map(({ id, label, href }) => ({ id, label, href }));
  return { answer, sources, mode: "demo" };
}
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
    vi.fn(async (_url: string, init?: RequestInit) =>
      !init?.method
        ? { ok: true, json: async () => ({ mode: "demo" }) }
        : {
            ok: true,
            json: async () => reply(JSON.parse(String(init.body)).message),
          },
    ),
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
async function askCurie() {
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: /Meet a curious mind/ }),
    ).toBeEnabled(),
  );
  fireEvent.click(screen.getByRole("button", { name: /Meet a curious mind/ }));
  await screen.findByRole("link", { name: /^People\s*Marie Curie/ });
}
describe("AI learning assistant interactions", () => {
  it("stops an in-flight answer and keeps the question without committing partial history", async () => {
    vi.mocked(fetch).mockImplementation(async (_url, init) => {
      if (!init?.method)
        return { ok: true, json: async () => ({ mode: "demo" }) } as Response;
      return await new Promise<Response>((_resolve, reject) =>
        init.signal?.addEventListener("abort", () =>
          reject(new DOMException("Aborted", "AbortError")),
        ),
      );
    });
    render(wrap(<LearningAssistant />));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /Meet a curious mind/ }),
      ).toBeEnabled(),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Meet a curious mind/ }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Stop assistant reply" }),
    );
    expect(screen.getByLabelText("Ask the learning assistant")).toHaveValue(
      "Why is Marie Curie’s work important?",
    );
    expect(
      readAssistantThreads(localStorage.getItem(ASSISTANT_KEY)),
    ).toHaveLength(0);
    expect(
      screen.queryByRole("button", { name: "Stop assistant reply" }),
    ).not.toBeInTheDocument();
  });
  it("honours paused history and keeps a temporary chat out of persistent storage", async () => {
    render(wrap(<LearningAssistant />));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /Meet a curious mind/ }),
      ).toBeEnabled(),
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Save new chats on this device" }),
    );
    await askCurie();
    expect(
      readAssistantThreads(localStorage.getItem(ASSISTANT_KEY)),
    ).toHaveLength(0);
    expect(
      readNotesLibrary(localStorage.getItem(NOTES_KEY)).threads,
    ).toHaveLength(0);
    expect(screen.getByText(/Temporary mode/)).toBeVisible();
  });
  it("explains a topic, links to a real environment and journals the conversation for notes", async () => {
    render(wrap(<LearningAssistant />));
    await askCurie();
    expect(screen.getByText(/polonium and radium/)).toBeVisible();
    expect(
      screen.getByRole("link", { name: /^People\s*Marie Curie/ }),
    ).toHaveAttribute("href", "/people/marie-curie");
    expect(screen.getByText("Prepared notes")).toBeVisible();
    const notesLink = screen.getByRole("link", { name: "Make notes ↗" });
    expect(notesLink.getAttribute("href")).toContain(
      "/field-notes?thread=assistant%3A",
    );
    await waitFor(() =>
      expect(
        readNotesLibrary(localStorage.getItem(NOTES_KEY)).threads[0]?.category,
      ).toBe("Assistant"),
    );
    expect(
      readAssistantThreads(localStorage.getItem(ASSISTANT_KEY))[0].messages,
    ).toHaveLength(2);
  });
  it("preserves context on a second question and restores a saved chat after remount", async () => {
    const view = render(wrap(<LearningAssistant />));
    await askCurie();
    fireEvent.change(screen.getByLabelText("Ask the learning assistant"), {
      target: { value: "What about radioactivity?" },
    });
    fireEvent.submit(document.querySelector(".as-composer")!);
    await waitFor(() =>
      expect(
        readAssistantThreads(localStorage.getItem(ASSISTANT_KEY))[0]?.messages,
      ).toHaveLength(4),
    );
    const postCalls = vi
      .mocked(fetch)
      .mock.calls.filter(([, init]) => init?.method === "POST");
    expect(JSON.parse(String(postCalls[1][1]?.body)).history).toHaveLength(2);
    view.unmount();
    render(wrap(<LearningAssistant />));
    expect(await screen.findByText("What about radioactivity?")).toBeVisible();
  });
  it("supports new chats, history search and renaming without losing older chats", async () => {
    render(wrap(<LearningAssistant />));
    await askCurie();
    fireEvent.click(
      screen.getByRole("button", { name: /Rename Why is Marie Curie/ }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Conversation title" }),
      { target: { value: "Curie revision" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Save conversation title" }),
    );
    expect(
      readAssistantThreads(localStorage.getItem(ASSISTANT_KEY))[0].title,
    ).toBe("Curie revision");
    fireEvent.click(screen.getByRole("button", { name: /New chat$/ }));
    expect(
      screen.getByRole("heading", {
        name: /explore today/,
      }),
    ).toBeVisible();
    fireEvent.change(
      screen.getByRole("textbox", {
        name: "Search conversations",
      }),
      { target: { value: "unmatched" } },
    );
    expect(
      within(
        screen.getByRole("complementary", {
          name: "Learning assistant history",
        }),
      ).getByText(/No chats match/),
    ).toBeVisible();
    expect(
      readAssistantThreads(localStorage.getItem(ASSISTANT_KEY)),
    ).toHaveLength(1);
  }, 15_000);
  it("uses the collection unlock flow for a locked bonus rather than a broken destination", async () => {
    render(wrap(<LearningAssistant />));
    await waitFor(() =>
      expect(screen.getByLabelText("Ask the learning assistant")).toBeEnabled(),
    );
    fireEvent.change(screen.getByLabelText("Ask the learning assistant"), {
      target: { value: "Tell me about Newton" },
    });
    fireEvent.submit(document.querySelector(".as-composer")!);
    const link = await screen.findByRole("link", { name: /Isaac Newton/ });
    expect(link.getAttribute("href")).toBe("/collection?focus=newton-study");
    expect(within(link).getByText(/Unlock in your collection/)).toBeVisible();
  });
  it("keeps a failed question in the composer and does not create a fake successful reply", async () => {
    vi.mocked(fetch).mockImplementation(async (_url, init) =>
      !init?.method
        ? ({ ok: true, json: async () => ({ mode: "demo" }) } as Response)
        : ({
            ok: false,
            json: async () => ({ error: "Please try again." }),
          } as Response),
    );
    render(wrap(<LearningAssistant />));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /Meet a curious mind/ }),
      ).toBeEnabled(),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Meet a curious mind/ }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please try again.",
    );
    expect(screen.getByLabelText("Ask the learning assistant")).toHaveValue(
      "Why is Marie Curie’s work important?",
    );
    expect(
      readAssistantThreads(localStorage.getItem(ASSISTANT_KEY)),
    ).toHaveLength(0);
  });
  it("lets the user choose a topic without submitting it automatically", async () => {
    render(wrap(<LearningAssistant />));
    fireEvent.click(screen.getByRole("button", { name: "＋ Explore topics" }));
    const picker = await screen.findByRole("dialog", {
      name: "Follow your curiosity.",
    });
    fireEvent.change(
      within(picker).getByLabelText("Search collection topics"),
      { target: { value: "The Great Wave" } },
    );
    fireEvent.click(
      within(picker).getByRole("button", { name: /The Great Wave/ }),
    );
    expect(screen.getByLabelText("Ask the learning assistant")).toHaveValue(
      "Tell me about The Great Wave.",
    );
    expect(
      vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === "POST"),
    ).toHaveLength(0);
  });
});
