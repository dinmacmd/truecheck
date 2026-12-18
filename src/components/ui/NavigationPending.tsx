"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/**
 * Loading state for buttons that navigate, site-wide, without wiring every button.
 *
 * Every element styled with buttonClasses() carries the class "tc-btn". When such a link is clicked, or a
 * form is submitted with such a button, the button gets data-pending: globals.css then swaps its label for
 * a spinner at the same size and ignores further taps. The state clears when the new page shows (URL
 * change), when the browser restores the page from its back/forward cache, or after 20 seconds.
 *
 * Buttons of forms that run a server action are left to SubmitButton, which already shows its own state.
 * A <button> that navigates in code (router.push) opts in with data-navigates.
 */

const SHOW_AFTER_MS = 120; // fast, prefetched navigations finish before this: no flicker
const GIVE_UP_MS = 20_000;

let showTimer: ReturnType<typeof setTimeout> | undefined;
let giveUpTimer: ReturnType<typeof setTimeout> | undefined;

function clearPending() {
  clearTimeout(showTimer);
  clearTimeout(giveUpTimer);
  for (const el of document.querySelectorAll("[data-pending]")) {
    el.removeAttribute("data-pending");
    el.removeAttribute("aria-busy");
  }
}

function markPending(el: Element) {
  clearPending();
  showTimer = setTimeout(() => {
    el.setAttribute("data-pending", "");
    el.setAttribute("aria-busy", "true");
  }, SHOW_AFTER_MS);
  giveUpTimer = setTimeout(clearPending, GIVE_UP_MS);
}

/** A link that will load another page in this tab. */
function navigatesAway(a: HTMLAnchorElement, e: MouseEvent) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return false;
  const href = a.getAttribute("href");
  if (!href || href.startsWith("#") || /^(mailto|tel|sms|javascript):/i.test(href)) return false;
  const to = new URL(a.href, location.href);
  // Same page (or only the #fragment changes): nothing loads.
  return to.origin + to.pathname + to.search !== location.origin + location.pathname + location.search;
}

export function NavigationPending() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // The new page is showing.
  useEffect(() => {
    clearPending();
  }, [pathname, searchParams]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("a.tc-btn, button.tc-btn[data-navigates]");
      if (!el || el.hasAttribute("data-pending")) return;
      if (el instanceof HTMLAnchorElement ? navigatesAway(el, e) : !(el as HTMLButtonElement).disabled) markPending(el);
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      // Server-action forms: SubmitButton handles them.
      if ((form.getAttribute("action") ?? "").startsWith("javascript:")) return;
      const button = e.submitter?.classList.contains("tc-btn") ? e.submitter : null;
      // Let other handlers cancel the submit first.
      if (button) setTimeout(() => !e.defaultPrevented && markPending(button), 0);
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) clearPending();
    };
    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener("pageshow", onPageShow);
      clearPending();
    };
  }, []);

  return null;
}
