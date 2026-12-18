"use client";

import { Loader2, RotateCw, SearchX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  highlightName,
  highlightNrn,
  NO_MATCH_MESSAGE,
  nrnPrefix,
  SEARCH_ERROR_MESSAGE,
  SUGGEST_MIN_CHARS,
  type Segment,
  type SuggestBody,
  type Suggestion,
} from "@/lib/search/suggest";

/**
 * The search field with suggestions (ARIA 1.2 combobox with a listbox popup).
 * It renders the <input> and the popup only: the surrounding <form action="/search"> still submits normally,
 * so search works before JavaScript loads. Place it inside a positioned element (the popup is absolute, full width).
 *
 * Typing: suggestions after 2 characters, 250 ms after the last keystroke; an older request is cancelled.
 * Keys: ↓/↑ move, Enter opens the highlighted product (or submits the form), Escape closes.
 * Touch: tap a suggestion; tapping outside closes the list.
 */

const DEBOUNCE_MS = 250;

type State =
  | { kind: "idle" }
  | { kind: "loading"; query: string; previous: Suggestion[] }
  | { kind: "results"; query: string; suggestions: Suggestion[] }
  | { kind: "error"; query: string; message: string }
  | { kind: "disabled"; message: string };

function Marked({ segments }: { segments: Segment[] }) {
  return segments.map((s, i) => (s.match ? <strong key={i} className="font-bold text-text-primary">{s.text}</strong> : <span key={i}>{s.text}</span>));
}

