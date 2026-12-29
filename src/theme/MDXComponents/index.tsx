import defaults from '@theme-original/MDXComponents';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import { useState, type ReactNode, type ComponentProps } from 'react';
import { useLanguage } from '../../useLibrary';

type Scenario = {
  title: string;
  kind: 'verified' | 'simulation' | 'illustration';
  input: string;
  steps: [string, string, string?][];
  result: string;
};
function Walkthrough({ cases }: { cases: Scenario[] }) {
  const { t } = useLanguage();
  const [selected, select] = useState(0);
  const item = cases[selected];
  if (!item) throw Error('Supply at least one walkthrough case');
  const evidence = {
    verified: t('Verified output', '已核對輸出', '已验证输出'),
    simulation: t('Simulation', '模擬結果', '模拟结果'),
    illustration: t('Illustration', '示意例子', '示意示例'),
  };
  if (!Object.hasOwn(evidence, item.kind)) throw Error('Choose an evidence label for the walkthrough');
  return (
    <section className="walkthrough">
      <label>
        {t('Scenario', '情境', '场景')}{' '}
        <select value={selected} onChange={(e) => select(Number(e.target.value))}>
          {cases.map((entry, i) => (
            <option value={i} key={i}>
              {entry.title}
            </option>
          ))}
        </select>
      </label>
      <div aria-live="polite" key={selected}>
        <p>
          <strong>{t('Input', '輸入', '输入')}</strong> {item.input}
        </p>
        <ol>
          {item.steps.map(([name, value, detail], i) => (
            <li key={i}>
              <strong>{name}</strong> {value}
              {detail && (
                <details>
                  <summary>{t('Details', '詳情', '详情')}</summary>
                  {detail}
                </details>
              )}
            </li>
          ))}
        </ol>
        <p>
          <strong>{evidence[item.kind]}</strong> {item.result}
        </p>
      </div>
    </section>
  );
}
function Experiment({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  useBrokenLinks().collectAnchor('experiment');
  return (
    <section className="experiment" id="experiment" aria-label={t('Experiment', '實驗', '实验')}>
      {children}
    </section>
  );
}
function Table(props: ComponentProps<'table'>) {
  const { t } = useLanguage();
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={t('Table', '表格', '表格')}>
      <table {...props} />
    </div>
  );
}
export default { ...defaults, Walkthrough, Experiment, table: Table };
