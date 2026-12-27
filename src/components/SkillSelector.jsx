import { useState } from "react";
import { SKILLS_OPTIONS, normalizeSkill } from "../data/store.js";
import { getThemeTokens } from "./PortalLayout.jsx";

export default function SkillSelector({
  dark,
  legend,
  selectedSkills,
  onChange,
  error,
  errorId,
}) {
  const t = getThemeTokens(dark);
  const [filter, setFilter] = useState("");
  const [customSkill, setCustomSkill] = useState("");

  const selectedMap = new Map(
    selectedSkills.map((skill) => [normalizeSkill(skill), skill]),
  );

  // Combine preset options with any custom skills already selected
  const allOptions = Array.from(
    new Map(
      [...SKILLS_OPTIONS, ...selectedSkills].map((skill) => [
        normalizeSkill(skill),
        skill,
      ]),
    ).values(),
  );

  const visibleOptions = allOptions.filter((skill) =>
    normalizeSkill(skill).includes(normalizeSkill(filter)),
  );

  function toggleSkill(skill) {
    const key = normalizeSkill(skill);
    if (selectedMap.has(key)) {
      onChange(selectedSkills.filter((item) => normalizeSkill(item) !== key));
    } else {
      onChange([...selectedSkills, skill]);
    }
  }

  function handleAddCustom() {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    const key = normalizeSkill(trimmed);
    if (!selectedMap.has(key)) {
      onChange([...selectedSkills, trimmed]);
    }
    setCustomSkill("");
  }

  return (
    <fieldset
      className={`rounded-xl border p-4 ${error ? "border-red-500/60" : t.border} ${t.subtleBox}`}
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={`px-1.5 font-display font-600 text-sm ${t.heading}`}>
        {legend} <span className="text-red-400" aria-hidden="true">*</span>
      </legend>

      <div className="flex flex-col sm:flex-row gap-2.5 mt-1 mb-3">
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter skills (e.g. Python, React)..."
          aria-label="Filter available skills"
          className={`flex-1 rounded-lg border px-3 py-2 text-xs outline-none transition-colors ${t.input}`}
        />
        <div className="flex gap-2">
          <input
            type="text"
            value={customSkill}
            onChange={(e) => setCustomSkill(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            placeholder="Add other skill"
            aria-label="Add custom skill"
            className={`w-36 sm:w-40 rounded-lg border px-3 py-2 text-xs outline-none transition-colors ${t.input}`}
          />
          <button
            type="button"
            onClick={handleAddCustom}
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${t.outlineBtn}`}
          >
            + Add
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1 py-0.5">
        {visibleOptions.length > 0 ? (
          visibleOptions.map((skill) => {
            const checked = selectedMap.has(normalizeSkill(skill));
            return (
              <label
                key={skill}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs cursor-pointer select-none transition-colors focus-within:ring-2 focus-within:ring-indigo-500 ${
                  checked
                    ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-400 font-medium"
                    : `${t.border} ${t.body} hover:border-indigo-500/40`
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSkill(skill)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 rounded flex items-center justify-center border text-[9px] ${
                    checked
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : `${t.border}`
                  }`}
                >
                  {checked ? "✓" : ""}
                </span>
                <span>{skill}</span>
              </label>
            );
          })
        ) : (
          <p className={`text-xs py-2 ${t.muted}`}>
            No preset skill matches "{filter}". You can add it using "+ Add".
          </p>
        )}
      </div>

      <div className={`mt-3 pt-2.5 border-t flex items-center justify-between text-xs ${t.border}`}>
        <span className={t.muted}>
          Selected: <strong className={t.heading}>{selectedSkills.length}</strong>
        </span>
        {selectedSkills.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Clear all
          </button>
        )}
      </div>
    </fieldset>
  );
}
