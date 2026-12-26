import {
  Box,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type RadioactiveMicrolaserData = {
  irradiate?: BooleanLike;
  stealth?: BooleanLike;
  scanmode?: BooleanLike;
  intensity?: number;
  wavelength?: number;
  on_cooldown?: BooleanLike;
  cooldown?: string;
};

export const RadioactiveMicrolaser = () => {
  const { act, data } = useBackend<RadioactiveMicrolaserData>();
  const {
    irradiate,
    stealth,
    scanmode,
    intensity = 1,
    wavelength = 0,
    on_cooldown,
    cooldown = '0s',
  } = data;

  return (
    <Window
      title="Radioactive Microlaser"
      width={320}
      height={335}
      theme="syndicate"
    >
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Laser Status">
              <Box color={on_cooldown ? 'average' : 'good'}>
                {on_cooldown ? 'Recharging' : 'Ready'}
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Scanner Controls">
          <LabeledList>
            <LabeledList.Item label="Irradiation">
              <Button
                icon={irradiate ? 'power-off' : 'times'}
                selected={irradiate}
                onClick={() => act('irradiate')}
              >
                {irradiate ? 'On' : 'Off'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Stealth Mode">
              <Button
                icon={stealth ? 'eye-slash' : 'eye'}
                disabled={!irradiate}
                selected={stealth}
                onClick={() => act('stealth')}
              >
                {stealth ? 'On' : 'Off'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Scan Mode">
              <Button
                icon={scanmode ? 'mortar-pestle' : 'heartbeat'}
                disabled={Boolean(irradiate && stealth)}
                onClick={() => act('scanmode')}
              >
                {scanmode ? 'Scan Reagents' : 'Scan Health'}
              </Button>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Laser Settings">
          <LabeledList>
            <LabeledList.Item label="Radiation Intensity">
              <Button
                icon="fast-backward"
                onClick={() => act('radintensity', { adjust: -5 })}
              />
              <Button
                icon="backward"
                onClick={() => act('radintensity', { adjust: -1 })}
              />{' '}
              <NumberInput
                value={Math.round(intensity)}
                width="40px"
                step={1}
                minValue={1}
                maxValue={20}
                onChange={(value) =>
                  act('radintensity', {
                    target: value,
                  })
                }
              />{' '}
              <Button
                icon="forward"
                onClick={() => act('radintensity', { adjust: 1 })}
              />
              <Button
                icon="fast-forward"
                onClick={() => act('radintensity', { adjust: 5 })}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Radiation Wavelength">
              <Button
                icon="fast-backward"
                onClick={() => act('radwavelength', { adjust: -5 })}
              />
              <Button
                icon="backward"
                onClick={() => act('radwavelength', { adjust: -1 })}
              />{' '}
              <NumberInput
                value={Math.round(wavelength)}
                width="40px"
                step={1}
                minValue={0}
                maxValue={120}
                onChange={(value) =>
                  act('radwavelength', {
                    target: value,
                  })
                }
              />{' '}
              <Button
                icon="forward"
                onClick={() => act('radwavelength', { adjust: 1 })}
              />
              <Button
                icon="fast-forward"
                onClick={() => act('radwavelength', { adjust: 5 })}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Laser Cooldown">
              <Box inline bold>
                {cooldown}
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
