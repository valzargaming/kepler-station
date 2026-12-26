import { Fragment, useState } from 'react';
import {
  BlockQuote,
  Box,
  Button,
  Dimmer,
  Icon,
  LabeledList,
  Modal,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { formatTime } from 'tgui-core/format';
import { BooleanLike } from 'tgui-core/react';
import { capitalize } from 'tgui-core/string';

import { resolveAsset } from '../assets';
import ntLogo from '../assets/bg-nanotrasen.svg';
import { useBackend } from '../backend';
import { Window } from '../layouts';

type ExplorationEventData = {
  name: string;
  ref: string;
};

type FullEventData = {
  image: string;
  description: string;
  action_enabled: BooleanLike;
  action_text: string;
  skippable: BooleanLike;
  ignore_text: string;
  ref: string;
};

type ChoiceData = {
  key: string;
  text: string;
};

type AdventureData = {
  description: string;
  image?: string | null;
  raw_image?: string | null;
  choices?: ChoiceData[] | null;
};

type SiteData = {
  name: string;
  ref: string;
  description: string;
  coordinates: string;
  distance: number;
  band_info?: Record<string, number> | never[] | null;
  revealed: BooleanLike;
  point_scan_complete: BooleanLike;
  deep_scan_complete: BooleanLike;
  events?: ExplorationEventData[] | null;
};

enum DroneStatusEnum {
  Idle = 'idle',
  Travel = 'travel',
  Exploration = 'exploration',
  Adventure = 'adventure',
  Busy = 'busy',
}

enum CargoType {
  Tool = 'tool',
  Cargo = 'cargo',
  Empty = 'empty',
}

type CargoData = {
  type: CargoType | string;
  name: string;
  ref?: string;
};

type DroneBasicData = {
  name: string;
  description: string;
  controlled: BooleanLike;
  ref: string;
};

type ToolData = {
  description: string;
  icon: string;
};

type ExodroneConsoleData = {
  signal_lost: BooleanLike;
  drone?: BooleanLike | string | null;
  all_drones?: DroneBasicData[] | null;
  drone_status?: DroneStatusEnum | string;
  drone_name?: string;
  drone_integrity?: number;
  drone_max_integrity?: number;
  drone_travel_coefficent?: number;
  drone_log?: string[] | null;
  configurable?: BooleanLike;
  cargo?: CargoData[] | null;
  can_travel?: BooleanLike;
  travel_error?: string;
  sites?: SiteData[] | null;
  site?: SiteData | null;
  travel_time?: number;
  travel_time_left?: number;
  wait_time_left?: number;
  wait_message?: string;
  event?: FullEventData | null;
  adventure_data?: AdventureData | null;
  // ui_static_data
  all_tools?: Record<string, ToolData> | never[] | null;
  all_bands?: Record<string, number | string> | never[] | null;
};

const getToolsMap = (
  allTools: ExodroneConsoleData['all_tools'],
): Record<string, ToolData> =>
  allTools && !Array.isArray(allTools) ? allTools : {};

const getBandsMap = (
  allBands: ExodroneConsoleData['all_bands'],
): Record<string, number | string> =>
  allBands && !Array.isArray(allBands) ? allBands : {};

const getBandInfoMap = (
  bandInfo: SiteData['band_info'],
): Record<string, number> =>
  bandInfo && !Array.isArray(bandInfo) ? bandInfo : {};

export const ExodroneConsole = () => {
  const { data } = useBackend<ExodroneConsoleData>();
  const { signal_lost } = data;
  const [choosingTools, setChoosingTools] = useState(false);
  const [travelDimmerShown, setTravelDimmerShown] = useState(false);

  return (
    <Window width={750} height={600}>
      {!!signal_lost && <SignalLostModal />}
      {choosingTools && (
        <ToolSelectionModal onClose={() => setChoosingTools(false)} />
      )}
      <Window.Content>
        <ExodroneConsoleContent
          choosingTools={choosingTools}
          onOpenTools={() => setChoosingTools(true)}
          travelDimmerShown={travelDimmerShown}
          onSetTravelDimmer={setTravelDimmerShown}
        />
      </Window.Content>
    </Window>
  );
};

const SignalLostModal = () => {
  const { act } = useBackend<ExodroneConsoleData>();

  return (
    <Modal
      backgroundColor="red"
      textAlign="center"
      width={30}
      height={22}
      p={0}
      style={{ borderRadius: '5%' }}
    >
      <img src={ntLogo} alt="" width={64} height={64} />
      <Box backgroundColor="black" textColor="red" fontSize={2}>
        CONNECTION LOST
      </Box>
      <Box p={2} italic>
        Connection to exploration drone interrupted. Please contact nearest
        Nanotrasen Exploration Division representative for further instructions.
      </Box>
      <Icon name="exclamation-triangle" textColor="black" size={5} />
      <Box>
        <Button
          color="danger"
          style={{ border: '1px solid black' }}
          onClick={() => act('confirm_signal_lost')}
        >
          Confirm
        </Button>
      </Box>
    </Modal>
  );
};

const DroneSelectionSection = () => {
  const { act, data } = useBackend<ExodroneConsoleData>();
  const allDrones = data.all_drones ?? [];

  return (
    <Section scrollable fill title="Exploration Drone Listing">
      <Stack vertical>
        {allDrones.map((drone) => (
          <Fragment key={drone.ref}>
            <Stack.Item grow>
              <Stack fill>
                <Stack.Item basis={10} fontFamily="monospace" fontSize="18px">
                  {drone.name}
                </Stack.Item>
                <Stack.Divider />
                <Stack.Item fontFamily="monospace" mt={0.8}>
                  {drone.description}
                </Stack.Item>
                <Stack.Item grow />
                <Stack.Divider mr={1} />
                <Stack.Item ml={0}>
                  {drone.controlled ? (
                    'Controlled by another console.'
                  ) : (
                    <Button
                      icon="plug"
                      onClick={() =>
                        act('select_drone', { drone_ref: drone.ref })
                      }
                    >
                      Assume Control
                    </Button>
                  )}
                </Stack.Item>
              </Stack>
            </Stack.Item>
            <Stack.Divider />
          </Fragment>
        ))}
      </Stack>
    </Section>
  );
};

const ToolSelectionModal = ({ onClose }: { onClose: () => void }) => {
  const { act, data } = useBackend<ExodroneConsoleData>();
  const allTools = getToolsMap(data.all_tools);
  const toolNames = Object.keys(allTools);

  return (
    <Modal>
      <Stack fill vertical pr={2}>
        <Stack.Item>Select Tool:</Stack.Item>
        <Stack.Item>
          <Stack textAlign="center">
            {toolNames.length > 0 ? (
              toolNames.map((toolName) => (
                <Stack.Item key={toolName}>
                  <Button
                    onClick={() => {
                      onClose();
                      act('add_tool', { tool_type: toolName });
                    }}
                    width={6}
                    height={6}
                    tooltip={allTools[toolName].description}
                  >
                    <Stack vertical>
                      <Stack.Item>{capitalize(toolName)}</Stack.Item>
                      <Stack.Item ml={2.5}>
                        <Icon name={allTools[toolName].icon} size={3} />
                      </Stack.Item>
                    </Stack>
                  </Button>
                </Stack.Item>
              ))
            ) : (
              <Stack.Item>
                <Button onClick={onClose}>Back</Button>
              </Stack.Item>
            )}
          </Stack>
        </Stack.Item>
        {toolNames.length > 0 && (
          <Stack.Item textAlign="right">
            <Button onClick={onClose}>Cancel</Button>
          </Stack.Item>
        )}
      </Stack>
    </Modal>
  );
};

const EquipmentBox = ({ cargo }: { cargo: CargoData }) => {
  const { act, data } = useBackend<ExodroneConsoleData>();
  const { configurable } = data;
  const allTools = getToolsMap(data.all_tools);

  const renderContents = () => {
    switch (cargo.type) {
      case CargoType.Tool:
        return (
          <Stack vertical>
            <Stack.Item grow>
              <Button
                height={4.7}
                width={4.7}
                tooltip={capitalize(cargo.name)}
                tooltipPosition="right"
                color="transparent"
              >
                <Icon
                  color="white"
                  name={allTools[cargo.name]?.icon ?? 'wrench'}
                  size={3}
                  pl={1.5}
                  pt={2}
                />
              </Button>
            </Stack.Item>
            {!!configurable && (
              <Stack.Item mt={-9.4} textAlign="right">
                <Button
                  onClick={() => act('remove_tool', { tool_type: cargo.name })}
                  color="danger"
                  icon="minus"
                  tooltipPosition="right"
                  tooltip="Remove Tool"
                />
              </Stack.Item>
            )}
          </Stack>
        );
      case CargoType.Cargo:
        return (
          <Stack vertical>
            <Stack.Item>
              <Button
                mt={0}
                height={4.7}
                width={4.7}
                tooltip={capitalize(cargo.name)}
                tooltipPosition="right"
                color="transparent"
              >
                <Icon color="white" name="box" size={3} pl={2.2} pt={2} />
              </Button>
            </Stack.Item>
            <Stack.Item mt={-9.4} textAlign="right">
              <Button
                onClick={() => act('jettison', { target_ref: cargo.ref })}
                color="danger"
                icon="minus"
                tooltipPosition="right"
                tooltip={`Jettison ${cargo.name}`}
              />
            </Stack.Item>
          </Stack>
        );
      case CargoType.Empty:
      default:
        return null;
    }
  };

  return (
    <Box
      width={5}
      height={5}
      style={{ border: '2px solid black' }}
      textAlign="center"
    >
      {renderContents()}
    </Box>
  );
};

const EquipmentGrid = ({ onOpenTools }: { onOpenTools: () => void }) => {
  const { act, data } = useBackend<ExodroneConsoleData>();
  const { configurable } = data;
  const cargo = data.cargo ?? [];

  return (
    <Stack vertical fill>
      <Stack.Item grow>
        <Section fill title="Controls">
          <Stack vertical textAlign="center">
            <Stack.Item>
              <Button fluid icon="plug" onClick={() => act('end_control')}>
                Disconnect
              </Button>
            </Stack.Item>
            <Stack.Divider />
            <Stack.Item>
              <Button.Confirm
                fluid
                icon="bomb"
                color="bad"
                onClick={() => act('self_destruct')}
              >
                Self-Destruct
              </Button.Confirm>
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>
      <Stack.Item>
        <Section title="Cargo">
          <Stack vertical>
            {!!configurable && (
              <Stack.Item>
                <Button
                  fluid
                  color="average"
                  icon="wrench"
                  onClick={onOpenTools}
                >
                  Install Tool
                </Button>
              </Stack.Item>
            )}
            <Stack.Item>
              <Stack wrap="wrap" width={10}>
                {cargo.map((cargoElement, index) => (
                  <EquipmentBox
                    key={
                      cargoElement.ref ??
                      `${cargoElement.type}-${cargoElement.name}-${index}`
                    }
                    cargo={cargoElement}
                  />
                ))}
              </Stack>
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const DroneStatus = () => {
  const { data } = useBackend<ExodroneConsoleData>();
  const droneIntegrity = data.drone_integrity ?? 0;
  const droneMaxIntegrity = data.drone_max_integrity || 1;

  return (
    <Stack ml={-40}>
      <Stack.Item color="label" mt={0.2}>
        Integrity:
      </Stack.Item>
      <Stack.Item grow>
        <ProgressBar
          width="200px"
          ranges={{
            good: [0.7 * droneMaxIntegrity, droneMaxIntegrity],
            average: [0.4 * droneMaxIntegrity, 0.7 * droneMaxIntegrity],
            bad: [-Infinity, 0.4 * droneMaxIntegrity],
          }}
          value={droneIntegrity}
          maxValue={droneMaxIntegrity}
        />
      </Stack.Item>
    </Stack>
  );
};

const NoSiteDimmer = () => {
  return (
    <Dimmer>
      <Stack textAlign="center" vertical>
        <Stack.Item>
          <Icon color="red" name="map" size={10} />
        </Stack.Item>
        <Stack.Item fontSize="18px" color="red">
          No Destinations.
        </Stack.Item>
        <Stack.Item basis={0} color="red">
          (Use the Scanner Array Console to find new locations.)
        </Stack.Item>
      </Stack>
    </Dimmer>
  );
};

const TravelTargetSelectionScreen = ({
  showCancelButton = false,
  choosingTools,
  onSetTravelDimmer,
}: {
  showCancelButton?: boolean;
  choosingTools: boolean;
  onSetTravelDimmer: (shown: boolean) => void;
}) => {
  const { act, data } = useBackend<ExodroneConsoleData>();
  const {
    sites,
    site,
    can_travel,
    travel_error = '',
    drone_travel_coefficent = 0,
    drone_status,
  } = data;
  const allBands = getBandsMap(data.all_bands);

  const travelCost = (targetSite: SiteData) => {
    if (site) {
      return (
        Math.max(Math.abs(site.distance - targetSite.distance), 1) *
        drone_travel_coefficent
      );
    }
    return targetSite.distance * drone_travel_coefficent;
  };

  const travelTo = (ref: string | null) => {
    onSetTravelDimmer(false);
    act('start_travel', { target_site: ref });
  };

  const nonEmptyBands = (dest: SiteData) => {
    const bandInfo = getBandInfoMap(dest.band_info);
    return Object.keys(allBands).filter(
      (s) => bandInfo[s] !== undefined && bandInfo[s] !== 0,
    );
  };

  const validDestinations = (sites ?? []).filter(
    (destination) => !site || destination.ref !== site.ref,
  );

  if (drone_status === DroneStatusEnum.Travel) {
    return <TravelDimmer />;
  }

  return (
    <Section
      title="Travel Destinations"
      fill
      scrollable
      buttons={
        <>
          {showCancelButton && (
            <Button ml={5} mr={0} onClick={() => onSetTravelDimmer(false)}>
              Cancel
            </Button>
          )}
          <Box mt={showCancelButton ? -3.5 : undefined}>
            <DroneStatus />
          </Box>
        </>
      }
    >
      {Boolean(sites && sites.length === 0) && !choosingTools && (
        <NoSiteDimmer />
      )}
      {site && (
        <Section
          mt={1}
          title="Home"
          buttons={
            <Box>
              ETA:{' '}
              {formatTime(site.distance * drone_travel_coefficent, 'short')}
              <Button
                ml={1}
                onClick={() => travelTo(null)}
                disabled={!can_travel}
              >
                {can_travel ? 'Launch!' : travel_error}
              </Button>
            </Box>
          }
        />
      )}
      {validDestinations.map((destination) => {
        const bandInfo = getBandInfoMap(destination.band_info);
        return (
          <Section
            key={destination.ref}
            title={destination.name}
            buttons={
              <>
                ETA: {formatTime(travelCost(destination), 'short')}
                <Button
                  ml={1}
                  onClick={() => travelTo(destination.ref)}
                  disabled={!can_travel}
                >
                  {can_travel ? 'Launch!' : travel_error}
                </Button>
              </>
            }
          >
            <LabeledList>
              <LabeledList.Item label="Location">
                {destination.coordinates}
              </LabeledList.Item>
              <LabeledList.Item label="Description">
                {destination.description}
              </LabeledList.Item>
              <LabeledList.Divider />
              {nonEmptyBands(destination).map((band) => (
                <LabeledList.Item key={band} label={band}>
                  {bandInfo[band]}
                </LabeledList.Item>
              ))}
            </LabeledList>
          </Section>
        );
      })}
    </Section>
  );
};

const TravelDimmer = () => {
  const { data } = useBackend<ExodroneConsoleData>();
  const travelTimeLeft = data.travel_time_left ?? 0;

  return (
    <Section fill>
      <Dimmer>
        <Stack textAlign="center" vertical>
          <Stack.Item>
            <Icon color="yellow" name="route" size={10} />
          </Stack.Item>
          <Stack.Item fontSize="18px" color="yellow">
            Travel Time: {formatTime(travelTimeLeft)}
          </Stack.Item>
        </Stack>
      </Dimmer>
    </Section>
  );
};

const TimeoutScreen = () => {
  const { data } = useBackend<ExodroneConsoleData>();
  const waitTimeLeft = data.wait_time_left ?? 0;
  const waitMessage = data.wait_message ?? 'Working...';

  return (
    <Section fill>
      <Dimmer>
        <Stack textAlign="center" vertical>
          <Stack.Item>
            <Icon color="green" name="cog" size={10} />
          </Stack.Item>
          <Stack.Item fontSize="18px" color="green">
            {waitMessage} ({formatTime(waitTimeLeft)})
          </Stack.Item>
        </Stack>
      </Dimmer>
    </Section>
  );
};

const ExplorationScreen = ({
  choosingTools,
  travelDimmerShown,
  onSetTravelDimmer,
}: {
  choosingTools: boolean;
  travelDimmerShown: boolean;
  onSetTravelDimmer: (shown: boolean) => void;
}) => {
  const { act, data } = useBackend<ExodroneConsoleData>();
  const { site } = data;

  if (travelDimmerShown) {
    return (
      <TravelTargetSelectionScreen
        showCancelButton
        choosingTools={choosingTools}
        onSetTravelDimmer={onSetTravelDimmer}
      />
    );
  }

  if (!site) {
    return null;
  }

  const events = site.events ?? [];

  return (
    <Section fill title="Exploration" buttons={<DroneStatus />}>
      <Stack vertical fill>
        <Stack.Item grow>
          <LabeledList>
            <LabeledList.Item label="Site">{site.name}</LabeledList.Item>
            <LabeledList.Item label="Location">
              {site.coordinates}
            </LabeledList.Item>
            <LabeledList.Item label="Description">
              {site.description}
            </LabeledList.Item>
          </LabeledList>
        </Stack.Item>
        <Stack.Item align="center" grow>
          <Button onClick={() => act('explore')}>Explore!</Button>
        </Stack.Item>
        {events.map((e) => (
          <Stack.Item align="center" key={e.ref} grow>
            <Button
              onClick={() => act('explore_event', { target_event: e.ref })}
            >
              {capitalize(e.name)}
            </Button>
          </Stack.Item>
        ))}
        <Stack.Item align="center" grow>
          <Button onClick={() => onSetTravelDimmer(true)}>Travel</Button>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

const EventScreen = () => {
  const { act, data } = useBackend<ExodroneConsoleData>();
  const { drone_status, event } = data;

  if (!event) {
    return null;
  }

  return (
    <Section fill title="Exploration" buttons={<DroneStatus />}>
      {drone_status === DroneStatusEnum.Busy && <TimeoutScreen />}
      <Stack vertical fill textAlign="center">
        <Stack.Item>
          <Stack fill>
            <Stack.Item>
              <img
                src={resolveAsset(event.image)}
                alt=""
                height={125}
                width={250}
                style={{ imageRendering: 'pixelated' }}
              />
            </Stack.Item>
            <Stack.Item>
              <BlockQuote style={{ whiteSpace: 'pre-wrap' }}>
                {event.description}
              </BlockQuote>
            </Stack.Item>
          </Stack>
        </Stack.Item>
        <Stack.Divider />
        <Stack.Item grow>
          <Stack vertical fill>
            <Stack.Item grow />
            <Stack.Item grow>
              <Button
                disabled={!event.action_enabled}
                onClick={() => act('start_event')}
              >
                {event.action_text}
              </Button>
            </Stack.Item>
            {!!event.skippable && (
              <Stack.Item mt={2}>
                <Button onClick={() => act('skip_event')}>
                  {event.ignore_text}
                </Button>
              </Stack.Item>
            )}
            <Stack.Item grow />
          </Stack>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

const AdventureScreen = () => {
  const { act, data } = useBackend<ExodroneConsoleData>();
  const { adventure_data } = data;

  if (!adventure_data) {
    return null;
  }

  const rawData = adventure_data.raw_image;
  const imgSource =
    rawData || (adventure_data.image ? resolveAsset(adventure_data.image) : '');
  const choices = adventure_data.choices ?? [];

  return (
    <Section fill title="Exploration" buttons={<DroneStatus />}>
      <Stack>
        <Stack.Item>
          <BlockQuote style={{ whiteSpace: 'pre-wrap' }}>
            {adventure_data.description}
          </BlockQuote>
        </Stack.Item>
        <Stack.Divider />
        <Stack.Item>
          {!!imgSource && (
            <img
              src={imgSource}
              alt=""
              height={100}
              width={200}
              style={{ imageRendering: 'pixelated' }}
            />
          )}
          <Stack vertical>
            <Stack.Divider />
            <Stack.Item grow />
            {choices.map((choice) => (
              <Stack.Item key={choice.key}>
                <Button
                  fluid
                  textAlign="center"
                  onClick={() =>
                    act('adventure_choice', { choice: choice.key })
                  }
                >
                  {choice.text}
                </Button>
              </Stack.Item>
            ))}
            <Stack.Item grow />
          </Stack>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

const DroneScreen = ({
  choosingTools,
  travelDimmerShown,
  onSetTravelDimmer,
}: {
  choosingTools: boolean;
  travelDimmerShown: boolean;
  onSetTravelDimmer: (shown: boolean) => void;
}) => {
  const { data } = useBackend<ExodroneConsoleData>();
  const { drone_status, event } = data;

  switch (drone_status) {
    case DroneStatusEnum.Busy:
      return <TimeoutScreen />;
    case DroneStatusEnum.Idle:
    case DroneStatusEnum.Travel:
      return (
        <TravelTargetSelectionScreen
          choosingTools={choosingTools}
          onSetTravelDimmer={onSetTravelDimmer}
        />
      );
    case DroneStatusEnum.Adventure:
      return <AdventureScreen />;
    case DroneStatusEnum.Exploration:
      if (event) {
        return <EventScreen />;
      }
      return (
        <ExplorationScreen
          choosingTools={choosingTools}
          travelDimmerShown={travelDimmerShown}
          onSetTravelDimmer={onSetTravelDimmer}
        />
      );
    default:
      return null;
  }
};

const ExodroneConsoleContent = ({
  choosingTools,
  onOpenTools,
  travelDimmerShown,
  onSetTravelDimmer,
}: {
  choosingTools: boolean;
  onOpenTools: () => void;
  travelDimmerShown: boolean;
  onSetTravelDimmer: (shown: boolean) => void;
}) => {
  const { data } = useBackend<ExodroneConsoleData>();
  const { drone } = data;
  const droneLog = data.drone_log ?? [];

  if (!drone) {
    return <DroneSelectionSection />;
  }

  return (
    <Stack fill vertical>
      <Stack.Item grow={2}>
        <Stack vertical fill>
          <Stack.Item grow>
            <Stack fill>
              <Stack.Item>
                <EquipmentGrid onOpenTools={onOpenTools} />
              </Stack.Item>
              <Stack.Item grow basis={0}>
                <DroneScreen
                  choosingTools={choosingTools}
                  travelDimmerShown={travelDimmerShown}
                  onSetTravelDimmer={onSetTravelDimmer}
                />
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </Stack.Item>
      <Stack.Item height={10}>
        <Section title="Drone Log" fill scrollable>
          <LabeledList>
            {droneLog.map((logLine, ix) => (
              <LabeledList.Item
                key={`${ix}-${logLine}`}
                label={`Entry ${ix + 1}`}
              >
                {logLine}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
      </Stack.Item>
    </Stack>
  );
};
