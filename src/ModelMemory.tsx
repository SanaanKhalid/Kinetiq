import { useEffect, useState } from "react";
import {
  blankModel,
  completeModel,
  decodeModel,
  encodeModel,
  modelInput,
  modelKey,
  type Model,
} from "./modelStorage";
import { defaultProfile, type Profile } from "./science";

function restore() {
  try {
    return decodeModel(window.localStorage.getItem(modelKey));
  } catch {
    // Some browsers block access to localStorage itself.
    return undefined;
  }
}

export function useModel() {
  const [model, setModel] = useState<Model>(() => restore() ?? blankModel);
  const [enabled, setEnabled] = useState(model !== blankModel);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    function changed(e: StorageEvent) {
      if (e.key === modelKey || e.key === null) {
        // An older open tab must not silently overwrite or recreate the saved model.
        setEnabled(false);
        setNotice(
          "Storage changed in another tab. Reload to use the latest settings.",
        );
      }
    }
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);

  function write(next: Model) {
    if (!completeModel(next)) return true;
    try {
      window.localStorage.setItem(modelKey, encodeModel(next));
      setNotice("");
      return true;
    } catch {
      setNotice(
        "Couldn’t save these changes. Check browser storage. An earlier copy may remain.",
      );
      return false;
    }
  }

  function toggle(on: boolean) {
    setNotice("");
    if (on) setEnabled(write(model));
    else {
      setEnabled(false);
      try {
        window.localStorage.removeItem(modelKey);
        setNotice("Saved model removed. Current settings stay in this tab.");
      } catch {
        setNotice(
          "Couldn’t remove the saved model. Clear this site’s data in your browser.",
        );
      }
    }
  }

  function save(profile: Profile, input = model.input, us = model.us) {
    const next = { profile, input, us };
    setModel(next);
    if (enabled) write(next);
  }
  function apply(profile: Profile) {
    save(profile, modelInput(profile, model.us, model.input));
  }
  function reset() {
    if (enabled) toggle(false);
    setModel({
      profile: defaultProfile,
      us: false,
      input: modelInput(defaultProfile, false),
    });
  }
  return {
    ...model,
    save,
    apply,
    reset,
    memory: { enabled, toggle, notice, complete: completeModel(model) },
  };
}

export type ModelSettings = ReturnType<typeof useModel>;

export function RememberModel({
  memory,
  editing = false,
}: {
  memory: ModelSettings["memory"];
  editing?: boolean;
}) {
  const { enabled, toggle, notice, complete } = memory;
  return (
    <div className="modelMemory">
      <label>
        <input
          type="checkbox"
          role="switch"
          checked={enabled}
          onChange={(e) => toggle(e.target.checked)}
          aria-describedby="model-storage-info"
        />
        <span>Remember this model</span>
      </label>
      <small id="model-storage-info" aria-live="polite">
        {notice ||
          (enabled
            ? complete
              ? editing
                ? "Saved in this browser. Apply profile to save edits. Turn off to delete the saved copy."
                : "Saved in this browser, including race, conditions and notes. Turn off to delete."
              : "Complete the measurements to save this profile, including race, conditions and notes."
            : "Save this profile, including race, conditions and notes, in this browser. Only use on a private device.")}
      </small>
    </div>
  );
}
