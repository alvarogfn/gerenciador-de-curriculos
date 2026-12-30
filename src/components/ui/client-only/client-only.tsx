import { useSyncExternalStore, type ReactNode } from 'react';

export interface ClientOnlyProps {
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

const emptySubscribe = (): (() => void) => () => {};
const getClientSnapshot = (): boolean => true;
const getServerSnapshot = (): boolean => false;

function ClientOnly({ children, fallback = null }: ClientOnlyProps): ReactNode {
  const hydrated = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);
  return hydrated ? <>{children}</> : <>{fallback}</>;
}

export { ClientOnly };
