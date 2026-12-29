import { useEffect, useState } from 'react';
import { useLanguage } from '../../useLibrary';
import { Icon } from '../../ui/Icon';

export default function BackToTop() {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const check = () => setVisible(window.scrollY > Math.min(window.innerHeight * 0.6, 420));
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);
  const label = t('Back to top', '回到頁首', '返回顶部');
  if (!visible) return null;
  return (
    <button
      className="icon-button to-top"
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        const heading = document.querySelector<HTMLElement>('main h1');
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
        window.scrollTo({
          top: 0,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }}
    >
      <Icon name="up" />
    </button>
  );
}
