import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SatelliteEntry = {
  id: number;
  active: BooleanLike;
  mode: string;
};

type SatelliteControlData = {
  satellites?: SatelliteEntry[];
  notice?: string | null;
  meteor_shield?: BooleanLike;
  meteor_shield_coverage?: number;
  meteor_shield_coverage_max?: number;
};

export const SatelliteControl = () => {
  const { act, data } = useBackend<SatelliteControlData>();
  const satellites = data.satellites || [];
  const coverage = data.meteor_shield_coverage ?? 0;
  const maxCoverage = data.meteor_shield_coverage_max || 1;

  return (
    <Window width={400} height={305}>
      <Window.Content scrollable>
        {!!data.meteor_shield && (
          <Section>
            <LabeledList>
              <LabeledList.Item label="Coverage">
                <ProgressBar
                  value={coverage / maxCoverage}
                  ranges={{
                    good: [1, Infinity],
                    average: [0.3, 1],
                    bad: [-Infinity, 0.3],
                  }}
                >
                  {`${toFixed((100 * coverage) / maxCoverage)}%`}
                </ProgressBar>
              </LabeledList.Item>
            </LabeledList>
          </Section>
        )}
        <Section title="Satellite Controls">
          <Box mr={-1}>
            {satellites.map((satellite) => (
              <Button.Checkbox
                key={satellite.id}
                checked={satellite.active}
                onClick={() =>
                  act('toggle', {
                    id: satellite.id,
                  })
                }
              >
                {`#${satellite.id} ${satellite.mode}`}
              </Button.Checkbox>
            ))}
          </Box>
        </Section>
      </Window.Content>
    </Window>
  );
};
