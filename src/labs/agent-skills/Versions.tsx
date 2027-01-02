import { useState } from 'react';
import { useLanguage } from '../../useLibrary';
import { Figure, Reading } from './Figure';
import styles from './figures.module.css';

// Git rows correspond to the four comparisons in the tutorial. Installing is a separate, modeled action.
const snapshots = [
  { source: 0, pin: 0, installed: 0, row: 1 },
  { source: 1, pin: 0, installed: 0, row: 2 },
  { source: 1, pin: 1, installed: 0, row: 3 },
  { source: 1, pin: 1, installed: 1, row: 0 },
  { source: 1, pin: 0, installed: 1, row: 4 },
  { source: 1, pin: 0, installed: 0, row: 0 },
];
const releases = ['0.2.0', '0.2.1'];

export default function Versions() {
  const { t } = useLanguage();
  const [step, select] = useState(0);
  const { source, pin, installed, row } = snapshots[step];
  const effects = [
    t(
      'All three start at A. Select the package update and watch which marker moves.',
      '三處都從 A 開始。選「更新套件」，觀察哪一個標記移動。',
      '三处都从 A 开始。选择“更新技能包”，观察哪个标记移动。',
    ),
    t(
      'The fix is in B. A fresh install through this catalog would still select A.',
      '修正在 B。即使現在經目錄全新安裝，取得的仍是 A。',
      '修复在 B。即使现在通过目录全新安装，得到的仍是 A。',
    ),
    t(
      'New installs now select B. The copy already on this machine stays at A.',
      '目錄已選 B。本機之前安裝的副本仍是 A。',
      '目录已选 B。本机之前安装的副本仍是 A。',
    ),
    t(
      'The installer copies B to this machine. Both Git repositories are unchanged.',
      '安裝程式把 B 複製到本機。兩個 Git 倉庫都沒有改動。',
      '安装程序把 B 复制到本机。两个 Git 仓库都没有改动。',
    ),
    t(
      'Reverting the catalog changes only the pin. New users get A. This machine still has B.',
      '復原目錄只會改變它指定的提交。新用戶會取得 A，這部電腦卻仍在使用 B。',
      '回退目录只会改变它指定的提交。新用户会得到 A，这台电脑却仍在使用 B。',
    ),
    t(
      'Installing the selected version again restores A locally. The package still has the fix in B.',
      '按目錄重新安裝後，本機回到 A。套件倉庫仍保留 B 的修正。',
      '按目录重新安装后，本机回到 A。技能包仓库仍保留 B 的修复。',
    ),
  ];
  const labels = [
    t('Start', '起點', '起点'),
    t('Fix package', '更新套件', '更新技能包'),
    t('Move pin', '更新目錄', '更新目录'),
    t('Install', '安裝新版', '安装新版'),
    t('Revert pin', '復原目錄', '回退目录'),
    t('Reinstall', '重新安裝', '重新安装'),
  ];
  const names = [
    t('Package main', '套件 main', '技能包 main'),
    t('Catalog pin', '目錄指定', '目录指定'),
    t('Installed', '本機安裝', '本地安装'),
  ];
  const report = row
    ? t('Git output ' + row, 'Git 輸出第 ' + row + ' 行', 'Git 输出第 ' + row + ' 行')
    : t('Simulated install', '模擬安裝', '模拟安装');
  return (
    <Figure
      label={t('Which version is running?', '實際使用哪一版？', '实际使用哪个版本？')}
      choices={labels.map((s, i) => i + 1 + ' · ' + s)}
      selected={step}
      choose={select}
    >
      <div className={styles.versions}>
        <div className={styles.scale} aria-hidden="true">
          <span />
          <span>A</span>
          <span>B</span>
        </div>
        {[source, pin, installed].map((version, i) => (
          <div key={names[i]} className={styles.track}>
            <span>{names[i]}</span>
            <div className={styles.run} data-position={version}>
              <b>
                <span className={styles.sr}>{version === 0 ? 'A' : 'B'} </span>
                {releases[version]}
              </b>
            </div>
          </div>
        ))}
        <div className={styles.actions}>
          <span className={styles.mono}>
            {row
              ? 'main=' + releases[source] + ' selected=' + releases[pin]
              : 'installed=' + releases[installed]}
          </span>
          <button type="button" onClick={() => select(0)}>
            {t('Reset', '重設', '重置')}
          </button>
        </div>
      </div>
      <Reading headline={report}>{effects[step]}</Reading>
    </Figure>
  );
}
