import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PortableGeneratorData = {
  active: BooleanLike;
  sheet_name?: string;
  sheets?: number;
  stack_percent?: number;
  anchored: BooleanLike;
  connected: BooleanLike;
  ready_to_boot: BooleanLike;
  power_generated?: string;
  power_output?: string;
  power_available?: string | number;
  current_heat?: number;
};

export const PortableGenerator = () => {
  const { act, data } = useBackend<PortableGeneratorData>();
  const stackPercent = data.stack_percent ?? 0;
  const sheets = data.sheets ?? 0;
  const currentHeat = data.current_heat ?? 0;
  const sheetName = data.sheet_name ?? 'Fuel';

  const stackPercentState =
    (stackPercent > 50 && 'good') || (stackPercent > 15 && 'average') || 'bad';

  return (
    <Window width={450} height={340}>
      <Window.Content scrollable>
        {!data.anchored && <NoticeBox>Generator not anchored.</NoticeBox>}
        <Section title="Status">
          <LabeledList>
            <LabeledList.Item label="Power switch">
              <Button
                icon={data.active ? 'power-off' : 'times'}
                disabled={!data.ready_to_boot}
                onClick={() => act('toggle_power')}
              >
                {data.active ? 'On' : 'Off'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label={`${sheetName} sheets`}>
              <Box inline color={stackPercentState}>
                {sheets}
              </Box>
              {sheets >= 1 && (
                <Button
                  ml={1}
                  icon="eject"
                  disabled={data.active}
                  onClick={() => act('eject')}
                >
                  Eject
                </Button>
              )}
            </LabeledList.Item>
            <LabeledList.Item label="Current sheet level">
              <ProgressBar
                value={stackPercent / 100}
                ranges={{
                  good: [0.1, Infinity],
                  average: [0.01, 0.1],
                  bad: [-Infinity, 0.01],
                }}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Heat level">
              {currentHeat < 100 ? (
                <Box inline color="good">
                  Nominal
                </Box>
              ) : currentHeat < 200 ? (
                <Box inline color="average">
                  Caution
                </Box>
              ) : (
                <Box inline color="bad">
                  DANGER
                </Box>
              )}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Output">
          <LabeledList>
            <LabeledList.Item label="Current output">
              {data.power_output}
            </LabeledList.Item>
            <LabeledList.Item label="Adjust output">
              <Button icon="minus" onClick={() => act('lower_power')}>
                {data.power_generated}
              </Button>
              <Button icon="plus" onClick={() => act('higher_power')}>
                {data.power_generated}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Power available">
              <Box inline color={!data.connected ? 'bad' : undefined}>
                {data.connected ? data.power_available : 'Unconnected'}
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
