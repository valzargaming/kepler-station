import { ProgressBar, Section, Slider } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type RbmkControlRodsData = {
  control_rods?: number;
  k?: number;
  desiredK?: number;
};

export const RbmkControlRods = () => {
  const { act, data } = useBackend<RbmkControlRodsData>();
  const { control_rods = 0, k = 0, desiredK = 0 } = data;

  return (
    <Window theme="ntos" width={400} height={260}>
      <Window.Content>
        <Section title="Control Rod Management:">
          Control Rod Insertion:
          <ProgressBar
            value={control_rods / 100}
            ranges={{
              good: [0.7, Infinity],
              average: [0.4, 0.7],
              bad: [-Infinity, 0.4],
            }}
          />
          <br />
          Neutrons per generation (K):
          <br />
          <ProgressBar
            value={k / 3}
            ranges={{
              good: [-Infinity, 0.4],
              average: [0.4, 0.6],
              bad: [0.6, Infinity],
            }}
          >
            {k}
          </ProgressBar>
          <br />
          Target criticality:
          <br />
          <Slider
            tickWhileDragging
            value={desiredK}
            fillValue={k}
            minValue={0}
            maxValue={3}
            step={0.1}
            stepPixelSize={5}
            onChange={(_e, value) =>
              act('input', {
                target: value,
              })
            }
          />
        </Section>
      </Window.Content>
    </Window>
  );
};
