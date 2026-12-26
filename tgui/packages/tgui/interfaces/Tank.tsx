import {
  Button,
  LabeledControls,
  NumberInput,
  RoundGauge,
  Section,
} from 'tgui-core/components';
import { formatSiUnit } from 'tgui-core/format';
import { toFixed } from 'tgui-core/math';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TankData = {
  defaultReleasePressure: number;
  minReleasePressure: number;
  maxReleasePressure: number;
  leakPressure: number;
  fragmentPressure: number;
  tankPressure: number;
  releasePressure: number;
  connected?: boolean | number;
};

const formatPressure = (value: number) => {
  if (value < 10000) {
    return toFixed(value) + ' kPa';
  }
  return formatSiUnit(value * 1000, 1, 'Pa');
};

export const Tank = () => {
  const { act, data } = useBackend<TankData>();
  const {
    defaultReleasePressure = 16,
    minReleasePressure = 0,
    maxReleasePressure = 303,
    leakPressure = 3039,
    fragmentPressure = 4053,
    tankPressure = 0,
    releasePressure = 0,
  } = data;

  return (
    <Window width={275} height={120}>
      <Window.Content>
        <Section>
          <LabeledControls>
            <LabeledControls.Item label="Pressure">
              <RoundGauge
                value={tankPressure}
                minValue={0}
                maxValue={fragmentPressure * 1.15}
                alertAfter={leakPressure}
                ranges={{
                  good: [0, leakPressure],
                  average: [leakPressure, fragmentPressure],
                  bad: [fragmentPressure, fragmentPressure * 1.15],
                }}
                format={formatPressure}
                size={2}
              />
            </LabeledControls.Item>
            <LabeledControls.Item label="Pressure Regulator">
              <Button
                icon="fast-backward"
                disabled={releasePressure === minReleasePressure}
                onClick={() =>
                  act('pressure', {
                    pressure: 'min',
                  })
                }
              />
              <NumberInput
                animated
                value={parseFloat(String(releasePressure))}
                width="65px"
                unit="kPa"
                minValue={minReleasePressure}
                maxValue={maxReleasePressure}
                onChange={(value) =>
                  act('pressure', {
                    pressure: value,
                  })
                }
              />
              <Button
                icon="fast-forward"
                disabled={releasePressure === maxReleasePressure}
                onClick={() =>
                  act('pressure', {
                    pressure: 'max',
                  })
                }
              />
              <Button
                icon="undo"
                disabled={releasePressure === defaultReleasePressure}
                onClick={() =>
                  act('pressure', {
                    pressure: 'reset',
                  })
                }
              />
            </LabeledControls.Item>
          </LabeledControls>
        </Section>
      </Window.Content>
    </Window>
  );
};
