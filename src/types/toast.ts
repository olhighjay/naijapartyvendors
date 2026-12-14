/**
 * Types for the global toast notification system (Zustand + ToastViewport).
 */

/** Visual style of a toast */
export type ToastTone = "success" | "error" | "info";

/**
 * One toast currently on screen (or about to be).
 *
 * @property id      - Unique key (for React list + dismiss)
 * @property message - Text shown to the user
 * @property tone    - Colors / meaning
 */
export type ToastMessage = {
  id: string;
  message: string;
  tone: ToastTone;
};
