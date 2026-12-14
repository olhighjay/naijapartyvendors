/**
 * Vendor description field using the same rich text editor as registration.
 * Syncs HTML into a hidden input so native form actions still submit it.
 *
 * Uses a ref for the hidden field instead of React state on every keystroke —
 * controlled Jodit updates inside the admin overflow pane cause scroll jumps.
 */
"use client";

import { useRef } from "react";
import { RichTextEditor } from "@/components/ui/RichTextEditor";

export function VendorDescriptionField({
  id = "description",
  name = "description",
  defaultValue = "",
}: {
  id?: string;
  name?: string;
  defaultValue?: string;
}) {
  const hiddenRef = useRef<HTMLInputElement>(null);
  const initialValue = useRef(defaultValue);

  return (
    <>
      <input
        ref={hiddenRef}
        type="hidden"
        name={name}
        defaultValue={defaultValue}
      />
      <RichTextEditor
        id={id}
        value={initialValue.current}
        onChange={(html) => {
          if (hiddenRef.current) hiddenRef.current.value = html;
        }}
        placeholder="Describe this vendor’s services, style, and what clients can expect"
      />
    </>
  );
}
