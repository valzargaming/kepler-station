import {
  Box,
  Button,
  Dropdown,
  Flex,
  Icon,
  LabeledList,
  Modal,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ShuttleLocation = {
  id: string;
  name: string;
};

type ShuttleConsoleData = {
  status?: string;
  locked: BooleanLike;
  authorization_required: BooleanLike;
  destination?: string | null;
  docked_location?: string;
  timer_str?: string;
  locations?: ShuttleLocation[];
};

type ShuttleConsoleProps = {
  type?: string;
  blind_drop?: BooleanLike;
};

const getLocationNameById = (
  locations: ShuttleLocation[],
  id?: string | null,
) => {
  return locations.find((location) => location.id === id)?.name;
};

const getLocationIdByName = (locations: ShuttleLocation[], name: string) => {
  return locations.find((location) => location.name === name)?.id;
};

const STATUS_COLOR_KEYS: Record<string, string> = {
  'In Transit': 'good',
  Idle: 'average',
  Igniting: 'average',
  Recharging: 'average',
  Missing: 'bad',
  'Unauthorized Access': 'bad',
  Locked: 'bad',
};

export const ShuttleConsole = (props: ShuttleConsoleProps) => {
  const { act, data } = useBackend<ShuttleConsoleData>();
  const { type = 'shuttle', blind_drop } = props;
  const { authorization_required } = data;

  return (
    <Window width={350} height={230}>
      {!!authorization_required && (
        <Modal
          ml={1}
          mt={1}
          width={26}
          height={12}
          fontSize="28px"
          fontFamily="monospace"
          textAlign="center"
        >
          <Flex>
            <Flex.Item mt={2}>
              <Icon name="minus-circle" />
            </Flex.Item>
            <Flex.Item mt={2} ml={2} color="bad">
              {type === 'shuttle' ? 'SHUTTLE LOCKED' : 'BASE LOCKED'}
            </Flex.Item>
          </Flex>
          <Box fontSize="18px" mt={4}>
            <Button
              lineHeight="40px"
              icon="arrow-circle-right"
              color="bad"
              onClick={() => act('request')}
            >
              Request Authorization
            </Button>
          </Box>
        </Modal>
      )}
      <Window.Content>
        <ShuttleConsoleContent type={type} blind_drop={blind_drop} />
      </Window.Content>
    </Window>
  );
};

export const ShuttleConsoleContent = (props: ShuttleConsoleProps) => {
  const { act, data } = useBackend<ShuttleConsoleData>();
  const { type = 'shuttle', blind_drop } = props;
  const {
    status,
    locked,
    authorization_required,
    destination,
    docked_location,
    timer_str,
    locations = [],
  } = data;
  const isDisabled = Boolean(locked || authorization_required);
  const selectedName = getLocationNameById(locations, destination);

  return (
    <Section>
      <Box bold fontSize="26px" textAlign="center" fontFamily="monospace">
        {timer_str || '00:00'}
      </Box>
      <Box textAlign="center" fontSize="14px" mb={1}>
        <Box inline bold>
          STATUS:
        </Box>
        <Box
          inline
          color={(status && STATUS_COLOR_KEYS[status]) || 'bad'}
          ml={1}
        >
          {status || 'Not Available'}
        </Box>
      </Box>
      <Section
        title={type === 'shuttle' ? 'Shuttle Controls' : 'Base Launch Controls'}
      >
        <LabeledList>
          <LabeledList.Item label="Location">
            {docked_location || 'Not Available'}
          </LabeledList.Item>
          <LabeledList.Item
            label="Destination"
            buttons={
              type !== 'shuttle' &&
              locations.length === 0 &&
              !!blind_drop && (
                <Button
                  color="bad"
                  icon="exclamation-triangle"
                  disabled={Boolean(authorization_required) || !blind_drop}
                  onClick={() => act('random')}
                >
                  Blind Drop
                </Button>
              )
            }
          >
            {(locations.length === 0 && (
              <Box mb={1.7} color="bad">
                Not Available
              </Box>
            )) ||
              (locations.length === 1 && (
                <Box mb={1.7} color="average">
                  {selectedName}
                </Box>
              )) || (
                <Dropdown
                  mb={1.7}
                  over
                  width="240px"
                  options={locations.map((location) => location.name)}
                  disabled={isDisabled}
                  selected={selectedName || 'Select a Destination'}
                  onSelected={(value) =>
                    act('set_destination', {
                      destination: getLocationIdByName(locations, value),
                    })
                  }
                />
              )}
          </LabeledList.Item>
        </LabeledList>
        <Button
          fluid
          disabled={!selectedName || isDisabled}
          icon="arrow-up"
          textAlign="center"
          onClick={() =>
            act('move', {
              shuttle_id: destination,
            })
          }
        >
          Depart
        </Button>
      </Section>
    </Section>
  );
};
