import {
  Box,
  Button,
  Divider,
  Flex,
  Input,
  NoticeBox,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MechpadEntry = {
  id: number;
  name: string;
  inactive?: BooleanLike;
};

type MechpadConsoleData = {
  mechpads?: MechpadEntry[];
  selected_id?: number | null;
  connected_mechpad?: BooleanLike;
  pad_name?: string;
  pad_active?: BooleanLike;
};

export const MechpadControl = () => {
  const { act, data } = useBackend<MechpadConsoleData>();
  const { pad_name = '', connected_mechpad } = data;

  return (
    <Section
      title={
        <Input
          value={pad_name}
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
      {!connected_mechpad ? (
        <Box color="bad" textAlign="center">
          No Pad Connected.
        </Box>
      ) : (
        <Button
          fluid
          icon="upload"
          textAlign="center"
          onClick={() => act('launch')}
        >
          Launch
        </Button>
      )}
    </Section>
  );
};

export const MechpadConsole = () => {
  const { act, data } = useBackend<MechpadConsoleData>();
  const { mechpads = [], selected_id } = data;

  return (
    <Window width={475} height={130}>
      <Window.Content>
        {mechpads.length === 0 ? (
          <NoticeBox>No Pads Connected</NoticeBox>
        ) : (
          <Section>
            <Flex minHeight="70px">
              <Flex.Item width="140px" minHeight="70px">
                {mechpads.map((mechpad) => (
                  <Button
                    fluid
                    ellipsis
                    key={mechpad.id}
                    selected={selected_id === mechpad.id}
                    color="transparent"
                    onClick={() =>
                      act('select_pad', {
                        id: mechpad.id,
                      })
                    }
                  >
                    {mechpad.name}
                  </Button>
                ))}
              </Flex.Item>
              <Flex.Item minHeight="100%">
                <Divider vertical />
              </Flex.Item>
              <Flex.Item grow={1} basis={0} minHeight="100%">
                {selected_id ? (
                  <MechpadControl key={selected_id} />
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
