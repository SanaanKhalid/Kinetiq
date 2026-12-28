import { useEffect, useRef, useState } from "react";
import { Settings, Map, AudioLines, Vibrate, Check } from "lucide-react";
import type { BodyCue } from "./scene/bodyJourney";
import type { Stage } from "./journey";
import { mapPoint } from "./scene/routes";

export function JourneyMap({
  cue,
  progress,
  open,
  reduced,
}: {
  cue: BodyCue;
  progress: number;
  open: () => void;
  reduced: boolean;
}) {
  const xy = mapPoint(cue.pin, progress);
  if (!xy) return null;
  return (
    <button
      className="journeyMap"
      onClick={open}
      title="Explore in Whole body"
      aria-label={"Explore " + cue.label + " in Whole body"}
    >
      <svg viewBox="0 0 96 182" aria-hidden="true">
        <g transform={`translate(${xy[0]} ${xy[1]})`}>
          <circle fill="#ffad30" opacity=".23" r="13" />
          <circle
            fill="none"
            stroke="#ffc56b"
            strokeWidth="1.4"
            opacity=".95"
            r={reduced ? 8 : 8 + 1.55 * Math.sin(progress * 8 * Math.PI)}
          />
          <circle fill="#ffb333" stroke="#fff3c3" strokeWidth="1.6" r="4.5" />
        </g>
      </svg>
      <span>{cue.label}</span>
    </button>
  );
}

// Keep playhead updates out of the voice engine. Only existing, public
// stage text can be spoken, and only by an installed local English voice.
function useLocalVoice() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  useEffect(() => {
    const engine = window.speechSynthesis;
    if (!engine || !window.SpeechSynthesisUtterance) return;
    const refresh = () =>
      setVoice(
        engine
          .getVoices()
          .find((v) => v.localService && /^en([-_]|$)/i.test(v.lang)),
      );
    refresh();
    engine.addEventListener("voiceschanged", refresh);
    return () => engine.removeEventListener("voiceschanged", refresh);
  }, []);
  return voice;
}

type SettingsProps = {
  map: boolean;
  toggleMap: () => void;
  audio: boolean;
  unmute: () => void;
  playing: boolean;
  stage: Stage;
  speed: number;
};
export function JourneySettings({
  map,
  toggleMap,
  audio,
  unmute,
  playing,
  stage,
  speed,
}: SettingsProps) {
  const [open, setOpen] = useState(false);
  const [haptics, vibrate] = useState(false);
  const [narrator, narrate] = useState(false);
  const voice = useLocalVoice();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const lastBeat = useRef<Stage>(undefined);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        toggle.current?.focus();
      }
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
  useEffect(() => {
    if (playing && haptics && lastBeat.current !== stage) {
      lastBeat.current = stage;
      navigator.vibrate?.(stage.interior === "vessel" ? [14, 90, 9] : 12);
    }
  }, [stage, haptics, playing]);
  const spoken = useRef<Stage>(undefined);
  useEffect(() => {
    if (!voice || !audio || !narrator) {
      spoken.current = undefined;
      return;
    }
    if (!playing || stage === spoken.current) return;
    const synth = window.speechSynthesis;
    const sentence = stage.caption.split(/(?<=[.!?])\s/)[0];
    const time = stage.seconds / speed;
    const line =
      sentence.split(/\s+/).length <= (time - 1.4) * 2.55
        ? stage.title + ". " + sentence
        : stage.title;
    const speech = new SpeechSynthesisUtterance(line);
    speech.voice = voice;
    speech.lang = voice.lang;
    speech.rate = 1.05;
    speech.volume = 0.85;
    spoken.current = stage;
    let ended = false;
    speech.onend = () => {
      ended = true;
    };
    synth.speak(speech);
    return () => {
      if (!ended) {
        synth.cancel();
        spoken.current = undefined;
      }
    };
  }, [audio, voice, stage, narrator, playing]);
  return (
    <div ref={root} className="journeySettings">
      <button
        ref={toggle}
        aria-label="Journey settings"
        title="Journey settings"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Settings />
      </button>
      {open && (
        <div
          className="journeyOptions"
          role="group"
          aria-label="Journey settings"
        >
          <button aria-pressed={map} onClick={toggleMap}>
            <Map /> Body map {map && <Check />}
          </button>
          {voice && (
            <button
              aria-pressed={narrator && audio}
              onClick={() => {
                if (!audio) unmute();
                narrate(!audio || !narrator);
              }}
            >
              <AudioLines /> Spoken intros {narrator && audio && <Check />}
            </button>
          )}
          {"vibrate" in navigator && (
            <button aria-pressed={haptics} onClick={() => vibrate(!haptics)}>
              <Vibrate /> Haptics {haptics && <Check />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
