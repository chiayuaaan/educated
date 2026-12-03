import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeritageExplorer } from "@/components/HeritageExplorer";
import { HERITAGE_KEY, readHeritageProgress } from "@/lib/heritage";

vi.mock("@/components/WorldNav", () => ({
  WorldNav: () => <nav aria-label="Main navigation" />,
}));
vi.mock("@google/model-viewer", () => {
  class TestModel extends HTMLElement {
    static dracoDecoderLocation = "";
    loaded = true;
    canActivateAR = false;
    cameraOrbit = "";
    cameraTarget = "";
    jumpCameraToGoal() {}
  }
  if (!customElements.get("model-viewer"))
    customElements.define("model-viewer", TestModel);
  return { ModelViewerElement: TestModel };
});
vi.mock("qrcode", () => ({
  toDataURL: vi.fn(async () => "data:image/png;base64,cXI="),
}));
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("heritage exhibit flow", () => {
  it("supports the complete accessible investigation and restores the saved finding", async () => {
    const view = render(<HeritageExplorer />);
    expect(
      screen.getByRole("button", { name: "Check my discovery" }),
    ).toBeDisabled();
    for (const name of ["Ascent stage", "Descent stage", "Landing gear"]) {
      const button = screen.getByRole("button", { name });
      await waitFor(() => expect(button).toBeEnabled());
      fireEvent.click(button);
    }
    expect(
      screen.getByRole("progressbar", { name: /Details explored/ }),
    ).toHaveAttribute("value", "3");
    fireEvent.click(screen.getByRole("radio", { name: "The descent stage" }));
    fireEvent.click(screen.getByRole("button", { name: "Check my discovery" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Look again/);
    expect(
      screen.queryByRole("button", { name: "Save my discovery" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "The ascent stage" }));
    fireEvent.click(screen.getByRole("button", { name: "Check my discovery" }));
    fireEvent.click(screen.getByRole("button", { name: "Save my discovery" }));
    expect(
      readHeritageProgress(localStorage.getItem(HERITAGE_KEY)).savedAt,
    ).toBeGreaterThan(0);
    view.unmount();
    render(<HeritageExplorer />);
    await screen.findByRole("button", { name: "Discovery saved ✓" });
    expect(
      screen.getByRole("button", { name: "Download discovery" }),
    ).toBeEnabled();
  });
  it("does not generate an unusable localhost QR and creates one for the published exhibit", async () => {
    render(<HeritageExplorer />);
    fireEvent.click(screen.getByRole("button", { name: "Open on iPhone" }));
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(
      screen.queryByAltText("Scan to open this AR exhibit on your phone"),
    ).not.toBeInTheDocument();
    fireEvent.change(
      screen.getByRole("textbox", { name: "Your published website link" }),
      { target: { value: "https://educated.example/?private=value" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Create phone QR" }));
    await screen.findByAltText("Scan to open this AR exhibit on your phone");
    expect(
      screen.getByRole("link", { name: "https://educated.example/heritage" }),
    ).toHaveAttribute("href", "https://educated.example/heritage");
    const { toDataURL } = await import("qrcode");
    expect(toDataURL).toHaveBeenCalledWith(
      "https://educated.example/heritage",
      expect.any(Object),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Close phone instructions" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("keeps the complete learning alternative when the 3D renderer fails", async () => {
    const view = render(<HeritageExplorer />);
    await waitFor(() =>
      expect(view.container.querySelector("model-viewer")).not.toBeNull(),
    );
    fireEvent(
      view.container.querySelector("model-viewer")!,
      new Event("error"),
    );
    expect(screen.getByText(/3D viewer could not load/)).toBeVisible();
    expect(
      screen.getByAltText("NASA’s Apollo lunar-module model"),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Ascent stage" }),
    );
    expect(screen.getByText(/upper cabin held two astronauts/)).toBeVisible();
  });
});
