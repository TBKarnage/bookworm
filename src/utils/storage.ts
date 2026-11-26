export function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function safeRemoveItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors in sandboxed frames
  }
}

export function encodeSaveCode(data: unknown): string {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `BW1:${btoa(binary)}`;
}

export function decodeSaveCode<T>(code: string): T | null {
  try {
    const trimmed = code.trim();
    const raw = trimmed.startsWith('BW1:') ? trimmed.slice(4) : trimmed;
    const binary = atob(raw);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export function navigateToHub(): void {
  const hubOrigin = 'https://games.burks.pro';
  try {
    const { hostname, origin } = window.location;
    const isOnHub = hostname === 'games.burks.pro';
    let cameFromHubRoot = false;
    if (document.referrer) {
      try {
        const ref = new URL(document.referrer);
        cameFromHubRoot =
          ref.origin === origin && (ref.pathname === '/' || ref.pathname === '/index.html');
      } catch {
        cameFromHubRoot = false;
      }
    }

    const performNav = () => {
      if (isOnHub && cameFromHubRoot && window.history.length > 1) {
        window.history.back();
      } else if (isOnHub) {
        window.location.assign('/');
      } else {
        window.location.assign(`${hubOrigin}/`);
      }
    };

    const docWithTransition = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (typeof docWithTransition.startViewTransition === 'function') {
      docWithTransition.startViewTransition(performNav);
    } else {
      performNav();
    }
  } catch {
    window.location.href = 'https://games.burks.pro/';
  }
}
