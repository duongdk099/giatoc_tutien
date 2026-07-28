// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createGame, execute, loadSave, serializeSave } from "../../../packages/simulation-core/src/index.js";
import { App } from "./App.js";

class MockWorker {
  onmessage?: (event: MessageEvent) => void;
  onerror?: (event: ErrorEvent) => void;
  private state = createGame("web-test");
  postMessage(message: { id: string; type: string; seed?: string; json?: string; command?: Parameters<typeof execute>[1] }) {
    setTimeout(() => {
      try {
        if (message.type === "CREATE") this.state = createGame(message.seed ?? "web-test");
        else if (message.type === "LOAD") this.state = loadSave(message.json ?? "");
        else if (message.type === "COMMAND" && message.command) {
          const result = execute(this.state, message.command);
          if (!result.success) {
            this.onmessage?.({ data: { id: message.id, type: "ERROR", errors: result.errors } } as MessageEvent);
            return;
          }
          this.state = result.state;
          this.onmessage?.({ data: { id: message.id, type: "RESULT", state: this.state, reports: result.reports, events: result.emittedEvents, save: serializeSave(this.state) } } as MessageEvent);
          return;
        } else if (message.type === "SERIALIZE") {
          this.onmessage?.({ data: { id: message.id, type: "SERIALIZED", save: serializeSave(this.state) } } as MessageEvent);
          return;
        }
        this.onmessage?.({ data: { id: message.id, type: "RESULT", state: this.state, reports: [], events: [], save: serializeSave(this.state) } } as MessageEvent);
      } catch (error) {
        this.onerror?.({ message: error instanceof Error ? error.message : String(error) } as ErrorEvent);
      }
    }, 0);
  }
  terminate() {}
}

describe("web UI v2", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("Worker", MockWorker);
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    window.history.pushState({}, "", "/overview");
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("boots the dashboard and navigates through the routed shell", async () => {
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Phạm gia" })).toBeTruthy();
    fireEvent.click(document.querySelector('a[href="/clan/members"]')!);
    expect(await screen.findByRole("heading", { name: "Nhân khẩu" })).toBeTruthy();
    expect(screen.getByPlaceholderText("Tìm theo tên…")).toBeTruthy();
  });

  it("opens an accessible character sheet from the member route", async () => {
    window.history.pushState({}, "", "/clan/members/duc-thanh");
    render(<App />);
    const sheet = await screen.findByRole("dialog");
    expect(sheet.textContent).toContain("Đức Thành");
    expect(screen.getByRole("tab", { name: "Quan hệ" })).toBeTruthy();
  });

  it("renders the analytics route from saved annual snapshots", async () => {
    render(<App />);
    await screen.findByRole("heading", { name: "Phạm gia" });
    fireEvent.click(document.querySelector('a[href="/chronicle/analytics"]')!);
    await waitFor(() => expect(screen.getByRole("heading", { name: "Phân tích gia tộc" })).toBeTruthy());
    expect(screen.getByText(/Dữ liệu được ghi từ năm/)).toBeTruthy();
  });
});