export function SearchCombobox({
  id,
  name = "q",
  defaultValue = "",
  placeholder,
  className = "",
  popupClassName = "inset-x-0",
  required = false,
  onPick,
}: {
  id: string;
  name?: string;
  defaultValue?: string;
  placeholder: string;
  className?: string;
  /** Position and width of the suggestion list; full width under the positioned parent by default. */
  popupClassName?: string;
  required?: boolean;
  /** Instead of opening the search page, hand the chosen product to the caller (the field then shows its number). */
  onPick?: (s: Suggestion) => void;
}) {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState(defaultValue);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef<AbortController | null>(null);

  const suggestions = state.kind === "results" ? state.suggestions : state.kind === "loading" ? state.previous : [];

  async function fetchSuggestions(query: string) {
    inflight.current?.abort(); // the user has typed past it
    const controller = new AbortController();
    inflight.current = controller;
    setState((s) => ({ kind: "loading", query, previous: s.kind === "results" ? s.suggestions : s.kind === "loading" ? s.previous : [] }));
    try {
      const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(query)}`, { signal: controller.signal, headers: { Accept: "application/json" } });
      const body = (await res.json().catch(() => null)) as SuggestBody | null;
      if (controller.signal.aborted) return;
      if (body?.status === "ok") setState({ kind: "results", query, suggestions: body.suggestions });
      else if (body?.status === "disabled") setState({ kind: "disabled", message: body.message });
      else setState({ kind: "error", query, message: body?.status === "error" ? body.message : SEARCH_ERROR_MESSAGE });
      setActive(-1);
    } catch {
      if (controller.signal.aborted) return; // superseded by a newer request
      setState({ kind: "error", query, message: SEARCH_ERROR_MESSAGE });
    } finally {
      if (inflight.current === controller) inflight.current = null;
    }
  }

  function schedule(next: string) {
    if (timer.current) clearTimeout(timer.current);
    const query = next.replace(/\s+/g, " ").trim();
    if (query.length < SUGGEST_MIN_CHARS) {
      inflight.current?.abort();
      setState({ kind: "idle" });
      setOpen(false);
      setActive(-1);
      return;
    }
    setOpen(true);
    timer.current = setTimeout(() => void fetchSuggestions(query), DEBOUNCE_MS);
  }

  function choose(s: Suggestion) {
    setOpen(false);
    setActive(-1);
    if (onPick) {
      setValue(s.nrn);
      onPick(s);
      return;
    }
    setValue(s.name);
    // The full lookup: the search page with this product's NAFDAC number.
    router.push(`/search?q=${encodeURIComponent(s.nrn)}`);
  }

  // Close when tapping or clicking outside the field and the list.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!inputRef.current?.contains(t) && !listRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Keep the highlighted suggestion in view when the list scrolls.
  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  // Stop timers and requests when the field goes away.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      inflight.current?.abort();
    },
    [],
  );

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!open) {
        if (state.kind !== "idle") setOpen(true);
        return;
      }
      if (!suggestions.length) return;
      e.preventDefault();
      // -1 is the field itself; moving past either end returns to it.
      const n = suggestions.length;
      setActive((i) => (e.key === "ArrowDown" ? (i + 1 >= n ? -1 : i + 1) : i <= -1 ? n - 1 : i - 1));
    } else if (e.key === "Enter") {
      if (open && active >= 0 && suggestions[active]) {
        e.preventDefault();
        choose(suggestions[active]);
      } else {
        setOpen(false); // the form submits as usual
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setActive(-1);
      }
    }
  }

  const showPopup = open && state.kind !== "idle";
  const typed = state.kind === "idle" || state.kind === "disabled" ? "" : state.query;
  const prefix = nrnPrefix(typed);
  const optionId = (i: number) => `${listId}-opt-${i}`;
  const statusText =
    state.kind === "results"
      ? state.suggestions.length
        ? `${state.suggestions.length} suggestion${state.suggestions.length === 1 ? "" : "s"}. Use the arrow keys to choose.`
        : NO_MATCH_MESSAGE
      : state.kind === "error" || state.kind === "disabled"
        ? state.message
        : "";

  return (
    <>
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showPopup}
        aria-controls={listId}
        aria-activedescendant={showPopup && active >= 0 ? optionId(active) : undefined}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        required={required}
        maxLength={80}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value);
          schedule(e.target.value);
        }}
        onFocus={() => {
          if (state.kind !== "idle") setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={className}
      />
      <p className="sr-only" role="status" aria-live="polite">
        {showPopup ? statusText : ""}
      </p>
      <div
        ref={listRef}
        hidden={!showPopup}
        // Keep focus in the field while a suggestion is pressed, so the tap lands on the option.
        onMouseDown={(e) => e.preventDefault()}
        className={`absolute top-full z-40 mt-2 ${popupClassName} max-h-[min(70vh,440px)] overflow-y-auto rounded-[20px] bg-bg-surface p-1.5 text-left shadow-elevation-3`}
      >
        <ul id={listId} role="listbox" aria-label="Suggested products" className="flex flex-col">
          {suggestions.map((s, i) => (
            <li
              key={s.id}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              onClick={() => choose(s)}
              onPointerMove={() => setActive(i)}
              className="flex min-h-12 cursor-pointer flex-col justify-center gap-0.5 rounded-[14px] px-3.5 py-2.5 aria-selected:bg-bg-subtle"
            >
              <span className="text-[15px] leading-5 font-medium text-text-secondary">
                <Marked segments={highlightName(s.name, typed)} />
              </span>
              <span className="flex flex-wrap items-center gap-x-2 text-xs leading-4 text-text-tertiary">
                <span className="font-mono text-text-secondary">
                  NAFDAC <Marked segments={highlightNrn(s.nrn, prefix)} />
                </span>
                {s.maker && <span className="min-w-0 truncate">{s.maker}</span>}
              </span>
            </li>
          ))}
        </ul>
        {state.kind === "loading" && !suggestions.length && (
          <p className="flex items-center gap-2 px-3.5 py-3 text-sm leading-5 text-text-secondary">
            <Loader2 size={16} aria-hidden className="animate-spin" /> Searching…
          </p>
        )}
        {state.kind === "results" && !state.suggestions.length && (
          <p className="flex items-center gap-2 px-3.5 py-3 text-sm leading-5 text-text-secondary">
            <SearchX size={16} aria-hidden className="shrink-0" /> {NO_MATCH_MESSAGE}
          </p>
        )}
        {state.kind === "error" && (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2">
            <p className="text-sm leading-5 text-text-secondary">{state.message}</p>
            <button
              type="button"
              onClick={() => {
                void fetchSuggestions(state.query);
                inputRef.current?.focus();
              }}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-bg-subtle px-3.5 text-sm leading-5 font-semibold text-text-primary hover:bg-border-default"
            >
              <RotateCw size={14} aria-hidden /> Try again
            </button>
          </div>
        )}
        {state.kind === "disabled" && <p className="px-3.5 py-3 text-sm leading-5 text-text-secondary">{state.message}</p>}
      </div>
    </>
  );
}
