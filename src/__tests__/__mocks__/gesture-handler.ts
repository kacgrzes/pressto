import React from 'react';
import { View } from 'react-native';

/**
 * Mocks RNGH's BaseButton as a host View that forwards the gesture
 * callbacks as props, so React Native Testing Library can:
 * - find it via queries (testID is forwarded)
 * - drive the BaseButton lifecycle via began/activated/ended/failure events
 * - exercise the long-press timer and onPress suppression with fake timers
 *
 * When enabled === false the gesture callbacks are dropped, mirroring
 * RNGH ignoring touches on a disabled button.
 */
export const BaseButton = ({
  children,
  enabled,
  onPress,
  onLongPress,
  onBegan,
  onActivated,
  onEnded,
  onFailed,
  onCancelled,
  delayLongPress,
  ...rest
}: any) => {
  const active = enabled !== false;
  const longPressTimeout = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const longPressDetected = React.useRef(false);
  const interactionStarted = React.useRef(false);
  const latestOnLongPress = React.useRef(onLongPress);
  latestOnLongPress.current = onLongPress;

  const clearLongPressTimeout = React.useCallback(() => {
    if (longPressTimeout.current !== null) {
      clearTimeout(longPressTimeout.current);
      longPressTimeout.current = null;
    }
  }, []);

  React.useEffect(() => clearLongPressTimeout, [clearLongPressTimeout]);

  const armLongPress = React.useCallback(() => {
    clearLongPressTimeout();
    longPressDetected.current = false;

    if (latestOnLongPress.current) {
      longPressTimeout.current = setTimeout(() => {
        longPressDetected.current = true;
        latestOnLongPress.current?.();
      }, delayLongPress ?? 600);
    }
  }, [clearLongPressTimeout, delayLongPress]);

  const handleBegan = () => {
    interactionStarted.current = true;
    armLongPress();
    onBegan?.();
  };

  const handleActivated = () => {
    if (!interactionStarted.current) {
      interactionStarted.current = true;
      armLongPress();
    }
    onActivated?.();
  };

  const handleLongPress = () => {
    clearLongPressTimeout();
    longPressDetected.current = true;
    latestOnLongPress.current?.();
  };

  const handleEnded = () => {
    const shouldPress =
      interactionStarted.current && !longPressDetected.current;
    clearLongPressTimeout();
    if (shouldPress) {
      onPress?.(true);
    }
    onEnded?.();
    interactionStarted.current = false;
    longPressDetected.current = false;
  };

  const handleFailure = (handler?: () => void) => {
    clearLongPressTimeout();
    handler?.();
    interactionStarted.current = false;
    longPressDetected.current = false;
  };

  return React.createElement(
    View,
    {
      ...rest,
      enabled,
      delayLongPress,
      onPress: active ? onPress : undefined,
      onLongPress: active && onLongPress ? handleLongPress : undefined,
      onBegan: active ? handleBegan : undefined,
      onActivated: active ? handleActivated : undefined,
      onEnded: active ? handleEnded : undefined,
      onFailed: active ? () => handleFailure(onFailed) : undefined,
      onCancelled: active ? () => handleFailure(onCancelled) : undefined,
    },
    children
  );
};
