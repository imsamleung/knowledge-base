import type { ReactNode } from 'react';
import { Session } from '../reading/Session';
import { useDrawerFocus } from '../ui/useDrawerFocus';

export default function Root({ children }: { children: ReactNode }) {
  useDrawerFocus();
  return <Session>{children}</Session>;
}
