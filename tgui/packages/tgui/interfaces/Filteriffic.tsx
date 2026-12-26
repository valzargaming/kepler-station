import { type ReactNode, useState } from 'react';
import {
  Box,
  Button,
  Collapsible,
  ColorBox,
  Dropdown,
  Input,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type FilterInfoEntry = {
  defaults?: Record<string, any> | [];
  flags?: Record<string, number> | [];
};

type FilterDataRecord = {
  type: string;
  priority: number;
  [key: string]: any;
};

type FilterifficData = {
  target_name?: string;
  target_filter_data?: Record<string, FilterDataRecord> | [] | null;
  filter_info?: Record<string, FilterInfoEntry> | [] | null;
};

type FilterFieldProps = {
  name: string;
  value: any;
  filterName: string;
};

type FilterIconProps = {
  value: any;
  filterName: string;
};

type FilterFlagsProps = {
  name: string;
  value: any;
  filterName: string;
  filterType: string;
};

type FilterDataEntryProps = {
  name: string;
  value: any;
  hasValue: boolean;
  filterName: string;
  filterType: string;
};

type FilterEntryType = 'int' | 'float' | 'string' | 'color' | 'icon' | 'flags';

const FILTER_ENTRY_MAP: Record<string, FilterEntryType> = {
  x: 'float',
  y: 'float',
  icon: 'icon',
  render_source: 'string',
  flags: 'flags',
  size: 'float',
  color: 'color',
  offset: 'float',
  radius: 'float',
  falloff: 'float',
  density: 'int',
  threshold: 'float',
  factor: 'float',
  repeat: 'int',
  blend_mode: 'int',
};

const numberOfDecimalDigits = (value: number): number => {
  if (!Number.isFinite(value) || Math.floor(value) === value) {
    return 0;
  }
  const str = value.toString();
  if (str.includes('e-')) {
    const [mantissa, exponent] = str.split('e-');
    const mantissaDecimals = mantissa.split('.')[1]?.length ?? 0;
    return mantissaDecimals + Number.parseInt(exponent, 10);
  }
  return str.split('.')[1]?.length ?? 0;
};

const FilterIntegerEntry = ({ value, name, filterName }: FilterFieldProps) => {
  const { act } = useBackend<FilterifficData>();
  return (
    <NumberInput
      value={typeof value === 'number' ? value : 0}
      minValue={-500}
      maxValue={500}
      stepPixelSize={5}
      width="39px"
      tickWhileDragging
      onChange={(nextValue) =>
        act('modify_filter_value', {
          name: filterName,
          new_data: {
            [name]: nextValue,
          },
        })
      }
    />
  );
};

const FilterFloatEntry = ({ value, name, filterName }: FilterFieldProps) => {
  const { act } = useBackend<FilterifficData>();
  const [step, setStep] = useState(0.01);

  return (
    <>
      <NumberInput
        value={typeof value === 'number' ? value : 0}
        minValue={-500}
        maxValue={500}
        stepPixelSize={4}
        step={step}
        format={(val) => toFixed(val, numberOfDecimalDigits(step))}
        width="80px"
        tickWhileDragging
        onChange={(nextValue) =>
          act('transition_filter_value', {
            name: filterName,
            new_data: {
              [name]: nextValue,
            },
          })
        }
      />
      <Box inline ml={2} mr={1}>
        Step:
      </Box>
      <NumberInput
        value={step}
        minValue={0.0001}
        step={0.001}
        format={(val) => toFixed(val, 4)}
        width="70px"
        onChange={(nextStep) => setStep(nextStep)}
      />
    </>
  );
};

const FilterTextEntry = ({ value, name, filterName }: FilterFieldProps) => {
  const { act } = useBackend<FilterifficData>();

  return (
    <Input
      value={typeof value === 'string' ? value : ''}
      width="250px"
      onChange={(nextValue) =>
        act('modify_filter_value', {
          name: filterName,
          new_data: {
            [name]: nextValue,
          },
        })
      }
    />
  );
};

const FilterColorEntry = ({ value, filterName, name }: FilterFieldProps) => {
  const { act } = useBackend<FilterifficData>();
  const colorValue = typeof value === 'string' ? value : '';

  return (
    <>
      <Button
        icon="pencil-alt"
        onClick={() =>
          act('modify_color_value', {
            name: filterName,
          })
        }
      />
      <ColorBox color={colorValue} mr={0.5} />
      <Input
        value={colorValue}
        width="90px"
        onChange={(nextValue) =>
          act('transition_filter_value', {
            name: filterName,
            new_data: {
              [name]: nextValue,
            },
          })
        }
      />
    </>
  );
};

const FilterIconEntry = ({ value, filterName }: FilterIconProps) => {
  const { act } = useBackend<FilterifficData>();
  return (
    <>
      <Button
        icon="pencil-alt"
        onClick={() =>
          act('modify_icon_value', {
            name: filterName,
          })
        }
      />
      <Box inline ml={1}>
        {value ?? ''}
      </Box>
    </>
  );
};

const FilterFlagsEntry = ({
  name,
  value,
  filterName,
  filterType,
}: FilterFlagsProps) => {
  const { act, data } = useBackend<FilterifficData>();
  const filterInfo: Record<string, FilterInfoEntry> =
    data.filter_info && !Array.isArray(data.filter_info)
      ? data.filter_info
      : {};
  const rawFlags = filterInfo[filterType]?.flags;
  const flags: Record<string, number> =
    rawFlags && !Array.isArray(rawFlags) ? rawFlags : {};
  const flagEntries = Object.entries(flags);
  const numericValue = typeof value === 'number' ? value : 0;

  if (flagEntries.length === 0) {
    return (
      <Box inline color="label">
        No flags defined
      </Box>
    );
  }

  return (
    <>
      {flagEntries.map(([flagName, bitField]) => (
        <Button.Checkbox
          key={flagName}
          checked={Boolean(numericValue & bitField)}
          onClick={() =>
            act('modify_filter_value', {
              name: filterName,
              new_data: {
                [name]: numericValue ^ bitField,
              },
            })
          }
        >
          {flagName}
        </Button.Checkbox>
      ))}
    </>
  );
};

const FilterDataEntry = ({
  name,
  value,
  hasValue,
  filterName,
  filterType,
}: FilterDataEntryProps) => {
  const entryType = FILTER_ENTRY_MAP[name];

  let control: ReactNode = 'Not Found (This is an error)';
  switch (entryType) {
    case 'int':
      control = (
        <FilterIntegerEntry name={name} value={value} filterName={filterName} />
      );
      break;
    case 'float':
      control = (
        <FilterFloatEntry name={name} value={value} filterName={filterName} />
      );
      break;
    case 'string':
      control = (
        <FilterTextEntry name={name} value={value} filterName={filterName} />
      );
      break;
    case 'color':
      control = (
        <FilterColorEntry name={name} value={value} filterName={filterName} />
      );
      break;
    case 'icon':
      control = <FilterIconEntry value={value} filterName={filterName} />;
      break;
    case 'flags':
      control = (
        <FilterFlagsEntry
          name={name}
          value={value}
          filterName={filterName}
          filterType={filterType}
        />
      );
      break;
  }

  return (
    <LabeledList.Item label={name}>
      {control}{' '}
      {!hasValue && (
        <Box inline color="average">
          (Default)
        </Box>
      )}
    </LabeledList.Item>
  );
};

type FilterEntryProps = {
  name: string;
  filterDataEntry: FilterDataRecord;
};

const FilterEntry = ({ name, filterDataEntry }: FilterEntryProps) => {
  const { act, data } = useBackend<FilterifficData>();
  const { type, priority, ...restOfProps } = filterDataEntry;
  const filterDefaults: Record<string, FilterInfoEntry> =
    data.filter_info && !Array.isArray(data.filter_info)
      ? data.filter_info
      : {};
  const rawDefaults = filterDefaults[type]?.defaults;
  const defaults: Record<string, any> =
    rawDefaults && !Array.isArray(rawDefaults) ? rawDefaults : {};
  const targetFilterPossibleKeys = Object.keys(defaults);

  return (
    <Collapsible
      title={`${name} (${type})`}
      buttons={
        <>
          <NumberInput
            value={priority ?? 0}
            stepPixelSize={10}
            width="60px"
            onChange={(value) =>
              act('change_priority', {
                name,
                new_priority: value,
              })
            }
          />
          <Button.Input
            buttonText="Rename"
            value={name}
            onCommit={(newName) =>
              act('rename_filter', {
                name,
                new_name: newName,
              })
            }
            width="90px"
          />
          <Button.Confirm
            icon="minus"
            onClick={() => act('remove_filter', { name })}
          />
        </>
      }
    >
      <Section>
        {targetFilterPossibleKeys.length === 0 ? (
          <Box color="average">Unsupported filter type ({type})</Box>
        ) : (
          <LabeledList>
            {targetFilterPossibleKeys.map((entryName) => {
              const value =
                restOfProps[entryName] !== undefined
                  ? restOfProps[entryName]
                  : defaults[entryName];
              const hasValue = value !== defaults[entryName];
              return (
                <FilterDataEntry
                  key={entryName}
                  filterName={name}
                  filterType={type}
                  name={entryName}
                  value={value}
                  hasValue={hasValue}
                />
              );
            })}
          </LabeledList>
        )}
      </Section>
    </Collapsible>
  );
};

export const Filteriffic = () => {
  const { act, data } = useBackend<FilterifficData>();
  const name = data.target_name || 'Unknown Object';
  const filters: Record<string, FilterDataRecord> =
    data.target_filter_data && !Array.isArray(data.target_filter_data)
      ? data.target_filter_data
      : {};
  const filterEntries = Object.entries(filters);
  const hasFilters = filterEntries.length > 0;
  const filterDefaults: Record<string, FilterInfoEntry> =
    data.filter_info && !Array.isArray(data.filter_info)
      ? data.filter_info
      : {};
  const [massApplyPath, setMassApplyPath] = useState('');
  const [hiddenSecret, setHiddenSecret] = useState(false);

  return (
    <Window width={500} height={500} title="Filteriffic">
      <Window.Content scrollable>
        <NoticeBox danger>
          DO NOT MESS WITH EXISTING FILTERS IF YOU DO NOT KNOW THE CONSEQUENCES.
          YOU HAVE BEEN WARNED.
        </NoticeBox>
        <Section
          title={
            hiddenSecret ? (
              <>
                <Box mr={0.5} inline>
                  MASS EDIT:
                </Box>
                <Input
                  value={massApplyPath}
                  width="100px"
                  onChange={(value) => setMassApplyPath(value)}
                />
                <Button.Confirm
                  confirmContent="ARE YOU SURE?"
                  onClick={() => act('mass_apply', { path: massApplyPath })}
                >
                  Apply
                </Button.Confirm>
              </>
            ) : (
              <Box inline onDoubleClick={() => setHiddenSecret(true)}>
                {name}
              </Box>
            )
          }
          buttons={
            <Dropdown
              icon="plus"
              displayText="Add Filter"
              noChevron
              selected={null}
              options={Object.keys(filterDefaults)}
              onSelected={(value) =>
                act('add_filter', {
                  name: 'default',
                  priority: 10,
                  type: value,
                })
              }
            />
          }
        >
          {!hasFilters ? (
            <Box>No filters</Box>
          ) : (
            filterEntries.map(([key, entry]) => (
              <FilterEntry filterDataEntry={entry} name={key} key={key} />
            ))
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
