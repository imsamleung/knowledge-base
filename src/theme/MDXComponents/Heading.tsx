import Heading from '@theme/Heading';
import { useId } from 'react';
import type { Props } from '@theme/MDXComponents/Heading';
import { Copy } from '../../article/Tools';
export default function SectionHeading({ children, ...details }: Props) {
  const title = useId();
  if (!details.id || details.as === 'h1') return <Heading {...details}>{children}</Heading>;
  return (
    <Heading {...details} aria-labelledby={title}>
      <span id={title}>{children}</span>
      <Copy section={details.id} describedBy={title} />
    </Heading>
  );
}
