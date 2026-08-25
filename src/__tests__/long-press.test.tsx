import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import {
  createAnimatedPressable,
  PressablesConfig,
  PressableScale,
  type LongPressOptions,
} from '../index';

const pressIn = (element: any) => fireEvent(element, 'began');
const activate = (element: any) => fireEvent(element, 'activated');
const longPress = (element: any) => fireEvent(element, 'longPress');
const pressOut = (element: any) => fireEvent(element, 'ended');

describe('local onLongPress', () => {
  it('receives long-press state and component metadata', () => {
    const onLongPress = jest.fn();

    render(
      <PressableScale
        testID="p"
        metadata={{ name: 'delete' }}
        onLongPress={onLongPress}
      />
    );

    const button = screen.getByTestId('p');
    pressIn(button);
    longPress(button);

    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(onLongPress).toHaveBeenCalledWith({
      isPressed: true,
      isToggled: false,
      isSelected: false,
      isLongPressed: true,
      metadata: { name: 'delete' },
    });
  });

  it('keeps the old zero-argument callback compatible', () => {
    const onLongPress = jest.fn();
    const legacyHandler: () => void = () => onLongPress();

    render(<PressableScale testID="p" onLongPress={legacyHandler} />);
    longPress(screen.getByTestId('p'));

    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it('exposes isLongPressed to render-prop children until press out', () => {
    let longPressed: { get: () => boolean } | undefined;

    render(
      <PressableScale testID="p" onLongPress={() => {}}>
        {({ isLongPressed }) => {
          longPressed = isLongPressed;
          return null;
        }}
      </PressableScale>
    );

    const button = screen.getByTestId('p');
    expect(longPressed?.get()).toBe(false);

    pressIn(button);
    longPress(button);
    expect(longPressed?.get()).toBe(true);

    pressOut(button);
    expect(longPressed?.get()).toBe(false);
  });

  it('exposes isLongPressed to custom animated styles', () => {
    const LongPressable = createAnimatedPressable(
      (_progress, { isLongPressed }) => {
        'worklet';
        return { opacity: isLongPressed ? 0.5 : 1 };
      }
    );

    jest.useFakeTimers();
    try {
      const result = render(
        <LongPressable
          testID="p"
          enableLongPress
          delayLongPress={100}
          style={{ opacity: 1 }}
        />
      );

      const button = screen.getByTestId('p');
      pressIn(button);
      act(() => jest.advanceTimersByTime(100));
      result.rerender(
        <LongPressable
          testID="p"
          enableLongPress
          delayLongPress={100}
          style={{ opacity: 2 }}
        />
      );
      expect(screen.getByTestId('p').props.style[1]).toEqual({ opacity: 0.5 });

      pressOut(screen.getByTestId('p'));
      result.rerender(
        <LongPressable
          testID="p"
          enableLongPress
          delayLongPress={100}
          style={{ opacity: 3 }}
        />
      );
      expect(screen.getByTestId('p').props.style[1]).toEqual({ opacity: 1 });
    } finally {
      jest.clearAllTimers();
      jest.useRealTimers();
    }
  });

  it('uses a dedicated exported options type', () => {
    expect.assertions(2);
    const TypedPressable = createAnimatedPressable<{ name: string }>(() => {
      'worklet';
      return {};
    });
    const handler = (options: LongPressOptions<{ name: string }>) => {
      expect(options.isLongPressed).toBe(true);
      expect(options.metadata?.name).toBe('typed');
    };

    render(
      <TypedPressable
        testID="p"
        metadata={{ name: 'typed' }}
        onLongPress={handler}
      />
    );
    pressIn(screen.getByTestId('p'));
    longPress(screen.getByTestId('p'));
  });
});

describe('long-press lifecycle', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('keeps isLongPressed active when Android activates after the threshold', () => {
    let longPressed: { get: () => boolean } | undefined;

    render(
      <PressableScale testID="p" delayLongPress={100} onLongPress={() => {}}>
        {({ isLongPressed }) => {
          longPressed = isLongPressed;
          return null;
        }}
      </PressableScale>
    );

    const button = screen.getByTestId('p');
    pressIn(button);
    act(() => jest.advanceTimersByTime(100));
    expect(longPressed?.get()).toBe(true);

    activate(button);
    expect(longPressed?.get()).toBe(true);

    pressOut(button);
    expect(longPressed?.get()).toBe(false);
  });

  it('fires long press once, then press out without a regular press', () => {
    const onLongPress = jest.fn();
    const onPress = jest.fn();
    const onPressOut = jest.fn();

    render(
      <PressableScale
        testID="p"
        delayLongPress={100}
        onLongPress={onLongPress}
        onPress={onPress}
        onPressOut={onPressOut}
      />
    );

    const button = screen.getByTestId('p');
    pressIn(button);
    activate(button);
    act(() => jest.advanceTimersByTime(100));
    pressOut(button);

    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
    expect(onPressOut).toHaveBeenCalledTimes(1);
  });

  it('keeps a regular press when released before the threshold', () => {
    const onLongPress = jest.fn();
    const onPress = jest.fn();

    render(
      <PressableScale
        testID="p"
        delayLongPress={100}
        onLongPress={onLongPress}
        onPress={onPress}
      />
    );

    const button = screen.getByTestId('p');
    pressIn(button);
    activate(button);
    act(() => jest.advanceTimersByTime(99));
    pressOut(button);

    expect(onLongPress).not.toHaveBeenCalled();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('preserves a regular press after a long hold when recognition is disabled', () => {
    const onPress = jest.fn();

    render(
      <PressableScale testID="p" delayLongPress={100} onPress={onPress} />
    );

    const button = screen.getByTestId('p');
    pressIn(button);
    activate(button);
    act(() => jest.advanceTimersByTime(100));
    pressOut(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each(['failed', 'cancelled'])(
    'resets long-press state when %s',
    (event) => {
      let longPressed: { get: () => boolean } | undefined;

      render(
        <PressableScale testID="p" delayLongPress={100} onLongPress={() => {}}>
          {({ isLongPressed }) => {
            longPressed = isLongPressed;
            return null;
          }}
        </PressableScale>
      );

      const button = screen.getByTestId('p');
      pressIn(button);
      act(() => jest.advanceTimersByTime(100));
      expect(longPressed?.get()).toBe(true);

      fireEvent(button, event);
      expect(longPressed?.get()).toBe(false);
    }
  );

  it('latches the global handler for the current gesture', () => {
    const onLongPress = jest.fn();
    const onPress = jest.fn();

    const Harness = () => {
      const [skipGlobalHandlers, setSkipGlobalHandlers] = useState(false);
      return (
        <PressablesConfig globalHandlers={{ onLongPress }}>
          <PressableScale
            testID="p"
            delayLongPress={100}
            skipGlobalHandlers={skipGlobalHandlers}
            onPressIn={() => setSkipGlobalHandlers(true)}
            onPress={onPress}
          />
        </PressablesConfig>
      );
    };

    render(<Harness />);

    pressIn(screen.getByTestId('p'));
    act(() => jest.advanceTimersByTime(100));
    pressOut(screen.getByTestId('p'));

    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();

    const nextPress = screen.getByTestId('p');
    pressIn(nextPress);
    activate(nextPress);
    act(() => jest.advanceTimersByTime(100));
    pressOut(nextPress);

    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('global onLongPress', () => {
  it('fires without a local handler and receives provider metadata', () => {
    const onLongPress = jest.fn();

    render(
      <PressablesConfig
        metadata={{ name: 'global' }}
        globalHandlers={{ onLongPress }}
      >
        <PressableScale testID="p" />
      </PressablesConfig>
    );

    const button = screen.getByTestId('p');
    pressIn(button);
    longPress(button);

    expect(onLongPress).toHaveBeenCalledWith(
      expect.objectContaining({
        isPressed: true,
        isLongPressed: true,
        metadata: { name: 'global' },
      })
    );
  });

  it('fires the global handler before the local handler', () => {
    const calls: string[] = [];

    render(
      <PressablesConfig
        globalHandlers={{ onLongPress: () => calls.push('global') }}
      >
        <PressableScale testID="p" onLongPress={() => calls.push('local')} />
      </PressablesConfig>
    );

    longPress(screen.getByTestId('p'));
    expect(calls).toEqual(['global', 'local']);
  });

  it('lets component metadata replace provider metadata', () => {
    const onLongPress = jest.fn();

    render(
      <PressablesConfig
        metadata={{ name: 'global' }}
        globalHandlers={{ onLongPress }}
      >
        <PressableScale testID="p" metadata={{ name: 'local' }} />
      </PressablesConfig>
    );

    longPress(screen.getByTestId('p'));
    expect(onLongPress).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: { name: 'local' } })
    );
  });

  it('skipGlobalHandlers skips global long press but keeps the local handler', () => {
    const globalOnLongPress = jest.fn();
    const onLongPress = jest.fn();

    render(
      <PressablesConfig globalHandlers={{ onLongPress: globalOnLongPress }}>
        <PressableScale
          testID="p"
          skipGlobalHandlers
          onLongPress={onLongPress}
        />
      </PressablesConfig>
    );

    longPress(screen.getByTestId('p'));
    expect(globalOnLongPress).not.toHaveBeenCalled();
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it('does not enable long press when the only handler is skipped', () => {
    render(
      <PressablesConfig globalHandlers={{ onLongPress: () => {} }}>
        <PressableScale testID="p" skipGlobalHandlers />
      </PressablesConfig>
    );

    expect(screen.getByTestId('p').props.onLongPress).toBeUndefined();
  });
});

describe('delayLongPress', () => {
  it('forwards a per-component delay', () => {
    render(
      <PressableScale testID="p" delayLongPress={0} onLongPress={() => {}} />
    );

    expect(screen.getByTestId('p').props.delayLongPress).toBe(0);
  });

  it('uses a global default and lets the component override it', () => {
    render(
      <PressablesConfig defaultProps={{ delayLongPress: 700 }}>
        <PressableScale testID="default" onLongPress={() => {}} />
        <PressableScale
          testID="override"
          delayLongPress={300}
          onLongPress={() => {}}
        />
      </PressablesConfig>
    );

    expect(screen.getByTestId('default').props.delayLongPress).toBe(700);
    expect(screen.getByTestId('override').props.delayLongPress).toBe(300);
  });
});

describe('disabled long press', () => {
  it('does not call local or global handlers', () => {
    const globalOnLongPress = jest.fn();
    const onLongPress = jest.fn();

    render(
      <PressablesConfig globalHandlers={{ onLongPress: globalOnLongPress }}>
        <PressableScale testID="p" disabled onLongPress={onLongPress} />
      </PressablesConfig>
    );

    expect(screen.getByTestId('p').props.onLongPress).toBeUndefined();
    expect(globalOnLongPress).not.toHaveBeenCalled();
    expect(onLongPress).not.toHaveBeenCalled();
  });
});
