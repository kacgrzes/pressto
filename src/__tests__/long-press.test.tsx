import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  createAnimatedPressable,
  PressablesConfig,
  PressableScale,
  type LongPressOptions,
} from '../index';

const pressIn = (element: any) => fireEvent(element, 'began');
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

    render(<LongPressable testID="p" onLongPress={() => {}} />);

    expect(screen.getByTestId('p').props.style[1]).toEqual({ opacity: 1 });
  });

  it('uses a dedicated exported options type', () => {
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
