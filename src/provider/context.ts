import { createContext } from 'react';
import {
  makeMutable,
  type SharedValue,
  type WithSpringConfig,
  type WithTimingConfig,
} from 'react-native-reanimated';
import {
  DefaultAnimationConfigs,
  DefaultPressableConfig,
  type DefaultPressableProps,
  type PressableConfig,
} from './constants';

export type AnimationType = 'timing' | 'spring';

export type AnimatedPressableOptions<TMetadata = unknown> = {
  isPressed: boolean;
  isToggled: boolean;
  isSelected: boolean;
  /**
   * Per-component metadata (falls back to the PressablesConfig metadata).
   * Useful inside globalHandlers to identify which pressable fired.
   * Optional: a pressable may not set it, so handlers should null-check.
   */
  metadata?: TMetadata;
};

/**
 * Options passed to local and global long-press handlers after the gesture has
 * crossed its configured delay.
 */
export type LongPressOptions<TMetadata = unknown> =
  AnimatedPressableOptions<TMetadata> & {
    /** Always true when an onLongPress handler runs. */
    isLongPressed: true;
  };

/** Handlers supported both per pressable and through PressablesConfig. */
export type PressableHandlers<TMetadata = unknown> = {
  /** Runs when the press interaction begins. */
  onPressIn?: (options: AnimatedPressableOptions<TMetadata>) => void;
  /** Runs when the press interaction ends or fails. */
  onPressOut?: (options: AnimatedPressableOptions<TMetadata>) => void;
  /** Runs after a completed short press. */
  onPress?: (options: AnimatedPressableOptions<TMetadata>) => void;
  /** Runs once the current press crosses `delayLongPress`. */
  onLongPress?: (options: LongPressOptions<TMetadata>) => void;
};

export type PressableContextType<
  T extends AnimationType,
  TMetadata = unknown,
> = {
  animationType: T;
  animationConfig: T extends 'timing' ? WithTimingConfig : WithSpringConfig;
  globalHandlers?: PressableHandlers<TMetadata>;
  metadata?: TMetadata;
  /**
   * Activates the pressable animation on hover (web only)
   * @platform web
   */
  activateOnHover?: boolean;
  /**
   * Pressable configuration values (opacity, scale, etc.)
   */
  config: PressableConfig;
  /**
   * Default props applied to all pressables.
   * Individual pressable props will override these values.
   */
  defaultProps?: DefaultPressableProps;
};

export const PressablesContext = createContext<
  PressableContextType<AnimationType, unknown>
>({
  animationType: 'timing',
  animationConfig: DefaultAnimationConfigs.timing,
  metadata: undefined,
  config: DefaultPressableConfig,
});

export const PressablesGroupContext = createContext<{
  lastTouchedPressable: SharedValue<string | null>;
}>({
  lastTouchedPressable: makeMutable<string | null>(null),
});
