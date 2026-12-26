import {
  Button,
  LabeledList,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { formatSiBaseTenUnit, formatSiUnit } from 'tgui-core/format';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { getGasColor, getGasLabel } from '../constants';
import { Window } from '../layouts';

type GasEntry = {
  name: string;
  amount: number;
};

type FilterType = {
  name: string;
  id?: string;
  path?: string;
  selected: BooleanLike;
};

type HypertorusData = {
  fusion_gases?: GasEntry[];
  moderator_gases?: GasEntry[];
  energy_level?: number;
  heat_limiter_modifier?: number;
  heat_output?: number;
  heat_output_bool?: string;
  heating_conductor?: number;
  magnetic_constrictor?: number;
  fuel_injection_rate?: number;
  moderator_injection_rate?: number;
  current_damper?: number;
  power_level?: number;
  iron_content?: number;
  integrity?: number;
  start_power?: BooleanLike;
  start_cooling?: BooleanLike;
  start_fuel?: BooleanLike;
  internal_fusion_temperature?: number;
  moderator_internal_temperature?: number;
  internal_output_temperature?: number;
  internal_coolant_temperature?: number;
  waste_remove?: BooleanLike;
  filter_types?: FilterType[];
};

const GAS_ID_ALIASES: Record<string, string> = {
  oxygen: 'o2',
  nitrogen: 'n2',
  'carbon dioxide': 'co2',
  'water vapor': 'water_vapor',
  'hyper-noblium': 'hypernoblium',
  nob: 'hypernoblium',
  'nitrous oxide': 'n2o',
  nitryl: 'no2',
  pluox: 'pluoxium',
  'proto nitrate': 'proto_nitrate',
};

const resolveGasId = (nameOrId: string) => {
  const key = nameOrId.toLowerCase();
  return GAS_ID_ALIASES[key] ?? key;
};

const formatKelvin = (value: number) => {
  const prefix = value < 0 ? '-' : '';
  return `${prefix}${formatSiBaseTenUnit(Math.abs(value) * 1000, 1, 'K')}`;
};

export const Hypertorus = () => {
  const { act, data } = useBackend<HypertorusData>();
  const filterTypes = data.filter_types || [];
  const {
    energy_level = 0,
    heat_limiter_modifier = 0,
    heat_output = 0,
    heat_output_bool = '',
    heating_conductor = 100,
    magnetic_constrictor = 100,
    fuel_injection_rate = 20,
    moderator_injection_rate = 20,
    current_damper = 0,
    power_level = 0,
    iron_content = 0,
    integrity = 100,
    start_power,
    start_cooling,
    start_fuel,
    internal_fusion_temperature = 0,
    moderator_internal_temperature = 0,
    internal_output_temperature = 0,
    internal_coolant_temperature = 0,
    waste_remove,
  } = data;

  const fusionGases = (data.fusion_gases || [])
    .filter((gas) => gas.amount >= 0.01)
    .sort((a, b) => b.amount - a.amount);
  const moderatorGases = (data.moderator_gases || [])
    .filter((gas) => gas.amount >= 0.01)
    .sort((a, b) => b.amount - a.amount);
  const fusionMax = Math.max(1, ...fusionGases.map((gas) => gas.amount));
  const moderatorMax = Math.max(1, ...moderatorGases.map((gas) => gas.amount));

  return (
    <Window width={500} height={600} title="Fusion Reactor">
      <Window.Content scrollable>
        <Section title="Switches">
          <Stack wrap>
            <Stack.Item color="label">
              {'Start power: '}
              <Button
                disabled={power_level > 0}
                icon={start_power ? 'power-off' : 'times'}
                selected={start_power}
                onClick={() => act('start_power')}
              >
                {start_power ? 'On' : 'Off'}
              </Button>
            </Stack.Item>
            <Stack.Item color="label">
              {'Start cooling: '}
              <Button
                disabled={
                  Boolean(start_fuel) ||
                  !start_power ||
                  (Boolean(start_cooling) && power_level > 0)
                }
                icon={start_cooling ? 'power-off' : 'times'}
                selected={start_cooling}
                onClick={() => act('start_cooling')}
              >
                {start_cooling ? 'On' : 'Off'}
              </Button>
            </Stack.Item>
            <Stack.Item color="label">
              {'Start fuel injection: '}
              <Button
                disabled={!start_power || !start_cooling}
                icon={start_fuel ? 'power-off' : 'times'}
                selected={start_fuel}
                onClick={() => act('start_fuel')}
              >
                {start_fuel ? 'On' : 'Off'}
              </Button>
            </Stack.Item>
          </Stack>
        </Section>
        <Section title="Internal Fusion Gases">
          <LabeledList>
            {fusionGases.map((gas) => {
              const gasId = resolveGasId(gas.name);
              return (
                <LabeledList.Item
                  key={gas.name}
                  label={getGasLabel(gasId, gas.name)}
                >
                  <ProgressBar
                    color={getGasColor(gasId)}
                    value={gas.amount}
                    minValue={0}
                    maxValue={fusionMax}
                  >
                    {`${toFixed(gas.amount, 2)} moles`}
                  </ProgressBar>
                </LabeledList.Item>
              );
            })}
          </LabeledList>
        </Section>
        <Section title="Moderator Gases">
          <LabeledList>
            {moderatorGases.map((gas) => {
              const gasId = resolveGasId(gas.name);
              return (
                <LabeledList.Item
                  key={gas.name}
                  label={getGasLabel(gasId, gas.name)}
                >
                  <ProgressBar
                    color={getGasColor(gasId)}
                    value={gas.amount}
                    minValue={0}
                    maxValue={moderatorMax}
                  >
                    {`${toFixed(gas.amount, 2)} moles`}
                  </ProgressBar>
                </LabeledList.Item>
              );
            })}
          </LabeledList>
        </Section>
        <Section title="Reactor Parameters">
          <LabeledList>
            <LabeledList.Item label="Power Level">
              <ProgressBar
                value={power_level}
                minValue={0}
                maxValue={6}
                ranges={{
                  good: [0, 2],
                  average: [2, 4],
                  bad: [4, 6],
                }}
              >
                {`${power_level} / 6`}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Integrity">
              <ProgressBar
                value={integrity / 100}
                ranges={{
                  good: [0.9, Infinity],
                  average: [0.5, 0.9],
                  bad: [-Infinity, 0.5],
                }}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Iron Content">
              <ProgressBar
                value={iron_content}
                minValue={0}
                maxValue={10}
                ranges={{
                  good: [-Infinity, 3],
                  average: [3, 6],
                  bad: [6, Infinity],
                }}
              >
                {toFixed(iron_content, 1)}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Energy Levels">
              <ProgressBar
                color="yellow"
                value={energy_level}
                minValue={0}
                maxValue={1e35}
              >
                {formatSiUnit(energy_level, 1, 'J')}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Heat Limiter Modifier">
              <ProgressBar
                color="blue"
                value={heat_limiter_modifier}
                minValue={-1e40}
                maxValue={1e30}
              >
                {formatKelvin(heat_limiter_modifier)}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Heat Output">
              <ProgressBar
                color="grey"
                value={heat_output}
                minValue={-1e40}
                maxValue={1e30}
              >
                {`${heat_output_bool}${formatKelvin(heat_output)}`}
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Temperatures">
          <LabeledList>
            <LabeledList.Item label="Fusion gas temperature">
              <ProgressBar
                color="yellow"
                value={internal_fusion_temperature}
                minValue={0}
                maxValue={1e30}
              >
                {formatKelvin(internal_fusion_temperature)}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Moderator gas temperature">
              <ProgressBar
                color="red"
                value={moderator_internal_temperature}
                minValue={0}
                maxValue={1e30}
              >
                {formatKelvin(moderator_internal_temperature)}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Output gas temperature">
              <ProgressBar
                color="pink"
                value={internal_output_temperature}
                minValue={0}
                maxValue={1e30}
              >
                {formatKelvin(internal_output_temperature)}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Coolant output temperature">
              <ProgressBar
                color="green"
                value={internal_coolant_temperature}
                minValue={0}
                maxValue={1e30}
              >
                {formatKelvin(internal_coolant_temperature)}
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Tweakable Inputs">
          <LabeledList>
            <LabeledList.Item label="Heating Conductor">
              <NumberInput
                animated
                tickWhileDragging
                value={Number(heating_conductor)}
                width="63px"
                unit="J/cm"
                step={1}
                minValue={50}
                maxValue={500}
                onChange={(value) =>
                  act('heating_conductor', {
                    heating_conductor: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Magnetic Constrictor">
              <NumberInput
                animated
                tickWhileDragging
                value={Number(magnetic_constrictor)}
                width="63px"
                unit="m^3/B"
                step={1}
                minValue={50}
                maxValue={1000}
                onChange={(value) =>
                  act('magnetic_constrictor', {
                    magnetic_constrictor: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Fuel Injection Rate">
              <NumberInput
                animated
                tickWhileDragging
                value={Number(fuel_injection_rate)}
                width="63px"
                unit="g/s"
                step={1}
                minValue={5}
                maxValue={1500}
                onChange={(value) =>
                  act('fuel_injection_rate', {
                    fuel_injection_rate: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Moderator Injection Rate">
              <NumberInput
                animated
                tickWhileDragging
                value={Number(moderator_injection_rate)}
                width="63px"
                unit="g/s"
                step={1}
                minValue={5}
                maxValue={1500}
                onChange={(value) =>
                  act('moderator_injection_rate', {
                    moderator_injection_rate: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Current Damper">
              <NumberInput
                animated
                tickWhileDragging
                value={Number(current_damper)}
                width="63px"
                unit="W"
                step={1}
                minValue={0}
                maxValue={1000}
                onChange={(value) =>
                  act('current_damper', {
                    current_damper: value,
                  })
                }
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Waste remove">
              <Button
                disabled={power_level > 5}
                icon={waste_remove ? 'power-off' : 'times'}
                selected={waste_remove}
                onClick={() => act('waste_remove')}
              >
                {waste_remove ? 'On' : 'Off'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Filter from moderator mix">
              {filterTypes.map((filter) => {
                const filterId = filter.id ?? '';
                const label = filterId
                  ? getGasLabel(resolveGasId(filterId), filter.name)
                  : filter.name;
                return (
                  <Button
                    key={filterId || 'nothing'}
                    selected={filter.selected}
                    onClick={() =>
                      act('filter', {
                        mode: filterId,
                      })
                    }
                  >
                    {label}
                  </Button>
                );
              })}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
