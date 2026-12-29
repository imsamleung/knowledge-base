import type { ReactNode } from 'react';
import { Session } from '../reading/Session';

export default function Root({ children }: { children: ReactNode }) {
  return <Session>{children}</Session>;
}
