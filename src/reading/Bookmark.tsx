import { useSession } from './Session';
import { useLanguage } from '../useLibrary';
import { setBookmark } from '../core/personal';
import { Icon } from '../ui/Icon';
import type { Note } from '../core/model';

export function Bookmark({ note }: { note: Note }) {
  const { data, change, discard, notify } = useSession();
  const { t } = useLanguage();
  const saved = data.bookmarks.includes(note.id);
  const label = saved
    ? t('Remove bookmark', '移除收藏', '移除收藏')
    : t('Bookmark', '加入收藏', '加入收藏');
  return (
    <button
      type="button"
      className="icon-button bookmark"
      aria-pressed={saved}
      aria-label={label + ' · ' + note.title}
      title={label}
      onClick={() => {
        if (saved) discard('bookmarks', note.id);
        else {
          change(setBookmark(note.id, true));
          notify(t('Bookmarked', '已加入收藏', '已加入收藏'));
        }
      }}
    >
      <Icon name="bookmark" solid={saved} />
    </button>
  );
}
