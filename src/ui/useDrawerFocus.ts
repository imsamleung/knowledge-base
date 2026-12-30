import { useEffect } from 'react';
import { ThemeClassNames } from '@docusaurus/theme-common';

const trigger = '.navbar__toggle';
const close = '.navbar-sidebar__close';

// Let Docusaurus manage its drawer and follow the state of its accessible controls.
export function useDrawerFocus() {
  useEffect(() => {
    let frame = 0;
    const moveFocus = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest(trigger + ',' + close)) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const opener = document.querySelector<HTMLButtonElement>(trigger);
        const target =
          opener?.ariaExpanded === 'true' ? document.querySelector<HTMLButtonElement>(close) : opener;
        target?.focus();
      });
    };
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || (e.key !== 'Escape' && e.key !== 'Tab')) return;
      if (
        !document.querySelector(trigger + '[aria-expanded="true"]') ||
        document.querySelector('dialog[open]')
      )
        return;
      const drawer = document.querySelector('.' + ThemeClassNames.layout.navbar.mobileSidebar.container);
      if (!drawer) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        drawer.querySelector<HTMLButtonElement>(close)?.click();
        return;
      }
      const controls = [
        ...drawer.querySelectorAll<HTMLElement>('a[href],button,select,input,summary'),
      ].filter(
        (control) =>
          control.tabIndex >= 0 &&
          !control.closest('[inert], :disabled') &&
          control.getClientRects().length,
      );
      const first = controls[0],
        last = controls.at(-1);
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('click', moveFocus, true);
    window.addEventListener('keydown', key);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('click', moveFocus, true);
      window.removeEventListener('keydown', key);
    };
  }, []);
}
