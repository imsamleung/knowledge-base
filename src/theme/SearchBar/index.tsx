import { useEffect, useRef, useState } from 'react';
import { useLocation } from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { Find } from '../../search/Find';
import { Icon } from '../../ui/Icon';
import { useLanguage } from '../../useLibrary';

export default function SearchBar() {
  const dialog = useRef<HTMLDialogElement>(null);
  const ui = useLanguage();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const home = useBaseUrl('/');
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);
  useEffect(() => {
    const hotkey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.shiftKey ||
        document.querySelector('dialog[open]')
      )
        return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
        return;
      }
      if (
        event.key !== '/' ||
        event.metaKey ||
        event.ctrlKey ||
        (event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]')
      )
        return;
      event.preventDefault();
      const search = document.querySelector<HTMLInputElement>('[data-personal-filter],#search');
      const drawer = document.querySelector('.navbar__toggle[aria-expanded="true"]');
      const bar = document.querySelector('.navbar')?.getBoundingClientRect().bottom ?? 0;
      if (!drawer && search && search.getBoundingClientRect().bottom > bar) search.focus();
      else setOpen(true);
    };
    window.addEventListener('keydown', hotkey);
    return () => window.removeEventListener('keydown', hotkey);
  }, []);
  useEffect(() => {
    if (open && dialog.current) {
      dialog.current.showModal();
      dialog.current.querySelector('input')?.focus();
    }
  }, [open]);
  const close = () => {
    dialog.current?.close();
    setOpen(false);
  };
  return (
    <>
      <button
        className={'nav-search' + (home === pathname ? ' compact' : '')}
        aria-haspopup="dialog"
        type="button"
        aria-label={ui.search}
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        <Icon name="search" size={20} />
        <span>{ui.search}</span>
        <kbd>⌘ K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label={ui.search}
        className="search-window"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.currentTarget === event.target) close();
        }}
      >
        {open && <Find close={close} />}
      </dialog>
    </>
  );
}
