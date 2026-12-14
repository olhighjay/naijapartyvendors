/**
 * Client-side Google Identity Services helpers for review sign-in.
 */

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          prompt: (
            momentListener?: (notification: {
              isNotDisplayed: () => boolean;
              isSkippedMoment: () => boolean;
              isDismissedMoment: () => boolean;
              getDismissedReason: () => string;
              getNotDisplayedReason: () => string;
            }) => void,
          ) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, string | number>,
          ) => void;
          cancel: () => void;
        };
      };
    };
  }
}

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

let scriptPromise: Promise<void> | null = null;

export function loadGoogleGisScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Sign-In is only available in the browser."));
  }
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Could not load Google Sign-In.")),
      );
      if (window.google?.accounts?.id) resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Google Sign-In."));
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/**
 * Prompt Google Sign-In and resolve with an ID token (JWT).
 * Rejects with a clear message if the user cancels or GIS is unavailable.
 */
export function requestGoogleIdToken(clientId: string): Promise<string> {
  return loadGoogleGisScript().then(
    () =>
      new Promise<string>((resolve, reject) => {
        if (!window.google?.accounts?.id) {
          reject(new Error("Reviews aren’t available right now. Please try again later."));
          return;
        }

        let settled = false;
        const finish = (fn: () => void) => {
          if (settled) return;
          settled = true;
          fn();
        };

        window.google.accounts.id.initialize({
          client_id: clientId,
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: (response) => {
            finish(() => {
              if (response.credential) resolve(response.credential);
              else {
                reject(
                  new Error("Sign in with Google to submit your review."),
                );
              }
            });
          },
        });

        window.google.accounts.id.prompt((notification) => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            finish(() =>
              reject(new Error("Sign in with Google to submit your review.")),
            );
          } else if (notification.isDismissedMoment()) {
            const reason = notification.getDismissedReason();
            if (reason === "credential_returned") return;
            finish(() =>
              reject(new Error("Sign in with Google to submit your review.")),
            );
          }
        });
      }),
  );
}
