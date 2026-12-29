import { useCodeBlockContext } from '@docusaurus/theme-common/internal';
import WordWrap from '@theme/CodeBlock/Buttons/WordWrapButton';
import { Copy } from '../../../article/Tools';
import { useLanguage } from '../../../useLibrary';

export default function CodeTools() {
  const { metadata } = useCodeBlockContext();
  const { t } = useLanguage();
  const language = metadata.language === 'text' ? t('Text', '文字', '文本') : metadata.language;
  return (
    <div className="code-tools">
      <span>{language}</span>
      <WordWrap className="icon-button" />
      <Copy text={metadata.code} label={t('Copy code', '複製程式碼', '复制代码')} />
    </div>
  );
}
