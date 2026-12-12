import * as React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DockArea,
  createLayout,
  findPanel,
  getPanelIds,
  row,
  tabs,
  useDockApi,
  usePanel,
  type DockLayout,
  type PanelRegistry,
  type SplitNode,
} from "../src";

afterEach(cleanup);

function Counter({ label }: { label: string }) {
  const [n, setN] = React.useState(0);
  return (
    <button type="button" onClick={() => setN(n + 1)}>
      {label} {n}
    </button>
  );
}

function PanelInfoView() {
  const p = usePanel();
  return <span data-testid={`info-${p.id}`}>{`${p.id}|${p.isActive}|${p.isFloating}`}</span>;
}

function Mover() {
  const api = useDockApi();
  return (
    <button type="button" onClick={() => api.floatPanel("b", { x: 20, y: 20, width: 300, height: 200 })}>
      float b
    </button>
  );
}

const registry: PanelRegistry = {
  a: { title: "Alpha", content: <Counter label="alpha" /> },
  b: { title: "Beta", content: <><Counter label="beta" /><PanelInfoView /></> },
  c: { title: "Gamma", content: <><Mover /><PanelInfoView /></>, closable: false },
};

const start = () => createLayout(row([tabs(["a", "b"]), tabs(["c"])]));

function Controlled({ onChange }: { onChange?: (l: DockLayout) => void }) {
  const [layout, setLayout] = React.useState(start);
  return (
    <DockArea
      panels={registry}
      layout={layout}
      onLayoutChange={(l) => {
        setLayout(l);
        onChange?.(l);
      }}
    />
  );
}

describe("DockArea", () => {
  it("renders tabs with accessible roles and the active panel", () => {
    render(<DockArea panels={registry} defaultLayout={start()} />);
    const tabEls = screen.getAllByRole("tab");
    expect(tabEls.map((t) => t.textContent?.replace("×", ""))).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(tabEls[0].getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("alpha 0")).toBeTruthy();
    // Inactive panels stay mounted but hidden.
    const beta = screen.getByText("beta 0");
    expect(beta.closest(".imr-panel-host")!.hasAttribute("hidden")).toBe(true);
  });

  it("switches tabs on pointer down", () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    fireEvent.pointerDown(screen.getByRole("tab", { name: /Beta/ }), { button: 0, pointerType: "mouse" });
    expect(onChange).toHaveBeenCalled();
    const last = onChange.mock.calls.at(-1)![0] as DockLayout;
    expect(findPanel(last, "b")!.node.active).toBe("b");
    expect(screen.getByTestId("info-b").textContent).toBe("b|true|false");
    fireEvent.pointerUp(document, { button: 0 });
  });

  it("closes a tab from its close button and respects closable: false", () => {
    render(<Controlled />);
    fireEvent.click(screen.getByRole("button", { name: "Close Alpha" }));
    expect(screen.queryByRole("tab", { name: /Alpha/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Close Gamma" })).toBeNull();
  });

  it("supports keyboard: arrows, Delete, and Alt+Shift reorder", () => {
    render(<Controlled />);
    const alpha = screen.getByRole("tab", { name: /Alpha/ });
    fireEvent.keyDown(alpha, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: /Beta/ }).getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(screen.getByRole("tab", { name: /Beta/ }), { key: "ArrowLeft", altKey: true, shiftKey: true });
    expect(screen.getAllByRole("tab").map((t) => t.getAttribute("data-imr-tab"))).toEqual(["b", "a", "c"]);
    fireEvent.keyDown(screen.getByRole("tab", { name: /Beta/ }), { key: "Delete" });
    expect(screen.queryByRole("tab", { name: /Beta/ })).toBeNull();
  });

  it("resizes splits from the keyboard", () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const divider = screen.getByRole("separator");
    expect(divider.getAttribute("aria-valuenow")).toBe("50");
    fireEvent.keyDown(divider, { key: "ArrowRight", shiftKey: true });
    const sizes = (onChange.mock.calls.at(-1)![0].root as SplitNode).sizes;
    expect(sizes[0]).toBeGreaterThan(0.5);
  });

  it("keeps panel state when a panel moves to a floating window", () => {
    render(<DockArea panels={registry} defaultLayout={start()} />);
    fireEvent.pointerDown(screen.getByRole("tab", { name: /Beta/ }), { button: 0, pointerType: "mouse" });
    fireEvent.pointerUp(document);
    fireEvent.click(screen.getByText("beta 0"));
    fireEvent.click(screen.getByText("beta 1"));
    expect(screen.getByText("beta 2")).toBeTruthy();
    fireEvent.click(screen.getByText("float b"));
    expect(document.querySelector("[data-imr-window-frame]")).toBeTruthy();
    expect(screen.getByText("beta 2")).toBeTruthy();
    expect(screen.getByTestId("info-b").textContent).toBe("b|true|true");
  });

  it("renders on the server without touching window", () => {
    const html = renderToString(<DockArea panels={registry} defaultLayout={start()} />);
    expect(html).toMatch(/alpha(<!-- -->)? (<!-- -->)?0/);
    expect(html).toContain('role="tablist"');
    expect(html).not.toMatch(/beta/); // only the active tab renders before hydration
  });

  it("shows emptyContent when nothing is docked", () => {
    render(<DockArea panels={registry} defaultLayout={createLayout(null)} emptyContent="Nothing open" />);
    expect(screen.getByText("Nothing open")).toBeTruthy();
  });
});

