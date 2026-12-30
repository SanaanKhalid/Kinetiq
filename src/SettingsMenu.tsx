import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Settings, Volume2, VolumeX } from "lucide-react";

export function SettingsMenu({
  children,
}: {
  children: (dismiss: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  function dismiss() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      dismiss();
    };
    window.addEventListener("keydown", close, true);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      window.removeEventListener("keydown", close, true);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  return (
    <div className="settingsMenu" ref={root}>
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        <Settings size={17} />
        Settings
      </button>
      {open && (
        <div
          id={id}
          className="settingsPanel"
          role="group"
          aria-label="Settings"
        >
          {children(dismiss)}
        </div>
      )}
    </div>
  );
}

export function SoundSwitch({
  audio,
  toggle,
}: {
  audio: boolean;
  toggle: () => void;
}) {
  return (
    <button type="button" role="switch" aria-checked={audio} onClick={toggle}>
      {audio ? <Volume2 /> : <VolumeX />} Sound <i aria-hidden="true" />
    </button>
  );
}
