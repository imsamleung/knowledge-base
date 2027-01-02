import { useState } from 'react';
import { useLanguage } from '../../useLibrary';
import { Figure, Reading } from './Figure';
import styles from './figures.module.css';

function Commit({
  x,
  y = 44,
  name,
  tone,
}: {
  x: number;
  y?: number;
  name: string;
  tone: 'iris' | 'mint' | 'gold';
}) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} color={'var(--' + tone + ')'}>
      <circle r="18" fill="var(--surface-sidebar)" stroke="currentColor" strokeWidth="2.4" />
      <circle r="15" fill="currentColor" opacity=".13" />
      <text y="6.5" fill="currentColor" fontSize="19" fontWeight="700" textAnchor="middle">
        {name}
      </text>
    </g>
  );
}

export default function Merge() {
  const { t } = useLanguage();
  const [step, select] = useState(0);
  const cases = [
    {
      title: 'Squash',
      result: 'A → D → S',
      description: t(
        'S combines both edits in a single commit on top of D. A revert can undo this PR in one step. You lose the separate B and C identities on main.',
        'S 將兩項修改合成一個提交，接在 D 之後。一次就能復原整個 PR。主分支不會保留 B 和 C 兩個獨立提交。',
        'S 将两项修改合成一个提交，接在 D 之后。一次就能回退整个 PR。主分支不会保留 B 和 C 两个独立提交。',
      ),
      alt: t(
        'S has one parent, D. The original B and C stay on the side branch.',
        'S 只有一個父提交 D。原來的 B 和 C 留在旁支。',
        'S 只有一个父提交 D。原来的 B 和 C 留在旁支。',
      ),
    },
    {
      title: 'Merge',
      result: 'A → D → M',
      description: t(
        'M has two parents, D and C. The line above follows the first parent. Following C also reaches the original B and C commits, with their original IDs.',
        'M 有兩個父提交 D 和 C。上方列出沿第一個父提交回溯的主線。沿 C 回溯，仍可找到 B 和 C 的原有提交識別碼。',
        'M 有两个父提交 D 和 C。上方列出沿第一个父提交回溯的主线。沿 C 回溯，仍能找到 B 和 C 的原始提交标识符。',
      ),
      alt: t(
        'Both D on main and C on the fix branch lead into the merge commit M.',
        '主分支的 D 及修正分支的 C 一同接到合併提交 M。',
        '主分支的 D 和修复分支的 C 一起接到合并提交 M。',
      ),
    },
    {
      title: 'Rebase',
      result: 'A → D → B′ → C′',
      description: t(
        'GitHub replays each change after D. B′ and C′ keep the edits separate and get new IDs. Either change can be inspected individually.',
        'GitHub 在 D 之後逐項重播修改。B′ 和 C′ 仍可分開查閱，但各自取得新的提交識別碼。',
        'GitHub 在 D 之后逐项重放修改。B′ 和 C′ 仍可单独查看，但各自获得新的提交标识符。',
      ),
      alt: t(
        'The two changes reappear on main as B prime and C prime after D.',
        'D 之後有兩個新提交 B′ 和 C′，分別來自 B 和 C。',
        'D 之后有两个新提交 B′ 和 C′，分别来自 B 和 C。',
      ),
    },
  ];
  const current = cases[step];
  return (
    <Figure
      label={t(
        'One pull request, three histories',
        '同一個 PR，三種提交歷史',
        '同一个 PR，三种提交历史',
      )}
      choices={cases.map((c) => c.title)}
      selected={step}
      choose={select}
    >
      <div className={styles.railway}>
        <svg role="img" aria-label={current.alt} viewBox="0 0 498 158">
          <title>{current.title}</title>
          <desc>{current.alt}</desc>
          <g
            fill="var(--text-body)"
            fontFamily="var(--ifm-font-family-monospace)"
            fontSize="17"
            fontWeight="600"
          >
            <text x="3" y="50">
              main
            </text>
            <text x="3" y="132">
              fix
            </text>
          </g>
          <g fill="none" strokeWidth="3" strokeLinecap="round">
            <path d="M82 44H226" stroke="var(--iris)" />
            <path d="M82 44C122 44 98 126 157 126H313" stroke="var(--gold)" />
            <path d="M226 44H466" stroke="var(--mint)" />
            {step === 1 && <path d="M313 126H353C412 126 391 44 466 44" stroke="var(--mint)" />}
          </g>
          <Commit x={82} name="A" tone="iris" />
          <Commit x={226} name="D" tone="iris" />
          <Commit x={157} y={126} name="B" tone="gold" />
          <Commit x={313} y={126} name="C" tone="gold" />
          {step === 2 && <Commit x={346} name="B′" tone="mint" />}
          <Commit x={466} name={['S', 'M', 'C′'][step]} tone="mint" />
        </svg>
        <div className={styles.legend}>
          <span>{t('Existing main', '原有主分支', '原主分支')}</span>
          <span>{t('Original PR', '原有 PR', '原 PR')}</span>
          <span>{t('New on main', '新建提交', '新建提交')}</span>
        </div>
      </div>
      <Reading headline={'main   ' + current.result}>{current.description}</Reading>
    </Figure>
  );
}
