import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GroupDiscussionPicker } from "@/components/GroupDiscussionPicker";
const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
  sessionStorage.clear();
  push.mockReset();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("guest selector", () => {
  it("shows all 12 categorized circular portraits, requires two guests and caps at four", () => {
    render(<GroupDiscussionPicker onClose={() => {}} />);
    expect(screen.getAllByRole("button", { name: /^Select / })).toHaveLength(
      12,
    );
    expect(
      screen.getByRole("heading", { name: /Politics & society/ }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: /Choose at least two/ }),
    ).toBeDisabled();
    for (const name of [
      "Marie Curie",
      "Albert Einstein",
      "Frida Kahlo",
      "Leonardo da Vinci",
    ])
      fireEvent.click(screen.getByRole("button", { name: `Select ${name}` }));
    expect(screen.getByRole("button", { name: /Take my seat/ })).toBeEnabled();
    fireEvent.click(
      screen.getByRole("button", { name: "Select Isaac Newton" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Four guests is a full table",
    );
    expect(
      screen.getByRole("button", { name: "Select Isaac Newton" }),
    ).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(
      screen.getByRole("button", { name: "Artists" }),
    );
    expect(screen.getAllByRole("button", { name: /^Select / })).toHaveLength(3);
    expect(
      screen.getByRole("button", { name: "Remove Marie Curie" }),
    ).toBeVisible();
  });
  it("blocks a sensitive custom topic before sending it anywhere", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    render(<GroupDiscussionPicker onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Select Marie Curie" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Select Albert Einstein" }),
    );
    fireEvent.change(screen.getByLabelText("Discussion topic"), {
      target: { value: "Who should I vote for?" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Take my seat/ }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "avoid current politics",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("stores only a tab-local configuration and navigates through the entry transition", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            ok: true,
            mode: "demo",
            topic: "How do great ideas begin?",
          }),
        }),
    );
    render(<GroupDiscussionPicker onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Select Marie Curie" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Select Albert Einstein" }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Take my seat/ }));
    await waitFor(() => expect(push).toHaveBeenCalledOnce());
    expect(push.mock.calls[0][0]).toMatch(
      /^\/people\/discussion\?room=[\w-]+$/,
    );
    expect(push.mock.calls[0][0]).not.toContain("ideas");
    expect(sessionStorage.length).toBe(1);
    expect(
      JSON.parse(sessionStorage.getItem(sessionStorage.key(0)!)!),
    ).toMatchObject({
      members: ["marie-curie", "albert-einstein"],
      topicId: "ideas",
    });
  });
});
