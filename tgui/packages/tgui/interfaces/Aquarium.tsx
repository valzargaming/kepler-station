import {
  Button,
  Knob,
  LabeledControls,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AquariumContentItem = {
  name: string;
  ref: string;
};

type AquariumData = {
  temperature?: number;
  fluid_type?: string;
  minTemperature?: number;
  maxTemperature?: number;
  fluidTypes?: string[];
  contents?: AquariumContentItem[];
  allow_breeding?: BooleanLike;
};

export const Aquarium = () => {
  const { act, data } = useBackend<AquariumData>();
  const {
    temperature = 0,
    fluid_type,
    minTemperature = 0,
    maxTemperature = 1000,
    allow_breeding,
  } = data;
  const fluidTypes = Array.isArray(data.fluidTypes) ? data.fluidTypes : [];
  const contents = Array.isArray(data.contents) ? data.contents : [];

  return (
    <Window width={500} height={400}>
      <Window.Content scrollable>
        <Section title="Aquarium Controls">
          <LabeledControls>
            <LabeledControls.Item label="Temperature">
              <Knob
                size={1.25}
                mb={1}
                value={temperature}
                unit="K"
                minValue={minTemperature}
                maxValue={maxTemperature}
                step={1}
                stepPixelSize={1}
                tickWhileDragging
                onChange={(_e, value) =>
                  act('temperature', {
                    temperature: value,
                  })
                }
              />
            </LabeledControls.Item>
            <LabeledControls.Item label="Fluid">
              <Stack vertical mb={1}>
                {fluidTypes.map((fluid) => (
                  <Stack.Item key={fluid}>
                    <Button
                      fluid
                      selected={fluid_type === fluid}
                      onClick={() => act('fluid', { fluid })}
                    >
                      {fluid}
                    </Button>
                  </Stack.Item>
                ))}
              </Stack>
            </LabeledControls.Item>
            {allow_breeding !== undefined && (
              <LabeledControls.Item label="Reproduction Prevention System">
                <Button
                  selected={!allow_breeding}
                  onClick={() => act('allow_breeding')}
                >
                  {allow_breeding ? 'Offline' : 'Online'}
                </Button>
              </LabeledControls.Item>
            )}
          </LabeledControls>
        </Section>
        <Section title="Contents">
          {contents.map((movable) => (
            <Button
              key={movable.ref}
              onClick={() => act('remove', { ref: movable.ref })}
            >
              {movable.name}
            </Button>
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
