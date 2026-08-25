import React, {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from 'react';
import { Platform, type ViewStyle } from 'react-native';
import { BaseButton } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
  type AnimatableValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useLastTouchedPressable, usePressablesConfig } from '../provider';
import type { PressableConfig } from '../provider/constants';
import type {
  AnimatedPressableOptions,
  LongPressOptions,
  PressableHandlers,
  PressableContextType,
} from '../provider/context';

const AnimatedBaseButton = Animated.createAnimatedComponent(BaseButton);
type AnimatedPressableProps = ComponentProps<typeof AnimatedBaseButton>;
type LongPressHandler = NonNullable<PressableHandlers['onLongPress']>;

export type AnimatedPressableStyleOptions<TMetadata = unknown> = {
  isPressed: boolean;
  /**
   * Whether the current press has crossed the long-press delay. Recognition is
   * enabled by a local/global `onLongPress` or by `enableLongPress`.
   */
  isLongPressed: boolean;
  isToggled: boolean;
  isSelected: boolean;
  /**
   * Required here (unlike the optional `metadata` in the press-handler
   * options): the themed `animatedStyle` pattern assumes you set `metadata` on
   * PressablesConfig, and typing it optional would force `?.` into every
   * existing worklet. Handlers, by contrast, may run on a pressable that never
   * set metadata, so there it is optional.
   */
  metadata: TMetadata;
  config: PressableConfig;
  /**
   * Pre-configured animation function (withTiming or withSpring with config already applied)
   * Supports numbers, strings (colors), and other animatable values
   * @example
   * const opacity = withAnimation(isToggled ? 0.5 : 1);
   * const backgroundColor = withAnimation(isPressed ? '#ff0000' : '#0000ff');
   */
  withAnimation: <T extends AnimatableValue>(value: T) => T;
};

export type PressableChildrenCallbackParams = {
  /**
   * Animation progress from 0 (idle) to 1 (pressed)
   */
  progress: SharedValue<number>;
  /**
   * Whether the pressable is currently being pressed
   */
  isPressed: SharedValue<boolean>;
  /**
   * Whether the current press has crossed the long-press delay. Recognition is
   * enabled by a local/global `onLongPress` or by `enableLongPress`.
   */
  isLongPressed: SharedValue<boolean>;
  /**
   * Toggle state - flips on each press
   */
  isToggled: SharedValue<boolean>;
  /**
   * Whether this pressable is the last one pressed in the group
   */
  isSelected: SharedValue<boolean>;
  /**
   * Pre-configured animation function (withTiming or withSpring with config already applied)
   * Supports numbers, strings (colors), and other animatable values
   * @example
   * const opacity = useDerivedValue(() => withAnimation(isPressed.value ? 0.5 : 1));
   * const backgroundColor = useDerivedValue(() => withAnimation(isPressed.value ? '#ff0000' : '#0000ff'));
   */
  withAnimation: <T extends AnimatableValue>(value: T) => T;
};

