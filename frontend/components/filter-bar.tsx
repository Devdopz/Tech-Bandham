"use client";

import { DISTRICTS, ROLE_OPTIONS, SKILL_SUGGESTIONS } from "@/lib/constants";
import { parseSkillsInput } from "@/lib/format";
import type { ProfileFilters } from "@/types";

interface FilterBarProps {
  filters: ProfileFilters;
  loading: boolean;
  resultCount: number;
  onChange: (filters: ProfileFilters) => void;
  onReset: () => void;
}

export const FilterBar = ({
  filters,
  loading,
  resultCount,
  onChange,
  onReset,
}: FilterBarProps) => {
  const selectedSkills = new Set(parseSkillsInput(filters.skills));

  const toggleSkill = (skill: string) => {
    if (selectedSkills.has(skill)) {
      selectedSkills.delete(skill);
    } else {
      selectedSkills.add(skill);
    }

    onChange({
      ...filters,
      skills: Array.from(selectedSkills).join(", "),
    });
  };

  return (
    <section className="shell-card p-6">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="section-caption">Filters</p>
            <h2 className="display-title mt-2 text-2xl">Find profiles faster</h2>
          </div>
          <div className="text-sm text-slate-500">
            {loading ? "Loading..." : `${resultCount} result${resultCount === 1 ? "" : "s"}`}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-[1fr_1fr_1.2fr_auto] xl:items-end">
          <div>
            <label htmlFor="district" className="field-label">
              District
            </label>
            <select
              id="district"
              className="input-field"
              value={filters.district}
              onChange={(event) => onChange({ ...filters, district: event.target.value })}
            >
              <option value="">All districts</option>
              {DISTRICTS.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="role" className="field-label">
              Role
            </label>
            <input
              id="role"
              list="filter-role-options"
              className="input-field"
              value={filters.role}
              onChange={(event) => onChange({ ...filters, role: event.target.value })}
              placeholder="Frontend Engineer"
            />
            <datalist id="filter-role-options">
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="skills" className="field-label">
              Skills
            </label>
            <input
              id="skills"
              className="input-field"
              value={filters.skills}
              onChange={(event) => onChange({ ...filters, skills: event.target.value })}
              placeholder="React, Node.js"
            />
          </div>

          <button type="button" onClick={onReset} className="button-secondary">
            Clear
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {SKILL_SUGGESTIONS.map((skill) => {
            const isSelected = selectedSkills.has(skill);

            return (
              <button
                key={skill}
                type="button"
                onClick={() => toggleSkill(skill)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  isSelected
                    ? "bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)]"
                    : "border border-stone-200 bg-stone-50 text-slate-600 hover:bg-stone-100"
                }`}
              >
                {skill}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
