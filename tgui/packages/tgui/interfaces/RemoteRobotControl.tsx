import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { decodeHtmlEntities } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type RobotEntry = {
  name: string;
  model: string;
  mode: string;
  hacked?: BooleanLike;
  location: string;
  ref: string;
};

type RemoteRobotControlData = {
  robots?: RobotEntry[];
};

export const RemoteRobotControl = () => {
  return (
    <Window title="Remote Robot Control" width={500} height={500}>
      <Window.Content scrollable>
        <RemoteRobotControlContent />
      </Window.Content>
    </Window>
  );
};

export const RemoteRobotControlContent = () => {
  const { act, data } = useBackend<RemoteRobotControlData>();
  const { robots = [] } = data;

  if (!robots.length) {
    return (
      <Section>
        <NoticeBox textAlign="center">No robots detected</NoticeBox>
      </Section>
    );
  }

  return (
    <>
      {robots.map((robot) => {
        const mode = decodeHtmlEntities(robot.mode);
        return (
          <Section
            key={robot.ref}
            title={`${robot.name} (${robot.model})`}
            buttons={
              <>
                <Button
                  icon="tools"
                  onClick={() =>
                    act('interface', {
                      ref: robot.ref,
                    })
                  }
                >
                  Interface
                </Button>
                <Button
                  icon="phone-alt"
                  onClick={() =>
                    act('callbot', {
                      ref: robot.ref,
                    })
                  }
                >
                  Call
                </Button>
              </>
            }
          >
            <LabeledList>
              <LabeledList.Item label="Status">
                <Box
                  inline
                  color={
                    mode === 'Inactive'
                      ? 'bad'
                      : mode === 'Idle'
                        ? 'average'
                        : 'good'
                  }
                >
                  {mode}
                </Box>{' '}
                {!!robot.hacked && (
                  <Box inline color="bad">
                    (HACKED)
                  </Box>
                )}
              </LabeledList.Item>
              <LabeledList.Item label="Location">
                {robot.location}
              </LabeledList.Item>
            </LabeledList>
          </Section>
        );
      })}
    </>
  );
};
