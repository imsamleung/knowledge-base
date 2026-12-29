import type { Props } from '@theme/MDXComponents/Pre';
import { isValidElement } from 'react';
import { useLanguage } from '../../useLibrary';

export default function Code({ children }: Props) {
  const { t } = useLanguage();
  if (!isValidElement<{ metastring?: string }>(children)) return <>{children}</>;
  const tokens = children.props.metastring?.split(/\s+/) ?? [];
  const summary = tokens.includes('implementation')
    ? t('Implementation', '實作細節', '实现细节')
    : tokens.includes('program')
      ? t('Full program', '完整程式', '完整程序')
      : tokens.includes('local')
        ? t('Run locally', '在本機重現', '在本地重现')
        : '';
  return summary ? (
    <details className="code-details">
      <summary>{summary}</summary>
      {children}
    </details>
  ) : (
    <>{children}</>
  );
}
