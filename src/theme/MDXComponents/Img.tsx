import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Props } from '@theme/MDXComponents/Img';
import DefaultImage from '@theme-original/MDXComponents/Img';
import { useLanguage } from '../../useLibrary';
import { Icon } from '../../ui/Icon';

function Viewer({ source, label, done }: { source: string; label: string; done: () => void }) {
  const ui = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [percent, setPercent] = useState(100);
  const zoom = (amount: number) => setPercent((v) => Math.max(100, Math.min(500, v + amount)));
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return createPortal(
    <dialog
      className="diagram-view"
      ref={dialog}
      aria-label={label}
      onClose={done}
      onKeyDown={(event) => {
        if (event.key === '+' || event.key === '=') zoom(25);
        else if (event.key === '-') zoom(-25);
        else if (event.key === '0') setPercent(100);
        else if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
          event.preventDefault();
          area.current?.scrollBy({
            left: event.key === 'ArrowLeft' ? -60 : event.key === 'ArrowRight' ? 60 : 0,
            top: event.key === 'ArrowUp' ? -60 : event.key === 'ArrowDown' ? 60 : 0,
          });
        }
      }}
    >
      <div className="viewer-tools">
        <button
          className="icon-button"
          onClick={() => zoom(-25)}
          disabled={percent === 100}
          aria-label={ui.t('Zoom out', '縮小', '缩小')}
        >
          −
        </button>
        <button className="button" onClick={() => setPercent(100)} title={ui.reset}>
          {percent}%
        </button>
        <button
          className="icon-button"
          onClick={() => zoom(25)}
          disabled={percent === 500}
          aria-label={ui.t('Zoom in', '放大', '放大')}
        >
          +
        </button>
        <a
          className="icon-button"
          href={source}
          download
          aria-label={ui.t('Download diagram', '下載圖表', '下载图表')}
        >
          <Icon name="download" />
        </a>
        <button className="icon-button" aria-label={ui.close} onClick={() => dialog.current?.close()}>
          <Icon name="close" />
        </button>
      </div>
      <div className="diagram-stage" ref={area} tabIndex={0}>
        <img alt={label} src={source} style={{ width: percent + '%' }} />
      </div>
    </dialog>,
    document.body,
  );
}
export default function Illustration(props: Props) {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  if (
    !props.src ||
    !props.alt ||
    !(/\.svg(?:[?#].*)?$/i.test(props.src) || props.src.startsWith('data:image/svg'))
  )
    return <DefaultImage {...props} />;
  return (
    <>
      <button
        className="diagram-open"
        type="button"
        aria-label={t('Enlarge diagram', '放大圖表', '放大图表') + ' · ' + props.alt}
        onClick={() => setOpen(true)}
      >
        <DefaultImage {...props} />
        <span>
          <Icon name="zoom" />
        </span>
      </button>
      {open && <Viewer source={props.src} label={props.alt} done={() => setOpen(false)} />}
    </>
  );
}
