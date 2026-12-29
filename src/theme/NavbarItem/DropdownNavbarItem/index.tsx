import NavbarItem from '@theme/NavbarItem';
import DefaultDropdown from '@theme-original/NavbarItem/DropdownNavbarItem';
import type { Props } from '@theme/NavbarItem/DropdownNavbarItem';
import { useEffect, useRef } from 'react';
import { useLanguage } from '../../../useLibrary';

export default function Dropdown(props: Props) {
  const details = useRef<HTMLDetailsElement>(null);
  const { t } = useLanguage();
  useEffect(() => {
    const close = (event: Event) => {
      if (details.current?.open && !details.current.contains(event.target as Node))
        details.current.open = false;
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
    };
  }, []);
  if (!props.items.every((item) => 'lang' in item && item.lang)) return <DefaultDropdown {...props} />;
  if (props.mobile) return null;
  return (
    <details
      className="language-switch"
      ref={details}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && details.current?.open) {
          event.stopPropagation();
          details.current.open = false;
          details.current.querySelector('summary')?.focus();
        }
      }}
    >
      <summary aria-label={t('Language', '語言', '语言')}>{props.label}</summary>
      <ul>
        {props.items.map((item, i) => (
          <NavbarItem {...item} isDropdownItem key={i} />
        ))}
      </ul>
    </details>
  );
}
