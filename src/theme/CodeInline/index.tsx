import type { Props } from '@theme/CodeInline';
import { Copy } from '../../article/Tools';
export default function Inline(props: Props & { 'data-copy'?: string }) {
  const { 'data-copy': text, ...attrs } = props;
  if (text === undefined) return <code {...attrs} />;
  return (
    <span className="copy-value">
      <code {...attrs} />
      <Copy text={text} />
    </span>
  );
}
