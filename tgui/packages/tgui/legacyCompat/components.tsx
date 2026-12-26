import {
  Button as CoreButton,
  Flex,
  Input as CoreInput,
  Knob as CoreKnob,
  NumberInput as CoreNumberInput,
  Slider as CoreSlider,
  TextArea as CoreTextArea,
} from 'tgui-core/components';

export * from 'tgui-core/components';

const wrapLegacyValueHandler = (fn?: (...args: any[]) => any) => {
  if (typeof fn !== 'function') {
    return undefined;
  }
  return (value: any) => (fn.length >= 2 ? fn(null, value) : fn(value));
};

const GridBase = ({ children, ...rest }: any) => {
  return <Flex {...rest}>{children}</Flex>;
};

const GridColumn = ({ size, children, ...rest }: any) => {
  return (
    <Flex.Item grow={size} {...rest}>
      {children}
    </Flex.Item>
  );
};

export const Grid = Object.assign(GridBase, {
  Column: GridColumn,
});

export const Input = (props: any) => {
  const { onChange, onInput, ...rest } = props;
  const wrappedChange = wrapLegacyValueHandler(onChange);
  const wrappedInput = wrapLegacyValueHandler(onInput);
  const handleChange =
    wrappedChange || wrappedInput
      ? (value: string) => {
          wrappedInput?.(value);
          wrappedChange?.(value);
        }
      : undefined;
  return <CoreInput {...rest} onChange={handleChange} />;
};

export const TextArea = (props: any) => {
  const { onChange, onInput, ...rest } = props;
  const wrappedChange = wrapLegacyValueHandler(onChange);
  const wrappedInput = wrapLegacyValueHandler(onInput);
  const handleChange =
    wrappedChange || wrappedInput
      ? (value: string) => {
          wrappedInput?.(value);
          wrappedChange?.(value);
        }
      : undefined;
  return <CoreTextArea {...rest} onChange={handleChange} />;
};

export const NumberInput = (props: any) => {
  const { animate, animated, onChange, onDrag, tickWhileDragging, ...rest } =
    props;
  const wrappedChange = wrapLegacyValueHandler(onChange);
  const wrappedDrag = wrapLegacyValueHandler(onDrag);
  const handleChange =
    wrappedChange || wrappedDrag
      ? (value: number) => {
          wrappedDrag?.(value);
          wrappedChange?.(value);
        }
      : undefined;
  return (
    <CoreNumberInput
      {...rest}
      animated={animated ?? animate}
      tickWhileDragging={tickWhileDragging ?? Boolean(onDrag)}
      onChange={handleChange}
    />
  );
};

export const Slider = (props: any) => {
  const { animate, animated, onChange, onDrag, tickWhileDragging, ...rest } =
    props;
  const handleChange =
    onChange || onDrag
      ? (event: Event, value: number) => {
          onDrag?.(event, value);
          onChange?.(event, value);
        }
      : undefined;
  return (
    <CoreSlider
      {...rest}
      animated={animated ?? animate}
      tickWhileDragging={tickWhileDragging ?? Boolean(onDrag)}
      onChange={handleChange}
    />
  );
};

export const Knob = (props: any) => {
  const { animate, animated, onChange, onDrag, tickWhileDragging, ...rest } =
    props;
  const handleChange =
    onChange || onDrag
      ? (event: Event, value: number) => {
          onDrag?.(event, value);
          onChange?.(event, value);
        }
      : undefined;
  return (
    <CoreKnob
      {...rest}
      animated={animated ?? animate}
      tickWhileDragging={tickWhileDragging ?? Boolean(onDrag)}
      onChange={handleChange}
    />
  );
};

const LegacyButtonInput = (props: any) => {
  const { onCommit, ...rest } = props;
  return (
    <CoreButton.Input {...rest} onCommit={wrapLegacyValueHandler(onCommit)} />
  );
};

const LegacyButtonBase = (props: any) => <CoreButton {...props} />;

export const Button = Object.assign(LegacyButtonBase, {
  Checkbox: CoreButton.Checkbox,
  Confirm: CoreButton.Confirm,
  Input: LegacyButtonInput,
  File: CoreButton.File,
});
