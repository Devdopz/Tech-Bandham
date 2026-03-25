"use client";

import { useState } from "react";
import {
  AGE_FILTER_MAX,
  AGE_FILTER_MIN,
  DISTRICTS,
  ROLE_OPTIONS,
  SKILL_SUGGESTIONS,
} from "@/lib/constants";
import type { ProfileFilters } from "@/types";

interface FilterBarProps {
  filters: ProfileFilters;
  loading: boolean;
  resultCount: number;
  onChange: (filters: ProfileFilters) => void;
  onReset: () => void;
}

const AGE_PRESETS = [
  { label: "Any age", minAge: AGE_FILTER_MIN, maxAge: AGE_FILTER_MAX },
  { label: "23 - 27", minAge: 23, maxAge: 27 },
  { label: "28 - 32", minAge: 28, maxAge: 32 },
  { label: "33 - 36", minAge: 33, maxAge: 36 },
  { label: "37 - 40", minAge: 37, maxAge: 40 },
];

const isDefaultAgeRange = (filters: ProfileFilters) =>
  filters.minAge === AGE_FILTER_MIN && filters.maxAge === AGE_FILTER_MAX;

const formatAgeRange = (filters: ProfileFilters) =>
  isDefaultAgeRange(filters) ? "Any age" : `${filters.minAge} - ${filters.maxAge}`;

export const FilterBar = ({
  filters,
  loading,
  resultCount,
  onChange,
  onReset,
}: FilterBarProps) => {
  const [showAllSkills, setShowAllSkills] = useState(false);
  const selectedSkills = new Set(filters.skills);
  const activeFilterCount =
    Number(Boolean(filters.district)) +
    Number(Boolean(filters.role.trim())) +
    Number(!isDefaultAgeRange(filters)) +
    selectedSkills.size;
  const visibleSkills = showAllSkills ? SKILL_SUGGESTIONS : SKILL_SUGGESTIONS.slice(0, 8);

  const setDistrict = (district: string) => {
    onChange({
      ...filters,
      district,
    });
  };

  const setRole = (role: string) => {
    onChange({
      ...filters,
      role,
    });
  };

  const setAgeRange = (minAge: number, maxAge: number) => {
    onChange({
      ...filters,
      minAge,
      maxAge,
    });
  };

  const toggleSkill = (skill: string) => {
    if (selectedSkills.has(skill)) {
      selectedSkills.delete(skill);
    } else {
      selectedSkills.add(skill);
    }

    onChange({
      ...filters,
      skills: Array.from(selectedSkills),
    });
  };

  return (
    <section className="shell-card p-6">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="section-caption">Filters</p>
            <h2 className="mt-2 text-xl font-semibold text-brand-text">Find matches faster</h2>
            <p className="mt-2 text-sm text-brand-muted">
              Pick only a few things that matter to you.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="tag-chip">
              {loading
                ? "Refreshing profiles"
                : `${resultCount} profile${resultCount === 1 ? "" : "s"}`}
            </span>
            {activeFilterCount > 0 ? (
              <button type="button" onClick={onReset} className="button-secondary">
                Clear all
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="district" className="field-label">
              District
            </label>
            <select
              id="district"
              className="input-field"
              value={filters.district}
              onChange={(event) => setDistrict(event.target.value)}
            >
              <option value="">Any district</option>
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
            <select
              id="role"
              className="input-field"
              value={filters.role}
              onChange={(event) => setRole(event.target.value)}
            >
              <option value="">Any role</option>
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="field-label mb-0">Age range</p>
              <p className="mt-1 text-sm text-brand-muted">
                Current: <span className="font-medium text-brand-text">{formatAgeRange(filters)}</span>
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {AGE_PRESETS.map((preset) => {
              const isActive =
                filters.minAge === preset.minAge && filters.maxAge === preset.maxAge;

              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setAgeRange(preset.minAge, preset.maxAge)}
                  className={isActive ? "chip-toggle chip-toggle-active" : "chip-toggle"}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-brand-canvas/70 px-4 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="field-label mb-0">Skills</p>
              <p className="mt-1 text-sm text-brand-muted">
                Optional. Pick only a few technologies you care about.
              </p>
            </div>

            {SKILL_SUGGESTIONS.length > 8 ? (
              <button
                type="button"
                onClick={() => setShowAllSkills((current) => !current)}
                className="text-sm font-medium text-brand-primary"
              >
                {showAllSkills ? "Show fewer" : "Show more"}
              </button>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {visibleSkills.map((skill) => {
              const isSelected = selectedSkills.has(skill);

              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  className={isSelected ? "chip-toggle chip-toggle-active" : "chip-toggle"}
                >
                  {skill}
                </button>
              );
            })}
          </div>
        </div>

        {activeFilterCount > 0 ? (
          <div className="soft-divider pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-brand-muted">Active filters:</span>

              {filters.district ? (
                <button
                  type="button"
                  onClick={() => setDistrict("")}
                  className="chip-toggle chip-toggle-active"
                >
                  {filters.district} x
                </button>
              ) : null}

              {filters.role ? (
                <button
                  type="button"
                  onClick={() => setRole("")}
                  className="chip-toggle chip-toggle-active"
                >
                  {filters.role} x
                </button>
              ) : null}

              {!isDefaultAgeRange(filters) ? (
                <button
                  type="button"
                  onClick={() => setAgeRange(AGE_FILTER_MIN, AGE_FILTER_MAX)}
                  className="chip-toggle chip-toggle-active"
                >
                  {formatAgeRange(filters)} x
                </button>
              ) : null}

              {filters.skills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  className="chip-toggle chip-toggle-active"
                >
                  {skill} x
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
