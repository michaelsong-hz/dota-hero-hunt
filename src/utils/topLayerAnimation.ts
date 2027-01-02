let supportsDisplayTransition: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) {
    return supportsDisplayTransition;
  }
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  // The shorthand is intentional here: browsers that don't parse allow-discrete
  // drop the whole declaration, so display: none applies instantly and the probe
  // correctly returns false. !important guards against global reduced-motion
  // resets like `* { transition: none !important }`.
  probe.style.cssText =
    "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransition = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay())
  );
}

/**
 * Opens a modal `<dialog>` in the top layer, cancelling any in-flight exit
 * transition if the dialog is reopened mid-close.
 */
export function openDialog(dialog: HTMLDialogElement): void {
  dialog.removeAttribute("data-closing");
  if (!dialog.open) {
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }
}

/**
 * Closes a modal `<dialog>` with a smooth exit transition.
 *
 * Uses native `overlay` + discrete `display` transitions when supported, and
 * falls back to setting `[data-closing]` and awaiting `getAnimations()` before
 * calling `.close()` in Safari/iOS and Firefox.
 */
export async function closeDialogAnimated(
  dialog: HTMLDialogElement,
): Promise<void> {
  if (!dialog.open) {
    dialog.removeAttribute("data-closing");
    return;
  }

  if (!supportsTopLayerExit()) {
    dialog.setAttribute("data-closing", "");
    const animations =
      typeof dialog.getAnimations === "function"
        ? dialog.getAnimations({ subtree: true })
        : [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, 1000)),
      ]);
    }
    if (!dialog.hasAttribute("data-closing")) {
      return;
    }
    dialog.removeAttribute("data-closing");
  }

  if (dialog.open) {
    dialog.close();
  }
}

export function isPopoverOpen(popover: HTMLElement): boolean {
  try {
    if (popover.matches(":popover-open")) {
      return true;
    }
  } catch {
    // Selector unsupported in older browsers / jsdom
  }
  return popover.classList.contains(":popover-open");
}

/**
 * Opens a `[popover]` element in the top layer, cancelling any in-flight exit
 * transition if reopened mid-close.
 */
export function openPopover(popover: HTMLElement): void {
  popover.removeAttribute("data-closing");
  if (!isPopoverOpen(popover)) {
    popover.showPopover?.();
  }
}

/**
 * Closes a `[popover]` element with a smooth exit transition, falling back to
 * `[data-closing]` + `getAnimations()` when `overlay` / discrete `display`
 * transitions are unsupported.
 */
export async function closePopoverAnimated(
  popover: HTMLElement,
): Promise<void> {
  if (!isPopoverOpen(popover)) {
    popover.removeAttribute("data-closing");
    return;
  }

  if (!supportsTopLayerExit()) {
    popover.setAttribute("data-closing", "");
    const animations =
      typeof popover.getAnimations === "function"
        ? popover.getAnimations({ subtree: true })
        : [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, 1000)),
      ]);
    }
    if (!popover.hasAttribute("data-closing")) {
      return;
    }
    popover.removeAttribute("data-closing");
  }

  if (isPopoverOpen(popover)) {
    popover.hidePopover?.();
  }
}
