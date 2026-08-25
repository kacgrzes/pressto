## Pressto 🔥

https://github.com/user-attachments/assets/c857eb8d-3ce7-4afe-b2dd-e974560684d8

**Replace TouchableOpacity with animated pressables that run on the main thread.**

Built on [react-native-gesture-handler](https://docs.swmansion.com/react-native-gesture-handler/) and [react-native-reanimated](https://docs.swmansion.com/react-native-reanimated/) for 60fps animations.

## Installation

```sh
bun add pressto react-native-reanimated react-native-gesture-handler react-native-worklets
```

## Quickstart

```jsx
import { PressableScale } from 'pressto';

function App() {
  return (
    <PressableScale onPress={() => console.log('pressed')}>
      <Text>Press me</Text>
    </PressableScale>
  );
}
```

**That's it.** Your pressable now scales smoothly on press with main-thread animations.

---

## Basic Usage

### Pre-built Components

Pressto comes with two ready-to-use components:

**PressableScale** - Scales down when pressed

```jsx
import { PressableScale } from 'pressto';

<PressableScale onPress={() => alert('Pressed!')}>
  <Text>Scale Animation</Text>
</PressableScale>;
```

**PressableOpacity** - Fades when pressed

```jsx
import { PressableOpacity } from 'pressto';

<PressableOpacity onPress={() => alert('Pressed!')}>
  <Text>Opacity Animation</Text>
</PressableOpacity>;
```

Both components accept all standard React Native Pressable props (`onPress`, `onPressIn`, `onPressOut`, `style`, etc.).

---

## Custom Animations

### Create Your Own Pressable

Use `createAnimatedPressable` to create custom animations:

```jsx
import { createAnimatedPressable } from 'pressto';

const PressableRotate = createAnimatedPressable((progress) => {
  'worklet';
  return {
    transform: [{ rotate: `${progress * 45}deg` }],
  };
});

// Use it like any other pressable
<PressableRotate onPress={() => console.log('rotated!')}>
  <Text>Rotate Me</Text>
</PressableRotate>;
```

**The `progress` parameter** goes from `0` (idle) to `1` (pressed), allowing you to interpolate any style property.

> **⚠️ Important:** The `'worklet';` directive is **required** at the start of your animation function. Without it, animations won't run on the UI thread.
>
> **Tip:** Install [eslint-plugin-pressto](https://github.com/enzomanuelmangano/pressto/tree/main/eslint-plugin-pressto) to catch missing `'worklet'` directives at development time.

---

## Configuration

Use `PressablesConfig` to customize animation behavior for all pressables in your app:

```jsx
import { PressablesConfig, PressableScale } from 'pressto';

function App() {
  return (
    <PressablesConfig
      animationType="spring"
      animationConfig={{ damping: 30, stiffness: 200 }}
      config={{ minScale: 0.9, activeOpacity: 0.6 }}
    >
      <PressableScale onPress={() => console.log('pressed')}>
        <Text>Now with spring animation!</Text>
      </PressableScale>
    </PressablesConfig>
  );
}
```

**Options:**

- `animationType`: `'timing'` or `'spring'` (default: `'timing'`)
- `animationConfig`: Pass timing or spring configuration
- `config`: Set default values for `minScale`, `activeOpacity`, `baseScale`

Override the config on a single pressable with the `config` prop — it shallow-merges over the `PressablesConfig` values, so you can change just one:

```jsx
{/* Inherits the rest of the config, only changes activeOpacity */}
<PressableOpacity config={{ activeOpacity: 0.7 }} />

<PressableScale config={{ minScale: 0.9 }} />
```

### Default Props

Set default props for all pressables globally. Useful for platform-specific behavior like disabling the Android ripple effect:

```jsx
import { PressablesConfig, PressableScale } from 'pressto';

function App() {
  return (
    <PressablesConfig defaultProps={{ rippleColor: 'transparent' }}>
      {/* All pressables will have ripple disabled */}
      <PressableScale onPress={() => console.log('No ripple!')}>
        <Text>Press me</Text>
      </PressableScale>

      {/* Individual pressables can still override */}
      <PressableScale rippleColor="blue" onPress={() => {}}>
        <Text>This one has blue ripple</Text>
      </PressableScale>
    </PressablesConfig>
  );
}
```

**Available props:** `rippleColor`, `rippleRadius`, `touchSoundDisabled`, `hitSlop`, accessibility props, and more.

### Global Handlers

Add global handlers like haptic feedback:

```jsx
import { PressablesConfig } from 'pressto';
import * as Haptics from 'expo-haptics';

function App() {
  return (
    <PressablesConfig
      defaultProps={{ delayLongPress: 600 }}
      globalHandlers={{
        onPress: () => {
          Haptics.selectionAsync();
        },
        onLongPress: ({ metadata }) => {
          console.log('Long pressed:', metadata?.name);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        },
      }}
    >
      {/* All pressables will trigger haptics */}
      <YourApp />
    </PressablesConfig>
  );
}
```

Opt a single pressable out of the global handlers with `skipGlobalHandlers` — its own `onPress`/`onPressIn`/`onPressOut`/`onLongPress` still fire:

```jsx
<PressableScale skipGlobalHandlers onPress={() => {}} onLongPress={() => {}} />
```

Adding a global `onLongPress` enables long-press recognition for every pressable below the provider unless it uses `skipGlobalHandlers`. A recognized long press fires `onPressOut` when released, but does not fire `onPress`.

Identify which pressable fired inside a global handler with per-component `metadata`. It is passed to the handler options. A component's `metadata` **replaces** (does not merge with) the `metadata` set on `PressablesConfig` — spread them yourself to combine: `metadata={{ ...theme, name: 'checkout' }}`.

```jsx
<PressablesConfig
  globalHandlers={{
    onPress: ({ metadata }) => track('tap', metadata?.name),
  }}
>
  <PressableScale metadata={{ name: 'checkout' }} />
  <PressableScale metadata={{ name: 'cancel' }} />
</PressablesConfig>
```

---

## Advanced Features

### Interaction States

Access advanced state in your custom pressables:

```jsx
const ToggleButton = createAnimatedPressable((progress, options) => {
  'worklet';

  const { isPressed, isLongPressed, isToggled, isSelected } = options;
  // isPressed: true while actively pressing
  // isLongPressed: true after the configured long-press delay
  // isToggled: toggles on each press (persistent)
  // isSelected: true for last pressed item in a group

  return {
    backgroundColor: isToggled ? '#4CAF50' : '#2196F3',
    opacity: isLongPressed ? 0.6 : isPressed ? 0.8 : 1,
    borderWidth: isSelected ? 3 : 0,
  };
});

// Explicitly enable recognition when the state only drives visuals.
<ToggleButton enableLongPress />;
```

A local or global `onLongPress` automatically enables recognition. When there is no handler, set `enableLongPress` explicitly to drive `isLongPressed` in an animated style or render-prop child. This opt-in is intentional because a recognized long press suppresses the regular `onPress`.

### Long Press

Use `onLongPress` locally just like the other Pressto handlers. It receives the resolved metadata and a literal `isLongPressed: true` flag. The visual state stays active until press out.

```jsx
<PressableScale
  metadata={{ name: 'delete' }}
  delayLongPress={700}
  onLongPress={({ metadata, isLongPressed }) => {
    console.log(metadata?.name, isLongPressed); // delete, true
  }}
>
  <Text>Hold to delete</Text>
</PressableScale>
```

`delayLongPress` is measured in milliseconds and defaults to `600`. Set a global default through `PressablesConfig.defaultProps`; a component-level value overrides it.

For visual-only feedback without a callback, use `enableLongPress`. It uses the same `delayLongPress` and still treats the gesture as a recognized long press, so `onPress` is not fired afterward.

```jsx
<ToggleButton enableLongPress delayLongPress={700}>
  <Text>Hold me</Text>
</ToggleButton>
```

### Theme Metadata

Pass your design system into worklets with type safety:

```jsx
const theme = {
  colors: { primary: '#6366F1' },
  spacing: { medium: 16 },
};

type Theme = typeof theme;

const ThemedButton = createAnimatedPressable<Theme>((progress, { metadata }) => {
  'worklet';
  return {
    backgroundColor: metadata.colors.primary,
    padding: metadata.spacing.medium,
  };
});

<PressablesConfig metadata={theme}>
  <ThemedButton onPress={() => {}} />
</PressablesConfig>
```

### Web Hover Support

Activate animations on hover (web only):

```jsx
// Per component
<PressableScale activateOnHover onPress={() => {}}>
  <Text>Hover me!</Text>
</PressableScale>

// Or globally
<PressablesConfig activateOnHover>
  <YourApp />
</PressablesConfig>
```

### Avoid highlight flicker effect in Scrollable List

Since pressto is built on top of the BaseButton from react-native-gesture-handler, it handles tap conflict detection automatically when used with a FlatList imported from react-native-gesture-handler.

```jsx
import { FlatList } from 'react-native-gesture-handler';
import { PressableScale } from 'pressto';

function App() {
  return (
    <FlatList
      data={data}
      renderItem={({ item }) => (
        <PressableScale onPress={() => console.log(item)}>
          <Text>{item.title}</Text>
        </PressableScale>
      )}
    />
  );
}
```

You can also use whatever Scrollable component you want, as long as it supports the renderScrollComponent prop.

```jsx
import { WhateverList } from 'your-favorite-list-package';
import { ScrollView } from 'react-native-gesture-handler';
import { PressableScale } from 'pressto';

function App() {
  return (
    <WhateverList
      data={data}
      renderItem={({ item }) => (
        <PressableScale onPress={() => console.log(item)}>
          <Text>{item.title}</Text>
        </PressableScale>
      )}
      renderScrollComponent={(props) => <ScrollView {...props} />}
    />
  );
}
```

---

## API Reference

### `createAnimatedPressable<TMetadata>(animatedStyle)`

Creates a custom animated pressable.

**Parameters:**

- `animatedStyle`: Function that returns animated styles
  - `progress`: number (0-1) - Animation progress
  - `options.isPressed`: boolean - Currently being pressed
  - `options.isLongPressed`: boolean - Long-press delay crossed for the current press
  - `options.isToggled`: boolean - Toggle state (persistent)
  - `options.isSelected`: boolean - Selected in group
  - `options.metadata`: TMetadata - Per-component metadata (falls back to PressablesConfig)
  - `options.config`: PressableConfig - Default values (minScale, activeOpacity, baseScale)

### Per-pressable props

Every pressable (`PressableScale`, `PressableOpacity`, custom ones from `createAnimatedPressable`) accepts:

- `onPress` / `onPressIn` / `onPressOut`: `(options) => void` — `options` is `{ isPressed, isToggled, isSelected, metadata }`
- `onLongPress`: `(options) => void` — `options` additionally includes `isLongPressed: true`; a recognized long press suppresses `onPress`
- `delayLongPress`: number - Delay in milliseconds before `onLongPress`; default: `600`
- `enableLongPress`: boolean - Enables recognition without a handler so `isLongPressed` can drive visual state; default: `false`
- `disabled`: boolean - Disables interaction (replaces the deprecated `enabled`)
- `metadata`: TMetadata - Per-component metadata; passed to the handlers (incl. `globalHandlers`). Replaces (does not merge with) the `PressablesConfig` metadata
- `skipGlobalHandlers`: boolean - Opt out of `PressablesConfig` `globalHandlers` (own handlers still fire)
- `config`: `Partial<{ activeOpacity, minScale, baseScale }>` - Per-component visual config; shallow-merges over the `PressablesConfig` config
- `accessibilityIdentifier`: string - Native id for e2e runners; defaults to `testID`
- `initialToggled`: boolean - Initial toggle state
- `activateOnHover`: boolean - Web only

### `PressablesConfig`

Global configuration provider.

**Props:**

- `animationType`: 'timing' | 'spring' - Default: 'timing'
- `animationConfig`: Timing/spring config object
- `config`: { activeOpacity, minScale, baseScale }
- `defaultProps`: Default props applied to all pressables (e.g., `rippleColor`, `hitSlop`, `delayLongPress`)
- `globalHandlers`: { onPress, onPressIn, onPressOut, onLongPress } - Receive each pressable's `metadata`; opt a pressable out with `skipGlobalHandlers`
- `metadata`: Default metadata for all pressables (type-safe); overridable per component
- `activateOnHover`: boolean - Web only

### `PressableConfig`

Default animation values:

```typescript
{
  activeOpacity: 0.5,   // PressableOpacity target
  minScale: 0.96,       // PressableScale target
  baseScale: 1          // PressableScale idle scale
}
```

---

## Migration Guide

### Long-press API

`onLongPress` now receives the same Pressto interaction options as the other handlers, plus `isLongPressed: true`. Existing zero-argument callbacks remain valid:

```tsx
<PressableScale onLongPress={() => triggerHaptic()} />
```

Code that manually invokes a value typed as `CustomPressableProps['onLongPress']` must now pass the options object. `AnimatedPressableStyleOptions` and `PressableChildrenCallbackParams` also contain the required `isLongPressed` state, so manually constructed fixtures or mocks need to provide it (normally `false` initially).

### v0.5.1 → v0.6.0

`PressablesConfig` prop renamed: `config` → `animationConfig`

```diff
<PressablesConfig
- config={{ damping: 30, stiffness: 200 }}
+ animationConfig={{ damping: 30, stiffness: 200 }}
>
```

### v0.3.x → v0.5.x

`progress` is now a plain `number` instead of `SharedValue<number>`:

```diff
- opacity: progress.get() * 0.5,
+ opacity: progress * 0.5,
```

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md)

## License

MIT

---

Made with [create-react-native-library](https://github.com/callstack/react-native-builder-bob)
