declare global {
  interface Window {
    __seftlabBootGuardInstalled?: boolean;
    __seftlabStopExtGuard?: () => void;
    __seftlabCleanExtAttrs?: () => void;
  }
}

const EXACT_ATTRS = [
  'bis_skin_checked',
  'bis_register',
  'bis_size',
  'bis_id',
] as const;
const ATTR_SELECTOR =
  '[bis_skin_checked],[bis_register],[bis_size],[bis_id]';
const MAX_REMOVALS = 12000;

function extractRejectionInfo(reason: unknown): { stack: string; message: string } {
  if (reason && typeof reason === 'object') {
    const maybeErr = reason as { stack?: unknown; message?: unknown };
    return {
      stack: typeof maybeErr.stack === 'string' ? maybeErr.stack : '',
      message:
        typeof maybeErr.message === 'string'
          ? maybeErr.message
          : String(reason),
    };
  }
  return {
    stack: '',
    message: typeof reason === 'string' ? reason : String(reason ?? ''),
  };
}

try {
  if (typeof window !== 'undefined' && !window.__seftlabBootGuardInstalled) {
    window.__seftlabBootGuardInstalled = true;

    window.addEventListener(
      'error',
      (event: ErrorEvent) => {
        const filename = event?.filename || '';
        const message = event?.message || '';
        if (
          filename.startsWith('chrome-extension://') ||
          message.includes('Cannot set property fetch of #<Window>')
        ) {
          event.stopImmediatePropagation();
          event.preventDefault();
        }
      },
      true
    );

    window.addEventListener(
      'unhandledrejection',
      (event: PromiseRejectionEvent) => {
        const { stack, message } = extractRejectionInfo(event?.reason);
        if (
          stack.includes('chrome-extension://') ||
          message.includes('Cannot set property fetch of #<Window>')
        ) {
          event.stopImmediatePropagation();
          event.preventDefault();
        }
      },
      true
    );

    try {
      const host = window.location?.hostname;
      if (
        (host === 'localhost' || host === '127.0.0.1') &&
        typeof caches !== 'undefined' &&
        typeof caches.keys === 'function'
      ) {
        const LEGACY_CACHE_NAMES = new Set([
          'cross-origin',
          'apis',
          'pages',
          'pages-rsc',
          'pages-rsc-prefetch',
          'others',
          'next-static-js-assets',
          'static-image-assets',
          'static-data-assets',
        ]);
        caches
          .keys()
          .then((keys) => {
            for (const key of keys) {
              if (key.startsWith('serwist-') || LEGACY_CACHE_NAMES.has(key)) {
                caches.delete(key).catch(() => {});
              }
            }
          })
          .catch(() => {});
      }
    } catch {
      // ignore service worker cleanup errors
    }

    if (typeof document !== 'undefined' && document.documentElement) {
      let removals = 0;
      let stopped = false;
      let observer: MutationObserver | null = null;
      let safetyTimer: number | null = null;

      const stopGuard = () => {
        if (stopped) return;
        stopped = true;
        if (observer) {
          try {
            observer.disconnect();
          } catch {
            // ignore observer disconnect error
          }
          observer = null;
        }
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        try {
          document.removeEventListener('DOMContentLoaded', onDomReady);
        } catch {
          // ignore listener cleanup error
        }
      };

      const cleanElement = (node: Node | null) => {
        if (!node || node.nodeType !== 1 || stopped) return;
        const el = node as Element;
        for (const attrName of EXACT_ATTRS) {
          if (el.hasAttribute(attrName)) {
            el.removeAttribute(attrName);
            removals += 1;
          }
        }
        const attrs = el.attributes;
        if (attrs && attrs.length) {
          for (let j = attrs.length - 1; j >= 0; j -= 1) {
            const name = attrs[j]?.name;
            if (name && name.startsWith('__processed_')) {
              el.removeAttribute(name);
              removals += 1;
            }
          }
        }
        if (removals >= MAX_REMOVALS) {
          stopGuard();
        }
      };

      const cleanSubtree = (node: Node | null) => {
        if (!node || node.nodeType !== 1 || stopped) return;
        const root = node as Element;
        cleanElement(root);
        if (typeof root.querySelectorAll === 'function' && !stopped) {
          const hits = root.querySelectorAll(ATTR_SELECTOR);
          for (let i = 0; i < hits.length && !stopped; i += 1) {
            cleanElement(hits[i]);
          }
        }
      };

      function onDomReady() {
        cleanSubtree(document.documentElement);
      }

      cleanSubtree(document.documentElement);
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', onDomReady);
      }

      if (typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver((mutations) => {
          if (stopped) return;
          for (let i = 0; i < mutations.length && !stopped; i += 1) {
            const m = mutations[i];
            if (m.type === 'attributes') {
              cleanElement(m.target);
            } else if (m.type === 'childList' && m.addedNodes) {
              for (let k = 0; k < m.addedNodes.length && !stopped; k += 1) {
                cleanSubtree(m.addedNodes[k]);
              }
            }
          }
        });
        observer.observe(document.documentElement, {
          attributes: true,
          childList: true,
          subtree: true,
          attributeFilter: [...EXACT_ATTRS],
        });
      }

      safetyTimer = window.setTimeout(stopGuard, 8000);
      window.__seftlabStopExtGuard = stopGuard;
      window.__seftlabCleanExtAttrs = () => cleanSubtree(document.documentElement);
    }
  }
} catch {
  // never block client initialization from instrumentation guard
}

export {};
