/**
 * Category description textarea with a live 150-character counter.
 * Works controlled (edit modal) or with a form `name` (create page).
 */
"use client";

import { useState } from "react";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { CATEGORY_DESCRIPTION_MAX_LENGTH } from "@/utils/constants";

export function CategoryDescriptionField({
  id = "description",
  name,
  value,
  defaultValue = "",
  onChange,
  disabled,
}: {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
}) {
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = isControlled ? value : uncontrolledValue;

  function update(next: string) {
    const clipped = next.slice(0, CATEGORY_DESCRIPTION_MAX_LENGTH);
    if (!isControlled) setUncontrolledValue(clipped);
    onChange?.(clipped);
  }

  return (
    <div>
      <Label htmlFor={id}>Description</Label>
      <Textarea
        id={id}
        name={name}
        rows={3}
        maxLength={CATEGORY_DESCRIPTION_MAX_LENGTH}
        value={currentValue}
        onChange={(event) => update(event.target.value)}
        disabled={disabled}
      />
      <p className="mt-1 text-right text-xs text-muted">
        {currentValue.length}/{CATEGORY_DESCRIPTION_MAX_LENGTH}
      </p>
    </div>
  );
}
