import "@testing-library/jest-dom/vitest";

// Polyfill native <dialog> methods missing in jsdom
if (typeof HTMLDialogElement !== "undefined") {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
}

// Polyfill popover methods missing in jsdom
if (typeof HTMLElement !== "undefined") {
  if (!HTMLElement.prototype.showPopover) {
    HTMLElement.prototype.showPopover = function showPopover() {
      this.classList.add(":popover-open");
    };
  }
  if (!HTMLElement.prototype.hidePopover) {
    HTMLElement.prototype.hidePopover = function hidePopover() {
      this.classList.remove(":popover-open");
    };
  }
}

export function mockMatchMedia(scheme: "dark" | "light" | "none"): void {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches:
        (scheme === "dark" && query === "(prefers-color-scheme: dark)") ||
        (scheme === "light" && query === "(prefers-color-scheme: light)"),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

// Default to dark OS theme detection in tests
mockMatchMedia("dark");

beforeEach(() => {
  window.localStorage.clear();
  mockMatchMedia("dark");
});
