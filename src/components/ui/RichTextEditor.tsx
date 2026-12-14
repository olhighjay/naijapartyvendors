"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef } from "react";
import "jodit/es2021/jodit.min.css";

/** Toolbar + editor — keep loading shell the same to avoid layout jump. */
const EDITOR_SHELL_MIN_HEIGHT_PX = 328;

const JoditEditor = dynamic(() => import("jodit-react"), {
  ssr: false,
  loading: () => (
    <div
      className="animate-pulse rounded-lg border border-border bg-admin-bg/40"
      style={{ minHeight: EDITOR_SHELL_MIN_HEIGHT_PX }}
    />
  ),
});

type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  invalid?: boolean;
  id?: string;
};

const TOOLBAR = [
  "bold",
  "italic",
  "underline",
  "strikethrough",
  "|",
  "ul",
  "ol",
  "|",
  "fontsize",
  "brush",
  "paragraph",
  "|",
  "left",
  "center",
  "right",
  "|",
  "eraser",
  "undo",
  "redo",
] as const;

function findScrollParent(node: HTMLElement | null): HTMLElement | null {
  let current = node?.parentElement ?? null;
  while (current) {
    const { overflowY } = getComputedStyle(current);
    if (overflowY === "auto" || overflowY === "scroll") return current;
    current = current.parentElement;
  }
  return null;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "write a short description about your business",
  invalid,
  id,
}: RichTextEditorProps) {
  const editorRef = useRef(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const latestValue = useRef(value);
  latestValue.current = value;

  const config = useMemo(
    () => ({
      readonly: false,
      placeholder,
      height: 280,
      toolbarAdaptive: true,
      toolbarSticky: false,
      autofocus: false,
      showCharsCounter: false,
      showWordsCounter: false,
      showXPathInStatusbar: false,
      statusbar: false,
      addNewLine: false,
      askBeforePasteHTML: false,
      askBeforePasteFromWord: false,
      defaultActionOnPaste: "insert_clear_html" as const,
      buttons: [...TOOLBAR],
      buttonsMD: [...TOOLBAR],
      buttonsSM: [
        "bold",
        "italic",
        "underline",
        "ul",
        "ol",
        "brush",
        "left",
        "center",
        "undo",
        "redo",
      ],
      buttonsXS: ["bold", "italic", "underline", "ul", "ol", "undo", "redo"],
      removeButtons: [
        "link",
        "image",
        "file",
        "video",
        "table",
        "source",
        "fullsize",
        "print",
        "about",
        "classSpan",
        "speechRecognize",
        "ai-commands",
        "ai-assistant",
        "font",
      ],
      controls: {
        fontsize: {
          list: ["12", "14", "16", "18", "20", "24", "28", "32"],
        },
      },
      style: {
        font: "14px var(--font-body), system-ui, sans-serif",
      },
    }),
    [placeholder],
  );

  // Jodit focus calls scrollIntoView inside the nested admin overflow pane and
  // yanks the page. Snapshot scroll on pointerdown (before focus), then hold it.
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const scrollParent = findScrollParent(shell);
    if (!scrollParent) return;

    let lockedTop: number | null = null;
    let unlockTimer = 0;
    let rafId = 0;

    const stopHold = () => {
      lockedTop = null;
      window.clearTimeout(unlockTimer);
      cancelAnimationFrame(rafId);
    };

    const holdFrame = () => {
      if (lockedTop === null) return;
      if (scrollParent.scrollTop !== lockedTop) {
        scrollParent.scrollTop = lockedTop;
      }
      rafId = requestAnimationFrame(holdFrame);
    };

    const startHold = (top: number) => {
      lockedTop = top;
      window.clearTimeout(unlockTimer);
      cancelAnimationFrame(rafId);
      holdFrame();
      unlockTimer = window.setTimeout(stopHold, 200);
    };

    const onPointerDown = () => {
      startHold(scrollParent.scrollTop);
    };

    const onFocusIn = () => {
      // If focus arrived without pointer (e.g. init), freeze current position.
      if (lockedTop === null) startHold(scrollParent.scrollTop);
    };

    shell.addEventListener("pointerdown", onPointerDown, true);
    shell.addEventListener("focusin", onFocusIn);
    return () => {
      shell.removeEventListener("pointerdown", onPointerDown, true);
      shell.removeEventListener("focusin", onFocusIn);
      stopHold();
    };
  }, []);

  return (
    <div
      ref={shellRef}
      id={id}
      className={`jodit-shell overflow-hidden rounded-lg [overflow-anchor:none] ${
        invalid ? "jodit-shell--invalid" : ""
      }`}
      style={{ minHeight: EDITOR_SHELL_MIN_HEIGHT_PX }}
    >
      <JoditEditor
        ref={editorRef}
        value={latestValue.current}
        config={config}
        onBlur={(next) => onChange(next)}
        onChange={(next) => onChange(next)}
      />
    </div>
  );
}
