import {
  Box,
  Button,
  Icon,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { resolveAsset } from '../assets';
import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type RadarObject = {
  ref: string;
  name: string;
};

type RadarTarget = {
  locx: number;
  locy: number;
  userot: BooleanLike;
  rot: number;
  arrowstyle: string;
  color: string;
  pointer: string;
};

type NtosRadarData = {
  selected?: string | null;
  object?: RadarObject[];
  target?: RadarTarget | never[];
  scanning?: BooleanLike;
};

export const NtosRadar = () => {
  return (
    <NtosWindow width={800} height={600} theme="ntos">
      <NtosWindow.Content>
        <NtosRadarContent sigErr="Signal Lost" />
      </NtosWindow.Content>
    </NtosWindow>
  );
};

type NtosRadarContentProps = {
  sigErr: string;
};

export const NtosRadarContent = ({ sigErr }: NtosRadarContentProps) => {
  const { act, data } = useBackend<NtosRadarData>();
  const { selected, scanning } = data;
  const objects = Array.isArray(data.object) ? data.object : [];
  const target =
    data.target &&
    !Array.isArray(data.target) &&
    Object.keys(data.target).length > 0
      ? data.target
      : null;

  return (
    <Stack fill>
      <Stack.Item width="246px">
        <Section fill scrollable>
          <Button
            icon="redo-alt"
            color="blue"
            disabled={Boolean(scanning)}
            mb={1}
            onClick={() => act('scan')}
          >
            {scanning ? 'Scanning...' : 'Scan'}
          </Button>
          {!objects.length && !scanning && (
            <Box>No trackable signals found</Box>
          )}
          {!scanning &&
            objects.map((entry, index) => (
              <Button
                key={entry.ref || `${entry.name}-${index}`}
                fluid
                ellipsis
                color="transparent"
                selected={entry.ref === selected}
                tooltip={entry.name}
                onClick={() =>
                  act('selecttarget', {
                    ref: entry.ref,
                  })
                }
              >
                {entry.name}
              </Button>
            ))}
        </Section>
      </Stack.Item>
      <Stack.Item
        position="relative"
        m={1.5}
        width={45}
        height={45}
        style={{
          backgroundImage: `url("${resolveAsset('ntosradarbackground.png')}")`,
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          top: '20px',
        }}
      >
        {!target ? (
          !!selected && (
            <NoticeBox
              position="absolute"
              top={20.6}
              left={1.35}
              width={42}
              fontSize="30px"
              textAlign="center"
            >
              {sigErr}
            </NoticeBox>
          )
        ) : target.userot ? (
          <img
            src={resolveAsset(target.arrowstyle)}
            style={{
              position: 'absolute',
              top: '20px',
              left: '243px',
              transform: `rotate(${target.rot}deg)`,
            }}
          />
        ) : (
          <Icon
            name={target.pointer}
            position="absolute"
            size={2}
            color={target.color}
            top={`${target.locy * 10 + 19}px`}
            left={`${target.locx * 10 + 16}px`}
          />
        )}
      </Stack.Item>
    </Stack>
  );
};
