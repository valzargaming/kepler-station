import { Box, Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TeleporterData = {
  calibrated: BooleanLike;
  calibrating: BooleanLike;
  power_station: BooleanLike;
  regime_set?: string;
  teleporter_hub: BooleanLike;
  target?: string;
};

export const Teleporter = () => {
  const { act, data } = useBackend<TeleporterData>();
  const {
    calibrated,
    calibrating,
    power_station,
    regime_set = 'Teleporter',
    teleporter_hub,
    target = 'None',
  } = data;

  return (
    <Window width={360} height={130}>
      <Window.Content>
        <Section>
          {!power_station ? (
            <Box color="bad" textAlign="center">
              No power station linked.
            </Box>
          ) : !teleporter_hub ? (
            <Box color="bad" textAlign="center">
              No hub linked.
            </Box>
          ) : (
            <LabeledList>
              <LabeledList.Item label="Regime">
                <Button onClick={() => act('regimeset')}>{regime_set}</Button>
              </LabeledList.Item>
              <LabeledList.Item label="Target">
                <Button icon="edit" onClick={() => act('settarget')}>
                  {target}
                </Button>
              </LabeledList.Item>
              <LabeledList.Item
                label="Calibration"
                buttons={
                  <Button icon="tools" onClick={() => act('calibrate')}>
                    Calibrate
                  </Button>
                }
              >
                {calibrating ? (
                  <Box color="average">In Progress</Box>
                ) : calibrated ? (
                  <Box color="good">Optimal</Box>
                ) : (
                  <Box color="bad">Sub-Optimal</Box>
                )}
              </LabeledList.Item>
            </LabeledList>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
