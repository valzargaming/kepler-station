import {
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ChemAcclimatorData = {
  enabled: BooleanLike;
  chem_temp: number;
  target_temperature: number;
  allowed_temperature_difference: number;
  acclimate_state?: string | null;
  max_volume: number;
  reagent_volume: number;
  emptying: BooleanLike;
};

export const ChemAcclimator = () => {
  const { act, data } = useBackend<ChemAcclimatorData>();
  const {
    enabled,
    chem_temp = 0,
    target_temperature = 300,
    allowed_temperature_difference = 1,
    acclimate_state,
    max_volume = 200,
    reagent_volume = 0,
    emptying,
  } = data;

  return (
    <Window width={320} height={271}>
      <Window.Content>
        <Section title="Acclimator">
          <LabeledList>
            <LabeledList.Item label="Current Temperature">
              {chem_temp} K
            </LabeledList.Item>
            <LabeledList.Item label="Target Temperature">
              <NumberInput
                value={target_temperature}
                unit="K"
                width="59px"
                minValue={0}
                maxValue={1000}
                step={5}
                stepPixelSize={2}
                onChange={(value) =>
                  act('set_target_temperature', {
                    temperature: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Acceptable Temp. Difference">
              <NumberInput
                value={allowed_temperature_difference}
                unit="K"
                width="59px"
                minValue={1}
                maxValue={Math.max(1, target_temperature)}
                step={1}
                stepPixelSize={2}
                onChange={(value) =>
                  act('set_allowed_temperature_difference', {
                    temperature: value,
                  })
                }
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Status"
          buttons={
            <Button
              icon="power-off"
              selected={enabled}
              onClick={() => act('toggle_power')}
            >
              {enabled ? 'On' : 'Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Volume">
              <NumberInput
                value={max_volume}
                unit="u"
                width="50px"
                minValue={Math.max(1, Math.min(200, reagent_volume))}
                maxValue={200}
                step={2}
                stepPixelSize={2}
                onChange={(value) =>
                  act('change_volume', {
                    volume: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Current Operation">
              {acclimate_state || 'Neutral'}
            </LabeledList.Item>
            <LabeledList.Item label="Current State">
              {emptying ? 'Emptying' : 'Filling'}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
