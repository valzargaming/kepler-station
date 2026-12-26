import {
  Box,
  Button,
  Divider,
  Flex,
  Input,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type LaunchpadEntry = {
  id: number;
  name: string;
  inactive?: BooleanLike;
};

type LaunchpadData = {
  launchpads?: LaunchpadEntry[];
  selected_id?: number | null;
  x?: number;
  y?: number;
  pad_name?: string;
  range?: number;
  pad_active?: BooleanLike;
};

const LaunchpadButtonPad = () => {
  const { act } = useBackend<LaunchpadData>();

  return (
    <Box width="84px">
      <Stack>
        <Stack.Item grow>
          <Button
            fluid
            icon="arrow-left"
            iconRotation={45}
            mb={1}
            onClick={() =>
              act('move_pos', {
                x: -1,
                y: 1,
              })
            }
          />
          <Button
            fluid
            icon="arrow-left"
            mb={1}
            onClick={() =>
              act('move_pos', {
                x: -1,
              })
            }
          />
          <Button
            fluid
            icon="arrow-down"
            iconRotation={45}
            mb={1}
            onClick={() =>
              act('move_pos', {
                x: -1,
                y: -1,
              })
            }
          />
        </Stack.Item>
        <Stack.Item grow>
          <Button
            fluid
            icon="arrow-up"
            mb={1}
            onClick={() =>
              act('move_pos', {
                y: 1,
              })
            }
          />
          <Button
            fluid
            textAlign="center"
            mb={1}
            onClick={() =>
              act('set_pos', {
                x: 0,
                y: 0,
              })
            }
          >
            R
          </Button>
          <Button
            fluid
            icon="arrow-down"
            mb={1}
            onClick={() =>
              act('move_pos', {
                y: -1,
              })
            }
          />
        </Stack.Item>
        <Stack.Item grow>
          <Button
            fluid
            icon="arrow-up"
            iconRotation={45}
            mb={1}
            onClick={() =>
              act('move_pos', {
                x: 1,
                y: 1,
              })
            }
          />
          <Button
            fluid
            icon="arrow-right"
            mb={1}
            onClick={() =>
              act('move_pos', {
                x: 1,
              })
            }
          />
          <Button
            fluid
            icon="arrow-right"
            iconRotation={45}
            mb={1}
            onClick={() =>
              act('move_pos', {
                x: 1,
                y: -1,
              })
            }
          />
        </Stack.Item>
      </Stack>
    </Box>
  );
};

export type LaunchpadControlProps = {
  topLevel?: boolean;
};

export const LaunchpadControl = (_props: LaunchpadControlProps) => {
  const { act, data } = useBackend<LaunchpadData>();
  const x = data.x ?? 0;
  const y = data.y ?? 0;
  const padName = data.pad_name ?? '';
  const range = data.range ?? 0;

  return (
    <Section
      title={
        <Input
          value={padName}
          width="170px"
          onChange={(value) =>
            act('rename', {
              name: value,
            })
          }
        />
      }
      buttons={
        <Button icon="times" color="bad" onClick={() => act('remove')}>
          Remove
        </Button>
      }
    >
      <Stack mb={1}>
        <Stack.Item>
          <Section title="Controls">
            <LaunchpadButtonPad />
          </Section>
        </Stack.Item>
        <Stack.Item grow>
          <Section title="Target">
            <Box fontSize="26px">
              <Box mb={1}>
                <Box inline bold mr={1}>
                  X:
                </Box>
                <NumberInput
                  tickWhileDragging
                  value={x}
                  minValue={-range}
                  maxValue={range}
                  lineHeight="30px"
                  fontSize="26px"
                  width="90px"
                  height="30px"
                  stepPixelSize={10}
                  onChange={(value) =>
                    act('set_pos', {
                      x: value,
                    })
                  }
                />
              </Box>
              <Box>
                <Box inline bold mr={1}>
                  Y:
                </Box>
                <NumberInput
                  tickWhileDragging
                  value={y}
                  minValue={-range}
                  maxValue={range}
                  stepPixelSize={10}
                  lineHeight="30px"
                  fontSize="26px"
                  width="90px"
                  height="30px"
                  onChange={(value) =>
                    act('set_pos', {
                      y: value,
                    })
                  }
                />
              </Box>
            </Box>
          </Section>
        </Stack.Item>
      </Stack>
      <Stack>
        <Stack.Item grow>
          <Button
            fluid
            icon="upload"
            textAlign="center"
            onClick={() => act('launch')}
          >
            Launch
          </Button>
        </Stack.Item>
        <Stack.Item grow>
          <Button
            fluid
            icon="download"
            textAlign="center"
            onClick={() => act('pull')}
          >
            Pull
          </Button>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

export const LaunchpadConsole = () => {
  const { act, data } = useBackend<LaunchpadData>();
  const { launchpads = [], selected_id } = data;

  return (
    <Window width={475} height={260}>
      <Window.Content scrollable>
        {launchpads.length === 0 ? (
          <NoticeBox>No Pads Connected</NoticeBox>
        ) : (
          <Section>
            <Flex minHeight="190px">
              <Flex.Item width="140px" minHeight="190px">
                {launchpads.map((launchpad) => (
                  <Button
                    fluid
                    ellipsis
                    key={launchpad.id}
                    selected={selected_id === launchpad.id}
                    color="transparent"
                    onClick={() =>
                      act('select_pad', {
                        id: launchpad.id,
                      })
                    }
                  >
                    {launchpad.name}
                  </Button>
                ))}
              </Flex.Item>
              <Flex.Item minHeight="100%">
                <Divider vertical />
              </Flex.Item>
              <Flex.Item grow={1} basis={0} minHeight="100%">
                {selected_id ? (
                  <LaunchpadControl key={selected_id} />
                ) : (
                  <Box>Please select a pad</Box>
                )}
              </Flex.Item>
            </Flex>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
