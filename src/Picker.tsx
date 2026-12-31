import {
  autoUpdate,
  computePosition,
  flip,
  hide,
  offset,
  shift,
  size,
} from "@floating-ui/dom";
import { Check, ChevronDown } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

type Choice = {
  value: string | number;
  label: string;
  group?: string;
  disabled?: boolean;
};

export function Picker({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  label: string;
  value: string | number;
  options: readonly Choice[];
  onChange: (value: string) => void;
  className?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", time: 0 });
  const [cursor, setCursor] = useState<string | null>(null);
  const selected = options.findIndex((o) => String(o.value) === String(value));
  const enabled = options.flatMap((o, i) => (o.disabled ? [] : [i]));
  const open = cursor !== null && enabled.length > 0;
  const active =
    enabled.find((i) => String(options[i].value) === cursor) ??
    (enabled.includes(selected) ? selected : enabled[0]);

  function move(index: number) {
    setCursor(String(options[index].value));
  }
  function close() {
    typed.current.text = "";
    setCursor(null);
  }
  function choose(index: number) {
    const choice = options[index];
    if (choice.disabled) return;
    close();
    trigger.current?.focus({ preventScroll: true });
    if (index !== selected) onChange(String(choice.value));
  }

  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current!;
    const menu = panel.current!;
    const cleanup = autoUpdate(button, menu, () => {
      void computePosition(button, menu, {
        strategy: "fixed",
        placement: "bottom-start",
        middleware: [
          offset(6),
          flip({ padding: 8 }),
          shift({ padding: 8 }),
          size({
            padding: 8,
            apply({ availableHeight, rects }) {
              menu.style.minWidth = `min(${rects.reference.width}px, 100vw - 16px)`;
              menu.style.maxHeight = `${Math.max(0, Math.min(400, availableHeight))}px`;
            },
          }),
          hide(),
        ],
      }).then(({ x, y, middlewareData }) => {
        if (!menu.isConnected) return;
        if (middlewareData.hide?.referenceHidden) return close();
        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
        menu.style.visibility = "visible";
      });
    });
    function outside(event: Event) {
      const target = event.target;
      if (
        target instanceof Node &&
        !button.contains(target) &&
        !menu.contains(target)
      )
        close();
    }
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside, true);
    return () => {
      cleanup();
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const menu = panel.current!;
    const row = menu.querySelector<HTMLElement>("[data-active]")!;
    function reveal() {
      if (row.offsetTop < menu.scrollTop) menu.scrollTop = row.offsetTop;
      else if (
        row.offsetTop + row.offsetHeight >
        menu.scrollTop + menu.clientHeight
      )
        menu.scrollTop = row.offsetTop + row.offsetHeight - menu.clientHeight;
    }
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(menu);
    return () => observer.disconnect();
  }, [open, active]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    if (key === "Tab") return close();
    if (event.ctrlKey || event.metaKey) return;
    const at = enabled.indexOf(active);
    const now = performance.now();
    const prefix = now - typed.current.time < 700 ? typed.current.text : "";
    if (key === "Escape" && open) close();
    else if (key === "Enter" || (key === " " && !prefix)) {
      if (open) choose(active);
      else move(active);
    } else if (key === "Home" || key === "End") {
      typed.current.text = "";
      move(enabled[key === "Home" ? 0 : enabled.length - 1]);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      typed.current.text = "";
      const next = at + (key === "ArrowDown" ? 1 : -1);
      move(open ? (enabled[next] ?? active) : active);
    } else if (key.length === 1 && !event.altKey) {
      const letter = key.toLowerCase();
      const text = prefix === letter ? letter : prefix + letter;
      typed.current = { text, time: now };
      const start = text.length === 1 ? at + 1 : at;
      for (let i = 0; i < enabled.length; i++) {
        const index = enabled[(start + i) % enabled.length];
        if (options[index].label.toLowerCase().startsWith(text)) {
          move(index);
          break;
        }
      }
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <>
      <button
        type="button"
        className={`pickerTrigger ${className}`}
        ref={trigger}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        disabled={!enabled.length}
        onKeyDown={navigate}
        onClick={() => {
          trigger.current?.focus({ preventScroll: true });
          if (open) close();
          else move(active);
        }}
      >
        <span>{options[selected]?.label ?? label}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div
            ref={panel}
            className="pickerMenu"
            role="listbox"
            aria-label={label}
            id={id}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => event.stopPropagation()}
          >
            {options.map((option, i) => (
              <div key={option.value} role="presentation">
                {option.group && option.group !== options[i - 1]?.group && (
                  <div className="pickerGroup" aria-hidden="true">
                    {option.group}
                  </div>
                )}
                <div
                  id={`${id}-${i}`}
                  role="option"
                  aria-label={
                    option.group
                      ? `${option.group}: ${option.label}`
                      : undefined
                  }
                  aria-selected={i === selected}
                  aria-disabled={option.disabled}
                  data-active={i === active || undefined}
                  onClick={() => choose(i)}
                >
                  {i === selected && <Check size={16} aria-hidden="true" />}
                  {option.label}
                </div>
              </div>
            ))}
          </div>,
          // A modal dialog makes portals outside it inert.
          trigger.current?.closest("dialog") ?? document.body,
        )}
    </>
  );
}
