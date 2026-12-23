"use client";

import { useMemo, useState } from "react";
import { Eye, Search, SearchX, Swords, Wrench, Zap, type LucideIcon } from "lucide-react";
import {
  categoryCounts,
  categoryMeta,
  categoryOrder,
  modules,
  type ModuleCategory,
} from "@/lib/content";

type Filter = ModuleCategory | "all";

const categoryIcons: Record<ModuleCategory, LucideIcon> = {
  movement: Zap,
  combat: Swords,
  visual: Eye,
  utility: Wrench,
};

const iconColors: Record<ModuleCategory, string> = {
  movement: "text-[#4fc3f7]",
  combat: "text-[#ff6b85]",
  visual: "text-[#9aa5ff]",
  utility: "text-[#7dd3fc]",
};

export function ModuleCatalog({ moduleCount = modules.length }: { moduleCount?: number }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return modules.filter((module) => {
      const matchesCategory = filter === "all" || module.category === filter;
      const matchesQuery =
        !needle ||
        module.name.toLowerCase().includes(needle) ||
        module.description.toLowerCase().includes(needle) ||
        categoryMeta[module.category].label.toLowerCase().includes(needle);
      return matchesCategory && matchesQuery;
    });
  }, [filter, query]);

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter modules by category">
          <button
            type="button"
            className="filter-chip"
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All <span>{moduleCount}</span>
          </button>
          {categoryOrder.map((category) => (
            <button
              key={category}
              type="button"
              className="filter-chip"
              aria-pressed={filter === category}
              onClick={() => setFilter(category)}
            >
              {categoryMeta[category].label} <span>{categoryCounts[category]}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full xl:w-72">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7f8eac]"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search modules..."
            aria-label="Search modules"
            className="module-search"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-[#7f8eac]">
          Showing <span className="text-[#4fc3f7]">{filtered.length}</span> of {moduleCount} modules
        </p>
        <p className="hidden font-mono text-[0.64rem] uppercase tracking-[0.1em] text-[#62708e] sm:block">
          All {moduleCount} modules included
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4 flex min-h-[15rem] flex-col items-center justify-center rounded-2xl border border-dashed border-[rgba(79,195,247,0.2)] bg-[rgba(8,8,25,0.5)] px-6 text-center">
          <SearchX size={28} aria-hidden="true" className="text-[#4fc3f7]" />
          <p className="mt-3 font-display text-lg font-semibold text-white">No modules found</p>
          <p className="mt-1 max-w-sm text-sm text-[#8d9bb8]">
            Nothing matches &ldquo;{query}&rdquo; in this category. Try another search or show all modules.
          </p>
          <button
            type="button"
            className="btn btn-ghost btn-sm mt-4"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="scroll-slim mt-4 grid max-h-[31rem] gap-3 overflow-y-auto pr-1 sm:max-h-[35rem] sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((module) => {
            const Icon = categoryIcons[module.category];
            const meta = categoryMeta[module.category];
            return (
              <article key={module.name} className="module-card">
                <div className="module-card-top">
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon size={15} aria-hidden="true" className={`flex-none ${iconColors[module.category]}`} />
                    <span className="module-card-name truncate">{module.name}</span>
                  </span>
                  <span className="module-card-tag">{meta.label}</span>
                </div>
                <p>{module.description}</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
