import { useEffect } from 'react';
import Sidebar from '@theme-original/Navbar/MobileSidebar';
import { useNavbarMobileSidebar } from '@docusaurus/theme-common/internal';

export default function MobileNavigation() {
  const { shown, toggle } = useNavbarMobileSidebar();
  useEffect(() => {
    if (!shown) return;
    const drawer = document.querySelector<HTMLElement>('.navbar-sidebar');
    const opener = document.querySelector<HTMLElement>('.navbar__toggle');
    const frame = requestAnimationFrame(() =>
      drawer?.querySelector<HTMLButtonElement>('.navbar-sidebar__close')?.focus(),
    );
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        toggle();
        requestAnimationFrame(() => opener?.focus());
        return;
      }
      if (e.key !== 'Tab' || !drawer) return;
      const controls = [
        ...drawer.querySelectorAll<HTMLElement>('a[href],button,select,input,summary'),
      ].filter((control) => {
        const r = control.getBoundingClientRect();
        return (
          control.tabIndex >= 0 &&
          !control.hasAttribute('disabled') &&
          r.width &&
          r.right > 0 &&
          r.left < drawer.getBoundingClientRect().right
        );
      });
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
    window.addEventListener('keydown', key);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', key);
    };
  }, [shown, toggle]);
  return <Sidebar />;
}
