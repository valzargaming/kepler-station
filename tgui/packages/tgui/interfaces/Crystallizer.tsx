import {
  Box,
  Button,
  LabeledList,
  NumberInput,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { getGasColor, getGasLabel } from '../constants';
import { Window } from '../layouts';

type RecipeEntry = {
  name: string;
  id: string;
};

type GasEntry = {
  name: string;
  amount: number;
};

type CrystallizerData = {
  on?: BooleanLike;
  selected?: string;
  selected_recipes?: RecipeEntry[];
  internal_gas_data?: GasEntry[];
  requirements?: string;
  internal_temperature?: number;
  progress_bar?: number;
  gas_input?: number;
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

const resolveGasId = (name: string) => {
  const key = name.toLowerCase();
  return GAS_ID_ALIASES[key] ?? key;
};

const logScale = (value: number) => Math.log2(16 + Math.max(0, value)) - 4;

export const Crystallizer = () => {
  const { act, data } = useBackend<CrystallizerData>();
  const selectedRecipes = data.selected_recipes || [];
  const gasTypes = data.internal_gas_data || [];
  const {
    on,
    requirements = '',
    internal_temperature = 0,
    progress_bar = 0,
    gas_input = 0,
    selected = '',
  } = data;

  return (
    <Window width={500} height={600}>
      <Window.Content scrollable>
        <Section title="Controls">
          <LabeledList>
            <LabeledList.Item label="Power">
              <Button
                icon={on ? 'power-off' : 'times'}
                selected={on}
                onClick={() => act('power')}
              >
                {on ? 'On' : 'Off'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Recipe">
              {selectedRecipes.map((recipe) => (
                <Button
                  key={recipe.id || 'nothing'}
                  selected={recipe.id === selected}
                  onClick={() =>
                    act('recipe', {
                      mode: recipe.id,
                    })
                  }
                >
                  {recipe.name}
                </Button>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Gas Input">
              <NumberInput
                animated
                tickWhileDragging
                value={Number(gas_input)}
                unit="moles/s"
                step={1}
                minValue={0}
                maxValue={500}
                onChange={(value) =>
                  act('gas_input', {
                    gas_input: value,
                  })
                }
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Requirements and progress">
          <LabeledList>
            <LabeledList.Item label="Progress">
              <ProgressBar
                value={progress_bar / 100}
                ranges={{
                  good: [0.67, 1],
                  average: [0.34, 0.66],
                  bad: [0, 0.33],
                }}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Recipe">
              <Box m={1} style={{ whiteSpace: 'pre-wrap' }}>
                {requirements}
              </Box>
            </LabeledList.Item>
            <LabeledList.Item label="Temperature">
              <ProgressBar
                value={logScale(internal_temperature)}
                minValue={0}
                maxValue={logScale(10000)}
                ranges={{
                  teal: [-Infinity, logScale(80)],
                  good: [logScale(80), logScale(600)],
                  average: [logScale(600), logScale(5000)],
                  bad: [logScale(5000), Infinity],
                }}
              >
                {`${toFixed(internal_temperature)} K`}
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Gases">
          <LabeledList>
            {gasTypes.map((gas) => {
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
                    maxValue={1000}
                  >
                    {`${toFixed(gas.amount, 2)} moles`}
                  </ProgressBar>
                </LabeledList.Item>
              );
            })}
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
