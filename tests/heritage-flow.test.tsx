import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeritageExplorer } from "@/components/HeritageExplorer";
import { HeritageCollection } from "@/components/HeritageCollection";
import { getHeritageExhibit } from "@/content/heritage";
import {
  HERITAGE_KEY,
  heritageStorageKey,
  readHeritageProgress,
} from "@/lib/heritage";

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
      screen.getByRole("link", {
        name: "https://educated.example/heritage/apollo-lunar-module",
      }),
    ).toHaveAttribute(
      "href",
      "https://educated.example/heritage/apollo-lunar-module",
    );
    const { toDataURL } = await import("qrcode");
    expect(toDataURL).toHaveBeenCalledWith(
      "https://educated.example/heritage/apollo-lunar-module",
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
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save view" })).toBeEnabled(),
    );
    fireEvent(
      view.container.querySelector("model-viewer")!,
      new Event("error"),
    );
    expect(screen.getByText(/3D viewer could not load/)).toBeVisible();
    expect(screen.getByAltText("Preview of Apollo lunar module")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Ascent stage" }));
    expect(screen.getByText(/upper cabin held two astronauts/)).toBeVisible();
  });
  it("filters the collection without loading every model", () => {
    const view = render(<HeritageCollection />);
    expect(screen.getAllByRole("link", { name: /in 3D and AR$/ })).toHaveLength(
      3,
    );
    expect(view.container.querySelector("model-viewer")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sculpture" }));
    expect(screen.getAllByRole("link", { name: /in 3D and AR$/ })).toHaveLength(
      2,
    );
    expect(
      screen.queryByRole("link", { name: /Explore Apollo/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Space exploration" }));
    expect(screen.getAllByRole("link", { name: /in 3D and AR$/ })).toHaveLength(
      1,
    );
    expect(
      screen.getByRole("link", { name: /Explore Apollo/ }),
    ).toHaveAttribute("href", "/heritage/apollo-lunar-module");
  });
  it("saves a sculpture-specific finding and resets the room when the exhibit changes", async () => {
    const dory = getHeritageExhibit("doryphoros")!;
    const venus = getHeritageExhibit("venus-de-milo")!;
    const view = render(<HeritageExplorer exhibit={dory} />);
    for (const part of dory.parts) {
      const button = screen.getByRole("button", { name: part.title });
      await waitFor(() => expect(button).toBeEnabled());
      fireEvent.click(button);
    }
    fireEvent.click(
      screen.getByRole("radio", {
        name: "Shifted weight and opposing body angles",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Check my discovery" }));
    fireEvent.click(screen.getByRole("button", { name: "Save my discovery" }));
    expect(
      readHeritageProgress(
        localStorage.getItem(heritageStorageKey(dory.id)),
        dory,
      ).savedAt,
    ).toBeGreaterThan(0);
    expect(localStorage.getItem(HERITAGE_KEY)).toBeNull();
    view.rerender(<HeritageExplorer exhibit={venus} />);
    expect(
      screen.getByRole("heading", { name: "Venus de Milo." }),
    ).toBeVisible();
    expect(
      screen.getByRole("progressbar", { name: /Details explored/ }),
    ).toHaveAttribute("value", "0");
    expect(
      screen.getByRole("button", { name: "Check my discovery" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Discovery saved ✓" }),
    ).not.toBeInTheDocument();
  });
});
