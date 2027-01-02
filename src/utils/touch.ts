/**
 * Tracks active touch input on hybrid devices (e.g. touch laptops / tablets with
 * attached trackpads) so sticky `:hover` styles do not trigger after a tap.
 *
 * Pair with `@media (hover: hover) and (pointer: fine)` and
 * `:root:not([data-touch="true"])` in CSS.
 */
export function initTouchDetection(): () => void {
  if (typeof document === "undefined") {
    return () => {};
  }

  const handlePointerDown = (event: PointerEvent) => {
    if (event.pointerType === "touch") {
      document.documentElement.dataset.touch = "true";
    }
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      delete document.documentElement.dataset.touch;
    }
  };

  const handleTouchStart = () => {
    // No-op listener enables reliable CSS :active states on iOS Safari / PWA.
  };

  document.addEventListener("pointerdown", handlePointerDown, {
    passive: true,
  });
  document.addEventListener("pointermove", handlePointerMove, {
    passive: true,
  });
  document.addEventListener("touchstart", handleTouchStart, {
    passive: true,
  });

  return () => {
    document.removeEventListener("pointerdown", handlePointerDown);
    document.removeEventListener("pointermove", handlePointerMove);
    document.removeEventListener("touchstart", handleTouchStart);
  };
}
