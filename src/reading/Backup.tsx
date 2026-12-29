import { useRef, useState } from 'react';
import site from '../../site.json';
import { useLanguage, useLibrary } from '../useLibrary';
import { exportLists, mergeLists, parseLists } from '../core/personal';
import { useSession } from './Session';
import { Icon } from '../ui/Icon';

export default function Backup() {
  const { t } = useLanguage();
  const { data, change, notify } = useSession();
  const { formerly } = useLibrary();
  const file = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  function download() {
    const blob = new Blob([exportLists(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = site.storage + '-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function restore(selected: File) {
    setError('');
    try {
      if (selected.size > 12 * 1024 * 1024) throw Error('File size');
      const parsed = parseLists(await selected.text(), formerly);
      change(mergeLists(parsed));
      notify(t('Backup merged', '已合併備份', '已合并备份'));
    } catch {
      setError(
        t(
          'Choose a valid version 2 JSON backup up to 12 MiB.',
          '請選擇不大於 12 MiB 的有效第 2 版 JSON 備份。',
          '请选择不超过 12 MiB 的有效第 2 版 JSON 备份。',
        ),
      );
    }
  }
  return (
    <div className="backups">
      <div className="actions">
        <button
          type="button"
          className="button"
          onClick={download}
          disabled={!data.bookmarks.length && !data.history.length}
        >
          <Icon name="download" size={17} />
          {t('Back up', '備份', '备份')}
        </button>
        <button type="button" className="button" onClick={() => file.current?.click()}>
          <Icon name="upload" size={17} />
          {t('Restore', '還原', '还原')}
        </button>
        <input
          type="file"
          accept=".json,application/json"
          hidden
          ref={file}
          onChange={(event) => {
            const selected = event.target.files?.[0];
            event.target.value = '';
            if (selected) void restore(selected);
          }}
        />
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
