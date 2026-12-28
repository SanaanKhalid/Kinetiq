import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, PersonStanding, ScanHeart } from "lucide-react";
import { atlasParts, systems, type AtlasPart } from "./scene/anatomy";

const parts = [null, ...atlasParts];
const groups = Object.entries(systems);
const label = (part: AtlasPart | null) => part ?? "Whole body";
// Up/down follow the visible rows, including the two-column respiratory group.
const rows: (AtlasPart | null)[][] = [[null]];
for (const [, names] of groups)
  for (let i = 0; i < names.length; i += 3) rows.push(names.slice(i, i + 3));

export function OrganMenu({
  focus,
  images,
  onSelect,
}: {
  focus: AtlasPart | null;
  images: Record<string, string>;
  onSelect: (part: AtlasPart | null) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", time: 0 });
  const [cursor, setCursor] = useState<number | null>(null);
  const open = cursor !== null;

  function close() {
    typed.current.text = "";
    setCursor(null);
  }

  function choose(part: AtlasPart | null) {
    close();
    trigger.current?.focus({ preventScroll: true });
    onSelect(part);
  }

  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current!;
    const panel = menu.current!;
    // A portal keeps the menu clear of the clipped 3D viewport in Advanced mode.
    function position() {
      const { top, bottom, left, right } = button.getBoundingClientRect();
      const below = window.innerHeight - bottom;
      const above = below < Math.min(480, top);
      // In the multi-pane layout open toward the side panel, away from the body.
      const limit = window.innerWidth - panel.offsetWidth - 8;
      panel.style.left =
        Math.max(8, left <= limit ? left : right - panel.offsetWidth) + "px";
      panel.style.top = above ? "auto" : bottom + 8 + "px";
      panel.style.bottom = above ? window.innerHeight - top + 8 + "px" : "auto";
      panel.style.maxHeight = Math.max(0, (above ? top : below) - 16) + "px";
    }
    function resize() {
      position();
      panel
        .querySelector("[data-cursor]")
        ?.scrollIntoView({ block: "nearest" });
    }
    function outside(e: Event) {
      if (
        e.target instanceof Node &&
        !button.contains(e.target) &&
        !panel.contains(e.target)
      )
        close();
    }
    position();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", position);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", position);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (open)
      document
        .getElementById(id + "-" + cursor)
        ?.scrollIntoView({ block: "nearest" });
  }, [cursor, id, open]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key;
    if (key === "Tab") return close();
    const index = cursor ?? parts.indexOf(focus);
    if (key === "Escape" && open) {
      event.stopPropagation();
      close();
    } else if (key === "Enter" || key === " ") {
      if (open) choose(parts[index]);
      else setCursor(index);
    } else if (key === "Home" || key === "End") {
      setCursor(key === "Home" ? 0 : parts.length - 1);
    } else if (key === "ArrowRight" || key === "ArrowLeft") {
      setCursor(
        Math.max(
          0,
          Math.min(parts.length - 1, index + (key === "ArrowRight" ? 1 : -1)),
        ),
      );
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      const row = rows.findIndex((r) => r.includes(parts[index]));
      const col = rows[row].indexOf(parts[index]);
      const next = rows[row + (key === "ArrowDown" ? 1 : -1)];
      setCursor(
        open && next
          ? parts.indexOf(next[Math.min(col, next.length - 1)])
          : index,
      );
    } else if (/^[a-z]$/i.test(key)) {
      const now = performance.now();
      const letter = key.toLowerCase();
      const prefix = now - typed.current.time < 650 ? typed.current.text : "";
      const text = prefix === letter ? letter : prefix + letter;
      typed.current = { text, time: now };
      const start = text.length === 1 ? index + 1 : index;
      for (let i = 0; i < parts.length; i++) {
        const n = (start + i) % parts.length;
        if (label(parts[n]).toLowerCase().startsWith(text)) {
          setCursor(n);
          break;
        }
      }
    } else return;
    event.preventDefault();
  }

  function option(part: AtlasPart | null) {
    const index = parts.indexOf(part);
    return (
      <div
        role="option"
        id={id + "-" + index}
        key={label(part)}
        aria-selected={part === focus}
        data-cursor={cursor === index || undefined}
        onClick={() => choose(part)}
      >
        {part ? (
          images[part] && <img src={images[part]} alt="" draggable={false} />
        ) : (
          <PersonStanding size={21} aria-hidden="true" />
        )}
        {label(part)}
        {part === focus && (
          <Check className="organCheck" size={15} aria-hidden="true" />
        )}
      </div>
    );
  }

  return (
    <>
      <button
        ref={trigger}
        className="organTrigger"
        type="button"
        role="combobox"
        aria-label="Explore organs"
        aria-description={label(focus)}
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        aria-activedescendant={open ? id + "-" + cursor : undefined}
        onKeyDown={navigate}
        onClick={(e) => {
          e.currentTarget.focus({ preventScroll: true });
          if (open) close();
          else setCursor(parts.indexOf(focus));
        }}
      >
        {focus && images[focus] ? (
          <img src={images[focus]} alt="" />
        ) : (
          <ScanHeart aria-hidden="true" size={17} />
        )}
        <span>{focus ?? "Explore organs"}</span>
        <ChevronDown aria-hidden="true" size={15} />
      </button>
      {open &&
        createPortal(
          <div
            id={id}
            ref={menu}
            role="listbox"
            aria-label="Explore organs"
            className="organMenu"
            onMouseDown={(e) => e.preventDefault()}
          >
            {option(null)}
            {groups.map(([system, names]) => (
              <div key={system} role="group" aria-label={system}>
                <div className="organGroup" aria-hidden="true">
                  {system}
                </div>
                <div className="organChoices">{names.map(option)}</div>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
