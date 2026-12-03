const FADE_OUT_MS = 120;

/**
 * Ref for an overlay (dialog, palette, toast) that should fade away when React removes it, however its owner closes it.
 * The removed node itself is put back for a moment, inert and hidden from screen readers, so nothing is cloned and
 * nothing runs while the overlay is open or closed. Only opacity moves, which the compositor draws.
 */
export function fadeOutOnRemove(node: HTMLElement | null): (() => void) | undefined {
  if (!node || typeof node.animate !== "function") return undefined;
  return () => {
    const { parentNode, nextSibling } = node;
    if (!parentNode || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Putting a node back resets its scroll positions.
    const scrolled = [node, ...node.querySelectorAll<HTMLElement>("*")]
      .filter((element) => element.scrollTop > 0)
      .map((element) => ({ element, top: element.scrollTop }));
    // After the commit and before the next paint. Still connected means the ref only re-ran (Strict Mode).
    queueMicrotask(() => {
      if (node.isConnected || !parentNode.isConnected) return;
      node.inert = true;
      node.setAttribute("aria-hidden", "true");
      node.classList.add("is-fading-out");
      parentNode.insertBefore(node, nextSibling?.parentNode === parentNode ? nextSibling : null);
      scrolled.forEach(({ element, top }) => { element.scrollTop = top; });
      const remove = () => node.remove();
      node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_OUT_MS, easing: "ease-out", fill: "forwards" })
        .finished.then(remove, remove);
    });
  };
}
