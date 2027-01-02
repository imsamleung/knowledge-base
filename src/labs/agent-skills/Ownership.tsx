import Link from '@docusaurus/Link';
import { useState } from 'react';
import { useLanguage } from '../../useLibrary';
import { Figure, Reading } from './Figure';
import styles from './figures.module.css';

function Repository({ kind }: { kind: 'catalog' | 'package' | 'private' }) {
  return (
    <svg
      viewBox="0 0 112 88"
      className={styles.symbol}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {kind === 'catalog' && (
        <>
          <path fill="currentColor" opacity=".14" d="M10 49 82 31 103 60 34 81Z" stroke="none" />
          {[0, 1, 2].map((n) => (
            <g key={n} transform={'translate(' + n * 6 + ' ' + (8 - n * 6) + ')'}>
              <rect x="13" y="23" width="73" height="45" rx="6" fill="var(--surface-sidebar)" />
              <rect
                x="13"
                y="23"
                width="73"
                height="45"
                rx="6"
                stroke="none"
                fill="currentColor"
                opacity=".12"
              />
            </g>
          ))}
          <rect x="35" y="29" width="16" height="16" rx="2" fill="currentColor" stroke="none" />
          <path d="M59 32h28M59 41h17M35 54h40" strokeWidth="3" />
          <path d="m84 50 11 4v22l-6-4-6 4V54Z" fill="currentColor" />
        </>
      )}
      {kind === 'package' && (
        <>
          <path d="M16 55 56 36 96 55 56 75Z" fill="currentColor" opacity=".2" />
          <path d="m16 54 40 20 40-20v8L56 82 16 62Z" fill="var(--surface-sidebar)" />
          <path d="M16 42 56 23 96 42 56 62Z" fill="var(--surface-sidebar)" />
          <path d="m16 42 40 20 40-20v8L56 70 16 50Z" fill="currentColor" opacity=".75" />
          <path d="m16 27 40 20 40-20v9L56 56 16 36Z" fill="var(--surface-sidebar)" />
          <path d="M16 27 56 7 96 27 56 47Z" fill="currentColor" />
          <path
            d="m50 20-12 6 12 6m13-10 11 6-11 6m-2-17-9 20"
            stroke="var(--surface-sidebar)"
            strokeWidth="3.5"
          />
        </>
      )}
      {kind === 'private' && (
        <>
          <path d="M16 63V22q0-6 6-6h23l9 9h33q6 0 6 6v32Z" fill="currentColor" opacity=".35" />
          <path d="M25 44V12h52l9 9v28" fill="var(--surface-sidebar)" />
          <path d="M77 12v9h9M35 23h26M35 30h18" strokeWidth="2.5" />
          <path d="M13 37h86l-6 32q-1 5-6 5H25q-5 0-6-5Z" fill="var(--surface-sidebar)" />
          <path
            d="M13 37h86l-6 32q-1 5-6 5H25q-5 0-6-5Z"
            fill="currentColor"
            stroke="none"
            opacity=".18"
          />
          <rect x="43" y="51" width="26" height="19" rx="4" fill="currentColor" />
          <path d="M49 51v-4a7 7 0 0 1 14 0v4" strokeWidth="3" />
          <path d="M56 59v4" stroke="var(--surface-sidebar)" strokeWidth="3" />
        </>
      )}
    </svg>
  );
}

export default function Ownership() {
  const { t } = useLanguage();
  const [selected, choose] = useState(0);
  const scenarios = [
    {
      choice: t('Wrong role', '誇大貢獻', '夸大贡献'),
      owner: 'package',
      href: '/docs/agent-skills/management/skill-design/#tests',
      more: t('Check the acceptance cases', '查看技能驗收例子', '查看技能验收示例'),
      title: t('Fix the rule in the skill package', '修改技能套件的歸屬規則', '修改技能包的归属规则'),
      detail: t(
        'Two clean installs turn “helped at one event” into “led all three”. Reproduce with invented data, fix the rule and test the packaged skill.',
        '兩個全新工作區都把「協助一場」寫成「帶領三場」。用虛構資料重現問題，修正規則後測試封裝好的技能。',
        '两个全新工作区都把“协助一场”写成“带领三场”。用虚构数据复现问题，修正规则后测试打包好的技能。',
      ),
    },
    {
      choice: t('Wrong date', '日期有誤', '日期有误'),
      owner: 'private',
      href: '/docs/agent-skills/management/repositories/#ownership',
      more: t('See where each file belongs', '查閱檔案分工', '查看文件分工'),
      title: t('Correct one private record', '只更正該份私人紀錄', '只更正那份私人记录'),
      detail: t(
        'The source note says May, but the event was in June. Correct it and regenerate the draft. Nothing needs publishing.',
        '原始筆記把六月的活動誤記為五月。更正後重新產生草稿，毋須發佈套件或公開這段經歷。',
        '原始笔记把六月的活动误记为五月。更正后重新生成草稿，无需发布技能包或公开这段经历。',
      ),
    },
    {
      choice: t('Old version', '目錄過時', '目录过期'),
      owner: 'catalog',
      href: '/docs/agent-skills/git/trace-version/#result',
      more: t('Simulate the version change', '試試版本模擬', '试试版本模拟'),
      title: t('Review the catalog pin', '核對目錄鎖定的提交', '核对目录锁定的提交'),
      detail: t(
        'A clean install through the catalog still selects 0.2.0. Test 0.2.1, then update the version and commit together. Existing copies need a separate update.',
        '經目錄全新安裝仍取得 0.2.0。測試 0.2.1 後，一併更新目錄的版本號與提交識別碼。已安裝的副本要另行更新。',
        '从目录全新安装仍得到 0.2.0。测试 0.2.1 后，一起更新目录的版本号和提交标识符。已安装的副本要另行更新。',
      ),
    },
  ];
  const active = scenarios[selected];
  const nodes = [
    {
      kind: 'catalog',
      name: 'agent-skills',
      title: t('Catalog', '公開目錄', '公开目录'),
      action: t('selects', '選版', '选版'),
    },
    {
      kind: 'package',
      name: 'career-vault-skills',
      title: t('Skill package', '共用技能套件', '共享技能包'),
      action: t('install', '安裝', '安装'),
    },
    { kind: 'private', name: 'career-vault', title: t('Private workspace', '私人工作區', '私人工作区') },
  ] as const;
  return (
    <Figure
      label={t('Where does the fix belong?', '應該在哪裏修正？', '应该在哪里修正？')}
      choices={scenarios.map((s) => s.choice)}
      selected={selected}
      choose={choose}
    >
      <div className={styles.route}>
        {nodes.map((node) => (
          <div
            key={node.kind}
            className={styles.place}
            data-kind={node.kind}
            data-focus={active.owner === node.kind}
          >
            <Repository kind={node.kind} />
            <div className={styles.identity}>
              <strong>{node.title}</strong>
              <span>{node.name}</span>
            </div>
            {'action' in node && (
              <span className={styles.connector}>
                <span>{node.action}</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 60 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M0 6h57M51 1l6 5-6 5" />
                </svg>
              </span>
            )}
          </div>
        ))}
      </div>
      <Reading headline={active.title}>
        {active.detail}
        <Link className={styles.more} to={active.href}>
          {active.more}
          <span aria-hidden="true"> →</span>
        </Link>
      </Reading>
    </Figure>
  );
}
