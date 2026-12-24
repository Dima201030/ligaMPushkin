"use client";

import { useId, useState } from "react";
import { publicCategoryName } from "@/lib/domain";
import type { Category, CategorySlug } from "@/lib/types";

export function publicLevelLabel(category: Category) {
  return `${publicCategoryName(category.slug)} — ${category.note}`;
}

export function PublicLevelSelect({
  id,
  name,
  categories,
  value,
  onChange,
}: {
  id?: string;
  name?: string;
  categories: Category[];
  value: string;
  onChange: (slug: CategorySlug) => void;
}) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const [open, setOpen] = useState(false);
  const selected = categories.find((category) => category.slug === value) ?? categories[0];
  const label = selected ? publicLevelLabel(selected) : "";

  return (
    <div className="level-select">
      {name ? <input type="hidden" name={name} value={selected?.slug ?? value} /> : null}
      <button
        type="button"
        id={selectId}
        className="level-select-value"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {label}
      </button>
      {open ? (
        <ul className="level-select-list" role="listbox" aria-labelledby={selectId}>
          {categories.map((category) => {
            const optionLabel = publicLevelLabel(category);
            const active = category.slug === selected?.slug;
            return (
              <li key={category.slug} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={active ? "is-active" : undefined}
                  onClick={() => {
                    onChange(category.slug);
                    setOpen(false);
                  }}
                >
                  {optionLabel}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
