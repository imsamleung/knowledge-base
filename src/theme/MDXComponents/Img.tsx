import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Props } from '@theme/MDXComponents/Img';
import DefaultImage from '@theme-original/MDXComponents/Img';
import { useLanguage } from '../../useLibrary';
import { Icon } from '../../ui/Icon';

type Lane = 'read' | 'write';

// Keep the SVG in image context, including when an optional path is emphasized.
function usePaths(source: string) {
  const [paths, setPaths] = useState<Record<Lane, string>>();
  useEffect(() => {
    const controller = new AbortController();
    const temporary: string[] = [];
    const generate = async () => {
      const url = new URL(source, location.href);
      if (url.origin !== location.origin && !source.startsWith('data:image/svg+xml')) return;
      const response = await fetch(url, { signal: controller.signal, redirect: 'error' });
      if (!response.ok) return;
      const svg = await response.text();
      if (controller.signal.aborted || !svg.includes('data-lane')) return;
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      if (
        doc.documentElement.localName !== 'svg' ||
        !doc.querySelector('[data-lane="read"]') ||
        !doc.querySelector('[data-lane="write"]')
      )
        return;
      function highlight(selected: Lane) {
        const copy = doc.documentElement.cloneNode(true) as SVGSVGElement;
        for (const node of copy.querySelectorAll<SVGElement>('[data-lane="read"],[data-lane="write"]')) {
          if (node.getAttribute('data-lane') !== selected) node.style.opacity = '0.18';
        }
        const image = new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' });
        const object = URL.createObjectURL(image);
        temporary.push(object);
        return object;
      }
      setPaths({ read: highlight('read'), write: highlight('write') });
    };
    void generate().catch(() => {
      /* Keep the original diagram usable even if inspection is unavailable. */
    });
    return () => {
      controller.abort();
      temporary.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [source]);
  return paths;
}

function Viewer({ source, label, done }: { source: string; label: string; done: () => void }) {
  const ui = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [percent, setPercent] = useState(100);
  const paths = usePaths(source);
  const [lane, setLane] = useState<'all' | Lane>('all');
  const choices = {
    all: ui.t('All paths', '全部路徑', '全部路径'),
    read: ui.t('Read', '讀取', '读取'),
    write: ui.t('Write', '寫入', '写入'),
  };
  const zoom = (amount: number) => setPercent((v) => Math.max(100, Math.min(500, v + amount)));
  const resetLabel = ui.t('Reset zoom', '重設縮放', '重置缩放');
  function resetZoom() {
    setPercent(100);
    area.current?.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  }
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
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === '+' || event.key === '=') zoom(25);
        else if (event.key === '-') zoom(-25);
        else if (event.key === '0') resetZoom();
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
        <button
          className="button"
          onClick={resetZoom}
          title={resetLabel}
          aria-label={resetLabel + ' · ' + percent + '%'}
        >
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
      {paths && (
        <div
          className="diagram-paths"
          role="group"
          aria-label={ui.t('Highlight a path', '突顯路徑', '突出显示路径')}
        >
          {(['all', 'read', 'write'] as const).map((choice) => (
            <button
              type="button"
              key={choice}
              className="button"
              aria-pressed={choice === lane}
              onClick={() => setLane(choice)}
            >
              {choices[choice]}
            </button>
          ))}
        </div>
      )}
      <div className="diagram-stage" ref={area} tabIndex={0}>
        <img
          alt={label}
          src={paths && lane !== 'all' ? paths[lane] : source}
          style={{ width: percent + '%' }}
        />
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
  const enlarge = t('Enlarge diagram', '放大圖表', '放大图表');
  return (
    <>
      <button
        className="diagram-open"
        type="button"
        aria-label={enlarge + ' · ' + props.alt}
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        <DefaultImage {...props} />
        <span>
          <Icon name="zoom" />
          {enlarge}
        </span>
      </button>
      {open && <Viewer source={props.src} label={props.alt} done={() => setOpen(false)} />}
    </>
  );
}