// --- Dragging, with a fake geometry for jsdom -------------------------------

function fakeGeometry(container: HTMLElement) {
  const rects = new Map<Element, DOMRect>();
  const set = (el: Element | null, x: number, y: number, w: number, h: number) => {
    if (el) rects.set(el, new DOMRect(x, y, w, h));
  };
  set(container, 0, 0, 800, 600);
  Object.defineProperty(container, "clientWidth", { value: 800, configurable: true });
  Object.defineProperty(container, "clientHeight", { value: 600, configurable: true });
  const groups = container.querySelectorAll("[data-imr-group]");
  groups.forEach((g, i) => {
    const x = i * 400;
    set(g, x, 0, 400, 600);
    set(g.querySelector("[data-imr-tabbar]"), x, 0, 400, 28);
    g.querySelectorAll("[data-imr-tab]").forEach((t, j) => set(t, x + j * 80, 0, 80, 28));
  });
  const spy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return rects.get(this) ?? new DOMRect(0, 0, 0, 0);
  });
  return () => spy.mockRestore();
}

describe("DockArea dragging", () => {
  const drag = (tab: HTMLElement, to: { x: number; y: number }, from = { x: 10, y: 10 }) => {
    fireEvent.pointerDown(tab, { button: 0, pointerType: "mouse", clientX: from.x, clientY: from.y });
    fireEvent.pointerMove(document, { clientX: (from.x + to.x) / 2, clientY: (from.y + to.y) / 2 });
    fireEvent.pointerUp(document, { clientX: to.x, clientY: to.y });
  };

  it("drags a tab into another group's tab bar", () => {
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    const restore = fakeGeometry(container.querySelector("[data-imr-area]") as HTMLElement);
    drag(screen.getByRole("tab", { name: /Alpha/ }), { x: 500, y: 14 });
    restore();
    const l = onChange.mock.calls.at(-1)![0] as DockLayout;
    expect(findPanel(l, "a")!.node.panels).toEqual(["c", "a"]);
  });

  it("drags a tab to split another group", () => {
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    const restore = fakeGeometry(container.querySelector("[data-imr-area]") as HTMLElement);
    drag(screen.getByRole("tab", { name: /Alpha/ }), { x: 600, y: 560 });
    restore();
    const l = onChange.mock.calls.at(-1)![0] as DockLayout;
    const root = l.root as SplitNode;
    expect(root.children[1]).toMatchObject({ type: "split", direction: "column" });
    expect(getPanelIds(l)).toEqual(["b", "c", "a"]);
  });

  it("tears a tab off into a floating window", () => {
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    const restore = fakeGeometry(container.querySelector("[data-imr-area]") as HTMLElement);
    drag(screen.getByRole("tab", { name: /Alpha/ }), { x: 900, y: 300 });
    restore();
    const l = onChange.mock.calls.at(-1)![0] as DockLayout;
    expect(l.floating).toHaveLength(1);
    expect(l.floating[0].node).toMatchObject({ panels: ["a"] });
  });

  it("cancels with Escape and leaves the layout alone", () => {
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    const restore = fakeGeometry(container.querySelector("[data-imr-area]") as HTMLElement);
    const tab = screen.getByRole("tab", { name: /Alpha/ });
    fireEvent.pointerDown(tab, { button: 0, pointerType: "mouse", clientX: 10, clientY: 10 });
    const callsAfterDown = onChange.mock.calls.length;
    fireEvent.pointerMove(document, { clientX: 300, clientY: 300 });
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.pointerUp(document, { clientX: 600, clientY: 560 });
    restore();
    expect(onChange.mock.calls.length).toBe(callsAfterDown);
  });

  it("treats a small movement as a click, not a drag", () => {
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    const restore = fakeGeometry(container.querySelector("[data-imr-area]") as HTMLElement);
    drag(screen.getByRole("tab", { name: /Beta/ }), { x: 92, y: 12 }, { x: 90, y: 10 });
    restore();
    const l = onChange.mock.calls.at(-1)![0] as DockLayout;
    expect(findPanel(l, "b")!.node.panels).toEqual(["a", "b"]);
    expect(findPanel(l, "b")!.node.active).toBe("b");
  });

  it("ignores right-clicks on tabs", () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    fireEvent.pointerDown(screen.getByRole("tab", { name: /Beta/ }), { button: 2, pointerType: "mouse" });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("act warnings", () => {
  it("unmounts cleanly mid-drag", () => {
    const { unmount } = render(<DockArea panels={registry} defaultLayout={start()} />);
    fireEvent.pointerDown(screen.getByRole("tab", { name: /Alpha/ }), { button: 0, pointerType: "mouse" });
    act(() => unmount());
    fireEvent.pointerMove(document, { clientX: 300, clientY: 300 });
  });
});
