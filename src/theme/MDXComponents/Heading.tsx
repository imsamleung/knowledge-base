import Heading from '@theme/Heading';
import type { Props } from '@theme/MDXComponents/Heading';
import { Copy } from '../../article/Tools';
export default function SectionHeading({ children, ...details }: Props) {
  return (
    <Heading {...details}>
      {children}
      {details.id && details.as !== 'h1' && <Copy section={details.id} />}
    </Heading>
  );
}
