import { Icon } from '../ui/Icon';
import { useSession } from './Session';
import type { Collection } from '../core/personal';
import type { Note } from '../core/model';
import { useLanguage } from '../useLibrary';
export function Remove({ list, note }: { list: Collection; note: Note }) {
  const { discard } = useSession();
  const { t } = useLanguage();
  const label = t('Remove', '移除', '移除') + ' · ' + note.title;
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className="icon-button remove"
      onClick={(event) => {
        const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('main .remove'));
        const index = buttons.indexOf(event.currentTarget);
        discard(list, note.id);
        requestAnimationFrame(() => {
          const remaining = document.querySelectorAll<HTMLButtonElement>('main .remove');
          (
            remaining[Math.min(index, remaining.length - 1)] ??
            document.querySelector<HTMLElement>('main h1')
          )?.focus();
        });
      }}
    >
      <Icon name="close" size={17} />
    </button>
  );
}
