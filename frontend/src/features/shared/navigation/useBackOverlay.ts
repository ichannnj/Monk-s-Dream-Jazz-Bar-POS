import { useEffect, useId, useRef } from 'react';
import { useNavigationHistoryStore } from './navigationHistory.store';

export interface UseBackOverlayOptions {
  disabled?: boolean;
  label?: string;
}

/**
 * Registers an open modal, drawer, dropdown, or detail view into the LIFO
 * system Back overlay stack so pressing Back closes the topmost overlay first.
 */
export function useBackOverlay(
  isOpen: boolean,
  onClose: () => void,
  options?: UseBackOverlayOptions
): void {
  const overlayId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const disabled = Boolean(options?.disabled);
  const label = options?.label;

  useEffect(() => {
    if (!isOpen) return;

    const store = useNavigationHistoryStore.getState();
    store.registerOverlay({
      id: overlayId,
      close: () => onCloseRef.current(),
      disabled,
      label,
    });

    return () => {
      useNavigationHistoryStore.getState().unregisterOverlay(overlayId);
    };
  }, [isOpen, overlayId]);

  useEffect(() => {
    if (!isOpen) return;
    useNavigationHistoryStore.getState().updateOverlay(overlayId, { disabled, label });
  }, [isOpen, overlayId, disabled, label]);
}