export type BasePressableProps<TMetadata = unknown> = {
  children?:
    | React.ReactNode
    | ((params: PressableChildrenCallbackParams) => React.ReactNode);
  animatedStyle?: (
    progress: number,
    options: AnimatedPressableStyleOptions<TMetadata>
  ) => ViewStyle;
  /**
   * Whether the pressable is interactive.
   * @deprecated Use `disabled` instead.
   */
  enabled?: boolean;
  /** Disables the pressable. Takes precedence over `enabled`. */
  disabled?: boolean;
  /**
   * Native accessibility identifier used by e2e runners (Maestro, XCUITest,
   * Detox). Defaults to `testID` when omitted.
   */
  accessibilityIdentifier?: string;
  /**
   * Per-component metadata, surfaced to `animatedStyle` and to the press
   * handler options (including globalHandlers). Use it to identify a pressable
   * inside a global handler (e.g. analytics name) or carry flags it reacts to.
   *
   * REPLACES (does not merge with) the `metadata` set on PressablesConfig.
   * To combine both, spread them yourself:
   * `metadata={{ ...theme, name: 'checkout' }}`.
   */
  metadata?: TMetadata;
  /**
   * Opt this pressable out of the globalHandlers defined on PressablesConfig.
   * The component's own onPress/onPressIn/onPressOut/onLongPress still fire.
   */
  skipGlobalHandlers?: boolean;
  /**
   * Per-component visual config (activeOpacity, minScale, baseScale).
   * MERGES with (shallow, per key) the config from PressablesConfig, so you can
   * override a single value: `config={{ activeOpacity: 0.7 }}`. Merge is safe
   * here (unlike `metadata`) because the config shape is fixed and known.
   */
  config?: Partial<PressableConfig>;
  initialToggled?: boolean;
  /**
   * Enables long-press recognition even without an `onLongPress` handler.
   * Use this when `isLongPressed` only drives an animated style or render-prop
   * child. A recognized long press suppresses the regular `onPress`.
   *
   * @default false
   */
  enableLongPress?: boolean;
  /**
   * Activates the pressable animation on hover (web only)
   * @platform web
   */
  activateOnHover?: boolean;
} & Omit<
  Partial<PressableContextType<'timing' | 'spring'>>,
  'metadata' | 'config'
> &
  Partial<
    Pick<
      AnimatedPressableProps,
      | 'layout'
      | 'delayLongPress'
      | 'entering'
      | 'exiting'
      | 'style'
      | 'hitSlop'
      | 'testID'
      | 'accessible'
      | 'userSelect'
      | 'activeCursor'
      | 'shouldCancelWhenOutside'
      | 'cancelsTouchesInView'
      | 'enableContextMenu'
      | 'rippleColor'
      | 'rippleRadius'
      | 'touchSoundDisabled'
      | 'waitFor'
      | 'simultaneousHandlers'
      | 'accessibilityHint'
      | 'accessibilityLabel'
      | 'accessibilityRole'
      | 'accessibilityState'
      | 'accessibilityValue'
      | 'accessibilityActions'
    >
  > &
  PressableHandlers<TMetadata>;

const cursorStyle = Platform.OS === 'web' ? { cursor: 'pointer' as const } : {};

