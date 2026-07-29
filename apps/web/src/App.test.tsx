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
    expect(await screen.findByRole("img", { name: "Đại bản doanh 3D đang sinh hoạt" })).toBeTruthy();
    fireEvent.click(document.querySelector('a[href="/clan/members"]')!);
    expect(await screen.findByRole("heading", { name: "Nhân khẩu" })).toBeTruthy();
    expect(screen.getByPlaceholderText("Tìm theo tên…")).toBeTruthy();
  });

  it("renders distinct living scenes for martial and immortal paths", async () => {
    render(<App />);
    await screen.findByRole("heading", { name: "Phạm gia" });
    fireEvent.click(document.querySelector('a[href="/paths/martial"]')!);
    expect(await screen.findByRole("heading", { name: "Võ đạo", level: 1 })).toBeTruthy();
    expect(await screen.findByRole("img", { name: "Võ trường 3D với các võ giả đang luyện tập" })).toBeTruthy();
    fireEvent.click(document.querySelector('a[href="/paths/immortal"]')!);
    expect(await screen.findByRole("heading", { name: "Tiên đạo", level: 1 })).toBeTruthy();
    expect(await screen.findByRole("img", { name: "Tiên cảnh 3D và đại trận tu hành" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Tiên phàm lưỡng giới" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Cử hành Tàng Thiên Mạc/ }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByText(/Linh thực nuôi số ít tu sĩ/)).toBeTruthy();
  });

  it("opens an accessible character sheet from the member route", async () => {
    window.history.pushState({}, "", "/clan/members/duc-thanh");
    render(<App />);
    const sheet = await screen.findByRole("dialog");
    expect(sheet.textContent).toContain("Đức Thành");
    expect(screen.getByRole("tab", { name: "Quan hệ" })).toBeTruthy();
  });

  it("enters character perspective and renders personal actions", async () => {
    window.history.pushState({}, "", "/clan/members/duc-binh");
    render(<App />);
    await screen.findByRole("dialog");
    const enter = screen.getByRole("button", { name: "Nhập thân nhân vật này" });
    await waitFor(() => expect(enter.hasAttribute("disabled")).toBe(false));
    fireEvent.click(enter);
    await waitFor(() => expect(window.location.pathname).toBe("/life"));
    expect(await screen.findByRole("heading", { name: "Phạm Đức Bình", level: 1 })).toBeTruthy();
    expect(await screen.findByRole("img", { name: "Tiểu cảnh 3D tại Nam Sơn" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Chọn việc muốn làm" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Khổ luyện võ đạo/ })).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: /Làm việc/ })[0]);
    expect(await screen.findByRole("button", { name: "Hủy" })).toBeTruthy();
    expect(screen.getByText("Hành động cá nhân bắt đầu")).toBeTruthy();
    expect(screen.getByText(/quản gia không tự đổi việc/i)).toBeTruthy();
  });

  it("renders the 3D world route with a WebGL fallback and keeps the 2D map available", async () => {
    window.history.pushState({}, "", "/world/map");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Bản đồ thế lực", level: 1 })).toBeTruthy();
    const scene = await screen.findByRole("img", { name: "Bản đồ 3D các vùng đất và thế lực" });
    expect(scene.textContent).toMatch(/WebGL chưa khả dụng/);
    fireEvent.click(screen.getByRole("button", { name: "Bản đồ 2D" }));
    expect(screen.getByRole("button", { name: /Nam Sơn/ })).toBeTruthy();
    expect(screen.getAllByText(/Nguy hiểm 2\/5 · Phồn thịnh 3\/5/).length).toBeGreaterThan(0);
  });

  it("renders the analytics route from saved annual snapshots", async () => {
    render(<App />);
    await screen.findByRole("heading", { name: "Phạm gia" });
    fireEvent.click(document.querySelector('a[href="/chronicle/analytics"]')!);
    await waitFor(() => expect(screen.getByRole("heading", { name: "Phân tích gia tộc" })).toBeTruthy());
    expect(screen.getByText(/Dữ liệu được ghi từ năm/)).toBeTruthy();
  });
});
