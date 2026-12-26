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

type GravityGeneratorData = {
  breaker: BooleanLike;
  charge_count?: number;
  charging_state?: number;
  on: BooleanLike;
  operational: BooleanLike;
};

export const GravityGenerator = () => {
  const { data } = useBackend<GravityGeneratorData>();
  const { operational } = data;
  const chargingState = data.charging_state ?? 0;

  return (
    <Window width={400} height={155}>
      <Window.Content>
        {!operational && <NoticeBox>No data available</NoticeBox>}
        {!!operational && chargingState !== 0 && (
          <NoticeBox danger>WARNING - Radiation detected</NoticeBox>
        )}
        {!!operational && chargingState === 0 && (
          <NoticeBox success>No radiation detected</NoticeBox>
        )}
        {!!operational && <GravityGeneratorContent />}
      </Window.Content>
    </Window>
  );
};

const GravityGeneratorContent = () => {
  const { act, data } = useBackend<GravityGeneratorData>();
  const { breaker, on, operational } = data;
  const chargeCount = data.charge_count ?? 0;
  const chargingState = data.charging_state ?? 0;

  return (
    <Section>
      <LabeledList>
        <LabeledList.Item label="Power">
          <Button
            icon={breaker ? 'power-off' : 'times'}
            selected={breaker}
            disabled={!operational}
            onClick={() => act('gentoggle')}
          >
            {breaker ? 'On' : 'Off'}
          </Button>
        </LabeledList.Item>
        <LabeledList.Item label="Gravity Charge">
          <ProgressBar
            value={chargeCount / 100}
            ranges={{
              good: [0.7, Infinity],
              average: [0.3, 0.7],
              bad: [-Infinity, 0.3],
            }}
          />
        </LabeledList.Item>
        <LabeledList.Item label="Charge Mode">
          {chargingState === 0 &&
            (on ? (
              <Box color="good">Fully Charged</Box>
            ) : (
              <Box color="bad">Not Charging</Box>
            ))}
          {chargingState === 1 && <Box color="average">Charging</Box>}
          {chargingState === 2 && <Box color="average">Discharging</Box>}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};