const BasePressable: React.FC<BasePressableProps> = React.memo(
  ({
    children,
    onPress,
    onPressIn,
    onPressOut,
    onLongPress,
    animatedStyle,
    animationType: animationTypeProp,
    animationConfig: animationConfigProp,
    enabled = true,
    disabled,
    accessibilityIdentifier: accessibilityIdentifierProp,
    metadata: metadataProp,
    skipGlobalHandlers = false,
    config: configProp,
    initialToggled = false,
    enableLongPress = false,
    activateOnHover: activateOnHoverProp,
    ...rest
  }) => {
    const {
      animationType: animationTypeProvider,
      animationConfig: animationConfigProvider,
      globalHandlers,
      metadata: metadataProvider,
      activateOnHover: activateOnHoverProvider,
      config: configProvider,
      defaultProps,
    } = usePressablesConfig();

    const isEnabled = disabled !== undefined ? !disabled : enabled;

    // Per-component metadata overrides the PressablesConfig metadata.
    const metadata = metadataProp ?? metadataProvider;

    // Per-component config shallow-merges over the PressablesConfig config,
    // so a single key (e.g. activeOpacity) can be overridden per pressable.
    const config = useMemo(
      () => ({ ...configProvider, ...configProp }),
      [configProvider, configProp]
    );

    const lastTouchedPressable = useLastTouchedPressable();
    const pressableId = useId();

    // skipGlobalHandlers opts this pressable out of the provider handlers,
    // while its own onPress/onPressIn/onPressOut/onLongPress still fire.
    const {
      onPressIn: onPressInProvider,
      onPressOut: onPressOutProvider,
      onPress: onPressProvider,
      onLongPress: onLongPressProvider,
    } = skipGlobalHandlers ? {} : (globalHandlers ?? {});

    const active = useSharedValue(false);
    const isLongPressed = useSharedValue(false);
    const isToggled = useSharedValue(initialToggled);
    const pressStarted = useRef(false);
    const armedLongPressHandlers = useRef<{
      provider?: LongPressHandler;
      local?: LongPressHandler;
    }>({});
    const [isLongPressArmed, setIsLongPressArmed] = useState(false);

    const hasLongPressRecognizer = Boolean(
      enableLongPress || onLongPressProvider || onLongPress
    );

    const { animationType, animationConfig } = useMemo(() => {
      if (animationTypeProp != null) {
        return {
          animationType: animationTypeProp,
          animationConfig: animationConfigProp,
        };
      }
      return {
        animationType: animationTypeProvider,
        animationConfig: animationConfigProp ?? animationConfigProvider,
      };
    }, [
      animationTypeProp,
      animationTypeProvider,
      animationConfigProp,
      animationConfigProvider,
    ]);

    const withAnimation = useMemo(() => {
      return animationType === 'timing' ? withTiming : withSpring;
    }, [animationType]);

    // Pre-configured animation function for children (config already applied)
    const withAnimationConfigured = useMemo(() => {
      return <T extends AnimatableValue>(value: T): T => {
        'worklet';
        return withAnimation(value, animationConfig) as T;
      };
    }, [withAnimation, animationConfig]);

    const progress = useDerivedValue<number>(() => {
      return withAnimationConfigured(active.get() ? 1 : 0);
    }, [withAnimationConfigured]);

    // Derived SharedValue for isSelected (computed from comparison)
    const isSelectedDerived = useDerivedValue(() => {
      return lastTouchedPressable.get() === pressableId;
    }, [lastTouchedPressable, pressableId]);

    // Snapshot the current interaction state into the options object passed to
    // every handler. Reads live shared values, so callers mutate state first
    // (active/isToggled/lastTouchedPressable) and then build.
    const buildOptions = useCallback(
      (): AnimatedPressableOptions => ({
        isPressed: active.get(),
        isToggled: isToggled.get(),
        isSelected: lastTouchedPressable.get() === pressableId,
        metadata,
      }),
      [active, isToggled, lastTouchedPressable, pressableId, metadata]
    );

    const onPressInWrapper = useCallback(() => {
      if (!pressStarted.current) {
        pressStarted.current = true;
        isLongPressed.set(false);
        armedLongPressHandlers.current = hasLongPressRecognizer
          ? {
              provider: onLongPressProvider,
              local: onLongPress,
            }
          : {};
        setIsLongPressArmed(hasLongPressRecognizer);
      }
      active.set(true);
      const options = buildOptions();
      onPressInProvider?.(options);
      onPressIn?.(options);
    }, [
      active,
      isLongPressed,
      hasLongPressRecognizer,
      buildOptions,
      onPressIn,
      onPressInProvider,
      onLongPress,
      onLongPressProvider,
    ]);

    const onPressWrapper = useCallback(() => {
      pressStarted.current = false;
      armedLongPressHandlers.current = {};
      setIsLongPressArmed(false);
      active.set(false);
      isLongPressed.set(false);
      isToggled.set(!isToggled.get());
      lastTouchedPressable.set(pressableId);
      const options = buildOptions();
      onPressProvider?.(options);
      onPress?.(options);
    }, [
      active,
      isLongPressed,
      isToggled,
      lastTouchedPressable,
      pressableId,
      buildOptions,
      onPress,
      onPressProvider,
    ]);

    const onPressOutWrapper = useCallback(() => {
      pressStarted.current = false;
      armedLongPressHandlers.current = {};
      setIsLongPressArmed(false);
      active.set(false);
      isLongPressed.set(false);
      const options = buildOptions();
      onPressOutProvider?.(options);
      onPressOut?.(options);
    }, [active, isLongPressed, buildOptions, onPressOut, onPressOutProvider]);

    const onLongPressWrapper = useCallback(() => {
      isLongPressed.set(true);
      const options: LongPressOptions = {
        ...buildOptions(),
        isLongPressed: true,
      };
      const handlers = pressStarted.current
        ? armedLongPressHandlers.current
        : {
            provider: onLongPressProvider,
            local: onLongPress,
          };
      handlers.provider?.(options);
      handlers.local?.(options);
    }, [isLongPressed, buildOptions, onLongPress, onLongPressProvider]);

    // BaseButton only starts its timer when onLongPress is present, and a
    // recognized long press suppresses the subsequent onPress. Preserve the
    // old behavior unless a handler or explicit visual-state opt-in enables it.
    // Once a gesture starts, keep the wrapper attached through press out so a
    // provider update cannot orphan RNGH's already-running timer.
    const shouldAttachLongPress = hasLongPressRecognizer || isLongPressArmed;

    // Determine if hover should be enabled (web only)
    const shouldEnableHover =
      Platform.OS === 'web' &&
      (activateOnHoverProp ?? activateOnHoverProvider ?? false);

    // Hover handlers for web
    const onMouseEnter = useCallback(() => {
      if (shouldEnableHover && isEnabled) {
        active.set(true);
      }
    }, [shouldEnableHover, isEnabled, active]);

    const onMouseLeave = useCallback(() => {
      if (shouldEnableHover) {
        active.set(false);
      }
    }, [shouldEnableHover, active]);

    const rAnimatedStyle = useAnimatedStyle(() => {
      return animatedStyle
        ? animatedStyle(progress.get(), {
            isPressed: active.get(),
            isLongPressed: isLongPressed.get(),
            isToggled: isToggled.get(),
            isSelected: lastTouchedPressable.get() === pressableId,
            metadata,
            config,
            withAnimation: withAnimationConfigured,
          })
        : {};
    }, [
      animatedStyle,
      progress,
      active,
      isLongPressed,
      isToggled,
      lastTouchedPressable,
      pressableId,
      metadata,
      config,
      withAnimationConfigured,
    ]);

    const hoverProps = useMemo(
      () =>
        shouldEnableHover
          ? {
              onMouseEnter,
              onMouseLeave,
            }
          : {},
      [shouldEnableHover, onMouseEnter, onMouseLeave]
    );

    const childrenCallbackParams = useMemo<PressableChildrenCallbackParams>(
      () => ({
        progress,
        isPressed: active,
        isLongPressed,
        isToggled,
        isSelected: isSelectedDerived,
        withAnimation: withAnimationConfigured,
      }),
      [
        progress,
        active,
        isLongPressed,
        isToggled,
        isSelectedDerived,
        withAnimationConfigured,
      ]
    );

    const renderedChildren = useMemo(() => {
      if (typeof children === 'function') {
        return children(childrenCallbackParams);
      }
      return children;
    }, [children, childrenCallbackParams]);

    // Merge defaultProps from context with component props (component props take precedence)
    const mergedProps = useMemo(
      () => ({ ...defaultProps, ...rest }),
      [defaultProps, rest]
    );

    // Mirror RN convention (Pressable / TouchableOpacity): testID becomes the
    // native accessibilityIdentifier on iOS, and tappable controls are
    // accessibility elements by default. RNGH's BaseButton accepts testID but
    // does NOT propagate it, so e2e runners (Maestro, XCUITest, Detox) can't
    // locate pressto buttons by id without this. Both stay overridable.
    const accessibilityIdentifier =
      accessibilityIdentifierProp ?? mergedProps.testID;
    const accessible = mergedProps.accessible ?? true;

    return (
      <AnimatedBaseButton
        {...mergedProps}
        {...({ accessibilityIdentifier } as any)}
        accessible={accessible}
        {...(hoverProps as any)}
        style={[rest?.style ?? {}, rAnimatedStyle, cursorStyle]}
        enabled={isEnabled}
        onPress={onPressWrapper}
        onLongPress={shouldAttachLongPress ? onLongPressWrapper : undefined}
        onBegan={onPressInWrapper}
        onActivated={onPressInWrapper}
        onEnded={onPressOutWrapper}
        onFailed={onPressOutWrapper}
        onCancelled={onPressOutWrapper}
        exclusive={false}
      >
        {renderedChildren}
      </AnimatedBaseButton>
    );
  }
);

BasePressable.displayName = 'BasePressable';

export { BasePressable };
