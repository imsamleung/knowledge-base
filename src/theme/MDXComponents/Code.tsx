import Code from '@theme-original/MDXComponents/Code';
import type { Props } from '@theme/MDXComponents/Code';
import { Copy } from '../../article/Tools';

export default function ArticleCode(props: Props & { 'data-copy'?: string }) {
  const { 'data-copy': text, ...attrs } = props;
  if (text === undefined) return <Code {...attrs} />;
  return (
    <span className="copy-value">
      <Code {...attrs} />
      <Copy text={text} />
    </span>
  );
}
