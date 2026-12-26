import { storage } from 'common/storage';
import { type ComponentProps, Fragment, useEffect, useState } from 'react';
import {
  Box,
  Button,
  ByondUi,
  Divider,
  Input,
  Knob,
  LabeledControls,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike, classes } from 'tgui-core/react';
import { createUuid } from 'tgui-core/uuid';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type CentcomPodLauncherData = {
  mapRef?: string;
  defaultSoundVolume?: number;
  bayNumber?: string | null;
  oldArea?: string | null;
  picking_dropoff_turf?: BooleanLike;
  customDropoff?: BooleanLike;
  renderLighting?: BooleanLike;
  launchClone?: BooleanLike;
  launchRandomItem?: BooleanLike;
  launchChoice?: number;
  explosionChoice?: number;
  damageChoice?: number;
  delays?: Record<string, number> | [];
  rev_delays?: Record<string, number> | [];
  custom_rev_delay?: BooleanLike;
  styleChoice?: number;
  effectShrapnel?: BooleanLike;
  shrapnelType?: string;
  shrapnelMagnitude?: number;
  effectStun?: BooleanLike;
  effectLimb?: BooleanLike;
  effectOrgans?: BooleanLike;
  effectBluespace?: BooleanLike;
  effectStealth?: BooleanLike;
  effectQuiet?: BooleanLike;
  effectMissile?: BooleanLike;
  effectCircle?: BooleanLike;
  effectBurst?: BooleanLike;
  effectReverse?: BooleanLike;
  reverse_option_list?: Record<string, BooleanLike> | [];
  effectTarget?: string | null;
  effectName?: BooleanLike;
  podName?: string;
  podDesc?: string;
  effectAnnounce?: BooleanLike;
  giveLauncher?: BooleanLike;
  numObjects?: number;
  fallingSound?: BooleanLike;
  landingSound?: string | BooleanLike | null;
  openingSound?: string | BooleanLike | null;
  leavingSound?: string | BooleanLike | null;
  soundVolume?: number;
};

type Preset = {
  id: string;
  title: string;
  hue: number;
};

type ReverseOption = {
  title: string;
  key?: string;
  icon: string;
};

type DelayEntry = {
  title: string;
  tooltip: string;
};

type SoundKey =
  | 'fallingSound'
  | 'landingSound'
  | 'openingSound'
  | 'leavingSound';

type SoundEntry = {
  title: string;
  act: SoundKey;
  tooltip: string;
};

type BooleanDataKey =
  | 'launchClone'
  | 'effectTarget'
  | 'effectStealth'
  | 'effectQuiet'
  | 'effectMissile'
  | 'effectBurst'
  | 'effectCircle'
  | 'effectShrapnel'
  | 'effectStun'
  | 'effectLimb'
  | 'effectOrgans';

type ChoiceDataKey =
  | 'launchChoice'
  | 'launchRandomItem'
  | 'effectBluespace'
  | 'effectAnnounce'
  | 'explosionChoice'
  | 'damageChoice';

type EffectItem =
  | {
      divider: true;
    }
  | {
      divider?: false;
      title: string;
      icon: string;
      act: string;
      details?: boolean;
      soloSelected?: BooleanDataKey;
      selected?: ChoiceDataKey;
      choiceNumber?: number;
    };

type EffectGroup = {
  list: EffectItem[];
  label: string;
  alt_label?: string;
  tooltipPosition: ComponentProps<typeof Button>['tooltipPosition'];
};

const podGreyStyle = {
  color: 'grey',
};

const REVERSE_OPTIONS: ReverseOption[] = [
  {
    title: 'Mobs',
    icon: 'user',
  },
  {
    title: 'Unanchored\nObjects',
    key: 'Unanchored',
    icon: 'cube',
  },
  {
    title: 'Anchored\nObjects',
    key: 'Anchored',
    icon: 'anchor',
  },
  {
    title: 'Under-Floor',
    key: 'Underfloor',
    icon: 'eye-slash',
  },
  {
    title: 'Wall-Mounted',
    key: 'Wallmounted',
    icon: 'link',
  },
  {
    title: 'Floors',
    icon: 'border-all',
  },
  {
    title: 'Walls',
    icon: 'square',
  },
  {
    title: 'Mechs',
    key: 'Mecha',
    icon: 'truck',
  },
];

const DELAYS: DelayEntry[] = [
  {
    title: 'Pre',
    tooltip: 'Time until pod gets to station',
  },
  {
    title: 'Fall',
    tooltip: 'Duration of pods\nfalling animation',
  },
  {
    title: 'Open',
    tooltip: 'Time it takes pod to open after landing',
  },
  {
    title: 'Exit',
    tooltip: 'Time for pod to\nleave after opening',
  },
];

const REV_DELAYS: DelayEntry[] = [
  {
    title: 'Pre',
    tooltip: 'Time until pod appears above dropoff point',
  },
  {
    title: 'Fall',
    tooltip: 'Duration of pods\nfalling animation',
  },
  {
    title: 'Open',
    tooltip: 'Time it takes pod to open after landing',
  },
  {
    title: 'Exit',
    tooltip: 'Time for pod to\nleave after opening',
  },
];

const SOUNDS: SoundEntry[] = [
  {
    title: 'Fall',
    act: 'fallingSound',
    tooltip: 'Plays while pod falls, timed\nto end when pod lands',
  },
  {
    title: 'Land',
    act: 'landingSound',
    tooltip: 'Plays after pod lands',
  },
  {
    title: 'Open',
    act: 'openingSound',
    tooltip: 'Plays when pod opens',
  },
  {
    title: 'Exit',
    act: 'leavingSound',
    tooltip: 'Plays when pod leaves',
  },
];

const STYLES = [
  { title: 'Standard' },
  { title: 'Advanced' },
  { title: 'Nanotrasen' },
  { title: 'Syndicate' },
  { title: 'Deathsquad' },
  { title: 'Cultist' },
  { title: 'Missile' },
  { title: 'Syndie Missile' },
  { title: 'Supply Box' },
  { title: 'Clown Pod' },
  { title: 'Fruit' },
  { title: 'Invisible' },
  { title: 'Gondola' },
  { title: 'Seethrough' },
];

const BAYS = [
  { title: '1' },
  { title: '2' },
  { title: '3' },
  { title: '4' },
  { title: 'ERT' },
];

const EFFECTS_LOAD: EffectItem[] = [
  {
    title: 'Launch All Turfs',
    icon: 'globe',
    choiceNumber: 0,
    selected: 'launchChoice',
    act: 'launchAll',
  },
  {
    title: 'Launch Turf Ordered',
    icon: 'sort-amount-down-alt',
    choiceNumber: 1,
    selected: 'launchChoice',
    act: 'launchOrdered',
  },
  {
    title: 'Pick Random Turf',
    icon: 'dice',
    choiceNumber: 2,
    selected: 'launchChoice',
    act: 'launchRandomTurf',
  },
  {
    divider: true,
  },
  {
    title: 'Launch Whole Turf',
    icon: 'expand',
    choiceNumber: 0,
    selected: 'launchRandomItem',
    act: 'launchWholeTurf',
  },
  {
    title: 'Pick Random Item',
    icon: 'dice',
    choiceNumber: 1,
    selected: 'launchRandomItem',
    act: 'launchRandomItem',
  },
  {
    divider: true,
  },
  {
    title: 'Clone',
    icon: 'clone',
    soloSelected: 'launchClone',
    act: 'launchClone',
  },
];

const EFFECTS_NORMAL: EffectItem[] = [
  {
    title: 'Specific Target',
    icon: 'user-check',
    soloSelected: 'effectTarget',
    act: 'effectTarget',
  },
  {
    title: 'Pod Stays',
    icon: 'hand-paper',
    choiceNumber: 0,
    selected: 'effectBluespace',
    act: 'effectBluespace',
  },
  {
    title: 'Stealth',
    icon: 'user-ninja',
    soloSelected: 'effectStealth',
    act: 'effectStealth',
  },
  {
    title: 'Quiet',
    icon: 'volume-mute',
    soloSelected: 'effectQuiet',
    act: 'effectQuiet',
  },
  {
    title: 'Missile Mode',
    icon: 'rocket',
    soloSelected: 'effectMissile',
    act: 'effectMissile',
  },
  {
    title: 'Burst Launch',
    icon: 'certificate',
    soloSelected: 'effectBurst',
    act: 'effectBurst',
  },
  {
    title: 'Any Descent Angle',
    icon: 'ruler-combined',
    soloSelected: 'effectCircle',
    act: 'effectCircle',
  },
  {
    title: 'No Ghost Alert\n(If you dont want to\nentertain bored ghosts)',
    icon: 'ghost',
    choiceNumber: 0,
    selected: 'effectAnnounce',
    act: 'effectAnnounce',
  },
];

const EFFECTS_HARM: EffectItem[] = [
  {
    title: 'Explosion Custom',
    icon: 'bomb',
    choiceNumber: 1,
    selected: 'explosionChoice',
    act: 'explosionCustom',
  },
  {
    title: 'Adminbus Explosion\nWhat are they gonna do, ban you?',
    icon: 'bomb',
    choiceNumber: 2,
    selected: 'explosionChoice',
    act: 'explosionBus',
  },
  {
    divider: true,
  },
  {
    title: 'Custom Damage',
    icon: 'skull',
    choiceNumber: 1,
    selected: 'damageChoice',
    act: 'damageCustom',
  },
  {
    title: 'Gib',
    icon: 'skull-crossbones',
    choiceNumber: 2,
    selected: 'damageChoice',
    act: 'damageGib',
  },
  {
    divider: true,
  },
  {
    title: 'Projectile Cloud',
    details: true,
    icon: 'cloud-meatball',
    soloSelected: 'effectShrapnel',
    act: 'effectShrapnel',
  },
  {
    title: 'Stun',
    icon: 'sun',
    soloSelected: 'effectStun',
    act: 'effectStun',
  },
  {
    title: 'Delimb',
    icon: 'socks',
    soloSelected: 'effectLimb',
    act: 'effectLimb',
  },
  {
    title: 'Yeet Organs',
    icon: 'book-dead',
    soloSelected: 'effectOrgans',
    act: 'effectOrgans',
  },
];

const EFFECTS_ALL: EffectGroup[] = [
  {
    list: EFFECTS_LOAD,
    label: 'Load From',
    alt_label: 'Load',
    tooltipPosition: 'right',
  },
  {
    list: EFFECTS_NORMAL,
    label: 'Normal Effects',
    tooltipPosition: 'bottom',
  },
  {
    list: EFFECTS_HARM,
    label: 'Harmful Effects',
    tooltipPosition: 'bottom',
  },
];

export const CentcomPodLauncher = () => {
  const [compact, setCompact] = useState(false);
  const [tabPageIndex, setTabPageIndex] = useState(1);

  return (
    <Window
      key={`CPL_${compact}`}
      title={
        compact
          ? 'Use against Helen Weinstein'
          : 'Supply Pod Menu (Use against Helen Weinstein)'
      }
      width={compact ? 435 : 730}
      height={compact ? 360 : 440}
    >
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item shrink={0}>
            <PodStatusPage
              compact={compact}
              onToggleCompact={() => setCompact((prev) => !prev)}
            />
          </Stack.Item>
          <Stack.Item grow>
            <Stack fill>
              <Stack.Item grow shrink={0} basis="14.1em">
                <Stack fill vertical>
                  <Stack.Item grow>
                    <PresetsPage />
                  </Stack.Item>
                  <Stack.Item>
                    <ReverseMenu
                      tabPageIndex={tabPageIndex}
                      onSetTabPageIndex={setTabPageIndex}
                    />
                  </Stack.Item>
                  <Stack.Item>
                    <Section>
                      <LaunchPage compact={compact} />
                    </Section>
                  </Stack.Item>
                </Stack>
              </Stack.Item>
              {!compact && (
                <Stack.Item grow={3}>
                  <ViewTabHolder
                    tabPageIndex={tabPageIndex}
                    onSetTabPageIndex={setTabPageIndex}
                  />
                </Stack.Item>
              )}
              <Stack.Item basis="8em">
                <Stack fill vertical>
                  <Stack.Item>
                    <Bays />
                  </Stack.Item>
                  <Stack.Item grow>
                    <Timing />
                  </Stack.Item>
                  {!compact && (
                    <Stack.Item>
                      <Sounds />
                    </Stack.Item>
                  )}
                </Stack>
              </Stack.Item>
              <Stack.Item basis="11em">
                <StylePage />
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};

const TabPod = () => {
  return (
    <Box color="label">
      Note: You can right click on this
      <br />
      blueprint pod and edit vars directly
    </Box>
  );
};

const TabBay = () => {
  const { act, data } = useBackend<CentcomPodLauncherData>();
  const oldAreaLabel =
    typeof data.oldArea === 'string' && data.oldArea
      ? data.oldArea.substring(0, 17)
      : 'Go Back';

  return (
    <>
      <Button icon="street-view" onClick={() => act('teleportCentcom')}>
        Teleport
      </Button>
      <Button
        disabled={!data.oldArea}
        icon="undo-alt"
        onClick={() => act('teleportBack')}
      >
        {oldAreaLabel}
      </Button>
    </>
  );
};

const TabDrop = () => {
  const { act, data } = useBackend<CentcomPodLauncherData>();
  const oldAreaLabel =
    typeof data.oldArea === 'string' && data.oldArea
      ? data.oldArea.substring(0, 17)
      : 'Go Back';

  return (
    <>
      <Button icon="street-view" onClick={() => act('teleportDropoff')}>
        Teleport
      </Button>
      <Button
        disabled={!data.oldArea}
        icon="undo-alt"
        onClick={() => act('teleportBack')}
      >
        {oldAreaLabel}
      </Button>
    </>
  );
};

const TABPAGES = [
  {
    title: 'View Pod',
    component: TabPod,
  },
  {
    title: 'View Bay',
    component: TabBay,
  },
  {
    title: 'View Dropoff Location',
    component: TabDrop,
  },
];

type ViewTabHolderProps = {
  tabPageIndex: number;
  onSetTabPageIndex: (index: number) => void;
};

const ViewTabHolder = ({
  tabPageIndex,
  onSetTabPageIndex,
}: ViewTabHolderProps) => {
  const { act, data } = useBackend<CentcomPodLauncherData>();
  const { mapRef } = data;
  const canViewDropoff = Boolean(data.customDropoff && data.effectReverse);
  const safeTabIndex =
    tabPageIndex === 2 && !canViewDropoff
      ? 1
      : tabPageIndex >= 0 && tabPageIndex < TABPAGES.length
        ? tabPageIndex
        : 1;
  const TabPageComponent = TABPAGES[safeTabIndex].component;

  return (
    <Section
      fill
      title="View"
      buttons={
        <>
          {canViewDropoff && (
            <Button
              inline
              color="transparent"
              tooltip="View Dropoff Location"
              icon="arrow-circle-down"
              selected={safeTabIndex === 2}
              onClick={() => {
                onSetTabPageIndex(2);
                act('tabSwitch', { tabIndex: 2 });
              }}
            />
          )}
          <Button
            inline
            color="transparent"
            tooltip="View Pod"
            icon="rocket"
            selected={safeTabIndex === 0}
            onClick={() => {
              onSetTabPageIndex(0);
              act('tabSwitch', { tabIndex: 0 });
            }}
          />
          <Button
            inline
            color="transparent"
            tooltip="View Source Bay"
            icon="th"
            selected={safeTabIndex === 1}
            onClick={() => {
              onSetTabPageIndex(1);
              act('tabSwitch', { tabIndex: 1 });
            }}
          />
          <span style={podGreyStyle}>|</span>
          {canViewDropoff && (
            <Button
              inline
              color="transparent"
              icon="lightbulb"
              selected={data.renderLighting}
              tooltip="Render Lighting for the dropoff view"
              onClick={() => {
                act('renderLighting');
                act('refreshView');
              }}
            />
          )}
          <Button
            inline
            color="transparent"
            icon="sync-alt"
            tooltip="Refresh view window in case it breaks"
            onClick={() => {
              onSetTabPageIndex(safeTabIndex);
              act('refreshView');
            }}
          />
        </>
      }
    >
      <Stack fill vertical>
        <Stack.Item>
          <TabPageComponent />
        </Stack.Item>
        <Stack.Item grow>
          <ByondUi
            height="100%"
            params={{
              zoom: 0,
              id: mapRef,
              type: 'map',
            }}
          />
        </Stack.Item>
      </Stack>
    </Section>
  );
};

type PodStatusPageProps = {
  compact: boolean;
  onToggleCompact: () => void;
};

const PodStatusPage = ({ compact, onToggleCompact }: PodStatusPageProps) => {
  const { act, data } = useBackend<CentcomPodLauncherData>();

  return (
    <Section fill width="100%">
      <Stack>
        {EFFECTS_ALL.map((group, i) => (
          <Fragment key={group.label}>
            <Stack.Item>
              <Box bold color="label" mb={1}>
                {compact && group.alt_label ? group.alt_label : group.label}:
              </Box>
              <Box>
                {group.list.map((effect, j) => {
                  if (effect.divider) {
                    return (
                      <span key={`divider-${i}-${j}`} style={podGreyStyle}>
                        <b>|</b>
                      </span>
                    );
                  }
                  const isSelected = effect.soloSelected
                    ? Boolean(data[effect.soloSelected])
                    : effect.selected !== undefined &&
                      Number(data[effect.selected]) === effect.choiceNumber;
                  const tooltip = effect.details
                    ? data.effectShrapnel
                      ? `${effect.title}\n${data.shrapnelType ?? ''}\nMagnitude:${data.shrapnelMagnitude ?? 0}`
                      : effect.title
                    : effect.title;
                  return (
                    <Button
                      key={effect.act}
                      tooltip={tooltip}
                      tooltipPosition={group.tooltipPosition}
                      icon={effect.icon}
                      selected={isSelected}
                      onClick={() => act(effect.act)}
                      style={{
                        verticalAlign: 'middle',
                        marginLeft: j !== 0 ? '1px' : '0px',
                        marginRight:
                          j !== group.list.length - 1 ? '1px' : '0px',
                        borderRadius: '5px',
                      }}
                    />
                  );
                })}
              </Box>
            </Stack.Item>
            <Stack.Divider />
          </Fragment>
        ))}
        <Stack.Item>
          <Box color="label" mb={1}>
            <b>Extras:</b>
          </Box>
          <Box>
            <Button
              m={0}
              inline
              color="transparent"
              icon="list-alt"
              tooltip="Game Panel"
              tooltipPosition="top-start"
              onClick={() => act('gamePanel')}
            />
            <Button
              inline
              m={0}
              color="transparent"
              icon="hammer"
              tooltip="Build Mode"
              tooltipPosition="top-start"
              onClick={() => act('buildMode')}
            />
            {compact ? (
              <Button
                inline
                m={0}
                color="transparent"
                icon="expand"
                tooltip="Maximize"
                tooltipPosition="top-start"
                onClick={() => {
                  onToggleCompact();
                  act('refreshView');
                }}
              />
            ) : (
              <Button
                m={0}
                inline
                color="transparent"
                icon="compress"
                tooltip="Compact mode"
                tooltipPosition="top-start"
                onClick={onToggleCompact}
              />
            )}
          </Box>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

type ReverseMenuProps = {
  tabPageIndex: number;
  onSetTabPageIndex: (index: number) => void;
};

const ReverseMenu = ({ tabPageIndex, onSetTabPageIndex }: ReverseMenuProps) => {
  const { act, data } = useBackend<CentcomPodLauncherData>();
  const reverseOptions: Record<string, BooleanLike> =
    data.reverse_option_list && !Array.isArray(data.reverse_option_list)
      ? data.reverse_option_list
      : {};

  return (
    <Section
      fill
      height="100%"
      title="Reverse"
      buttons={
        <Button
          icon={data.effectReverse ? 'toggle-on' : 'toggle-off'}
          selected={data.effectReverse}
          tooltip="Doesn't send items. After landing, returns to dropoff turf (or bay if none specified)."
          tooltipPosition="top-start"
          onClick={() => {
            act('effectReverse');
            if (tabPageIndex === 2) {
              onSetTabPageIndex(1);
              act('tabSwitch', { tabIndex: 1 });
            }
          }}
        />
      }
    >
      {!!data.effectReverse && (
        <Stack fill vertical>
          <Stack.Item maxHeight="20px">
            <Button
              selected={data.picking_dropoff_turf}
              disabled={!data.effectReverse}
              tooltip="Where reverse pods go after landing"
              tooltipPosition="bottom-end"
              onClick={() => act('pickDropoffTurf')}
            >
              Dropoff Turf
            </Button>
            <Button
              inline
              icon="trash"
              disabled={!data.customDropoff}
              tooltip="Clears the custom dropoff location. Reverse pods will instead dropoff at the selected bay."
              tooltipPosition="bottom"
              onClick={() => {
                act('clearDropoffTurf');
                if (tabPageIndex === 2) {
                  onSetTabPageIndex(1);
                  act('tabSwitch', { tabIndex: 1 });
                }
              }}
            />
          </Stack.Item>
          <Stack.Divider />
          <Stack.Item maxHeight="20px">
            {REVERSE_OPTIONS.map((option) => {
              const optionKey = option.key ?? option.title;
              return (
                <Button
                  key={optionKey}
                  inline
                  icon={option.icon}
                  disabled={!data.effectReverse}
                  selected={reverseOptions[optionKey]}
                  tooltip={option.title}
                  onClick={() =>
                    act('reverseOption', {
                      reverseOption: optionKey,
                    })
                  }
                />
              );
            })}
          </Stack.Item>
        </Stack>
      )}
    </Section>
  );
};

const PresetsPage = () => {
  const { act, data } = useBackend<CentcomPodLauncherData>();
  const [presets, setPresets] = useState<Preset[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [settingName, setSettingName] = useState(false);
  const [newNameText, setNewNameText] = useState('');
  const [hue, setHue] = useState(0);

  useEffect(() => {
    let active = true;
    storage
      .get('podlauncher_presetlist')
      .then((loaded) => {
        if (!active) {
          return;
        }
        if (Array.isArray(loaded)) {
          const validPresets = loaded.filter(
            (entry): entry is Preset =>
              Boolean(entry) &&
              typeof entry === 'object' &&
              typeof entry.id === 'string' &&
              typeof entry.title === 'string',
          );
          setPresets(validPresets);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const saveDataToPreset = (id: string | null, presetData: object) => {
    if (!id) {
      return;
    }
    storage.set(`podlauncher_preset_${id}`, presetData).catch(() => undefined);
  };

  const loadDataFromPreset = async (id: string | null) => {
    if (!id) {
      return;
    }
    try {
      const payload = await storage.get(`podlauncher_preset_${id}`);
      if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
        act('loadDataFromPreset', { payload });
      }
    } catch {
      // Ignore storage read failures
    }
  };

  const createNewPreset = (
    presetName: string,
    presetHue: number,
    presetData: object,
  ) => {
    const id = createUuid();
    const entry: Preset = { id, title: presetName, hue: presetHue };
    const nextPresets = [...presets, entry];
    setPresets(nextPresets);
    setSelectedPreset(id);
    storage.set('podlauncher_presetlist', nextPresets).catch(() => undefined);
    saveDataToPreset(id, presetData);
  };

  const deletePreset = (deleteId: string | null) => {
    if (!deleteId) {
      return;
    }
    const nextPresets = presets.filter((preset) => preset.id !== deleteId);
    setPresets(nextPresets);
    if (selectedPreset === deleteId) {
      setSelectedPreset(null);
    }
    storage.set('podlauncher_presetlist', nextPresets).catch(() => undefined);
    storage.remove(`podlauncher_preset_${deleteId}`).catch(() => undefined);
  };

  return (
    <Section
      scrollable
      fill
      title="Presets"
      buttons={
        <>
          {!settingName && (
            <Button
              color="transparent"
              icon="plus"
              tooltip="New Preset"
              onClick={() => setSettingName(true)}
            />
          )}
          <Button
            inline
            color="transparent"
            icon="download"
            disabled={!selectedPreset}
            tooltip="Saves preset"
            tooltipPosition="bottom"
            onClick={() => saveDataToPreset(selectedPreset, data)}
          />
          <Button
            inline
            color="transparent"
            icon="upload"
            disabled={!selectedPreset}
            tooltip="Loads preset"
            onClick={() => loadDataFromPreset(selectedPreset)}
          />
          <Button
            inline
            color="transparent"
            icon="trash"
            disabled={!selectedPreset}
            tooltip="Deletes the selected preset"
            tooltipPosition="bottom-start"
            onClick={() => deletePreset(selectedPreset)}
          />
        </>
      }
    >
      {settingName && (
        <>
          <Button
            inline
            icon="check"
            tooltip="Confirm"
            tooltipPosition="right"
            onClick={() => {
              createNewPreset(newNameText, hue, data);
              setNewNameText('');
              setSettingName(false);
            }}
          />
          <Button
            inline
            icon="window-close"
            tooltip="Cancel"
            onClick={() => {
              setNewNameText('');
              setSettingName(false);
            }}
          />
          <Box inline color="label">
            {' '}
            Hue:{' '}
          </Box>
          <NumberInput
            inline
            animated
            width="40px"
            step={5}
            stepPixelSize={5}
            value={hue}
            minValue={0}
            maxValue={360}
            onChange={(value) => setHue(value)}
          />
          <Input
            inline
            autoFocus
            placeholder="Preset Name"
            value={newNameText}
            onChange={(value) => setNewNameText(value)}
          />
          <Divider />
        </>
      )}
      {presets.length === 0 && (
        <span style={podGreyStyle}>
          Click [+] to define a new preset. They are persistent across
          rounds/servers!
        </span>
      )}
      {presets.map((preset) => (
        <Button
          key={preset.id}
          width="100%"
          backgroundColor={`hsl(${preset.hue}, 50%, 50%)`}
          onClick={() => setSelectedPreset(preset.id)}
          style={
            selectedPreset === preset.id
              ? {
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: `hsl(${preset.hue}, 80%, 80%)`,
                }
              : undefined
          }
        >
          {preset.title}
        </Button>
      ))}
      <span style={podGreyStyle}>
        <br />
        <br />
        NOTE: Custom sounds from outside the base game files will not save! :(
      </span>
    </Section>
  );
};

type LaunchPageProps = {
  compact: boolean;
};

const LaunchPage = ({ compact }: LaunchPageProps) => {
  const { act, data } = useBackend<CentcomPodLauncherData>();
  return (
    <Button
      fluid
      textAlign="center"
      tooltip="You should know what the Codex Astartes says about this"
      selected={data.giveLauncher}
      tooltipPosition="top"
      onClick={() => act('giveLauncher')}
    >
      <Box bold fontSize="1.4em" lineHeight={compact ? 1.5 : 3}>
        LAUNCH
      </Box>
    </Button>
  );
};

const StylePage = () => {
  const { act, data } = useBackend<CentcomPodLauncherData>();
  const styleChoice = data.styleChoice ?? 1;

  return (
    <Section
      fill
      scrollable
      title="Style"
      buttons={
        <Button
          color="transparent"
          icon="edit"
          selected={data.effectName}
          tooltip="Edit pod's name/desc."
          tooltipPosition="bottom-start"
          onClick={() => act('effectName')}
        >
          Name
        </Button>
      }
    >
      {STYLES.map((page, i) => (
        <Button
          key={page.title}
          width="45px"
          height="45px"
          tooltipPosition={
            i >= STYLES.length - 2
              ? i % 2 === 1
                ? 'top-start'
                : 'top-end'
              : i % 2 === 1
                ? 'bottom-start'
                : 'bottom-end'
          }
          tooltip={page.title}
          style={{
            verticalAlign: 'middle',
            marginRight: '5px',
            borderRadius: '20px',
          }}
          selected={styleChoice - 1 === i}
          onClick={() => act('setStyle', { style: i })}
        >
          <Box
            className={classes(['supplypods64x64', `pod_asset${i + 1}`])}
            style={{
              transform: 'rotate(45deg) translate(-25%,-10%)',
              pointerEvents: 'none',
            }}
          />
        </Button>
      ))}
    </Section>
  );
};

const Bays = () => {
  const { act, data } = useBackend<CentcomPodLauncherData>();

  return (
    <Section
      fill
      title="Bay"
      buttons={
        <>
          <Button
            icon="trash"
            color="transparent"
            tooltip="Clears everything from the selected bay"
            tooltipPosition="bottom-end"
            onClick={() => act('clearBay')}
          />
          <Button
            icon="question"
            color="transparent"
            tooltip='Each option corresponds to an area on centcom. Launched pods will be filled with items in these areas according to the "Load from Bay" options at the top left.'
            tooltipPosition="bottom-end"
          />
        </>
      }
    >
      {BAYS.map((bay, i) => (
        <Button
          key={bay.title}
          tooltipPosition="bottom-end"
          selected={String(data.bayNumber ?? '') === String(i + 1)}
          onClick={() => act('switchBay', { bayNumber: String(i + 1) })}
        >
          {bay.title}
        </Button>
      ))}
    </Section>
  );
};

const Timing = () => {
  const { act, data } = useBackend<CentcomPodLauncherData>();

  return (
    <Section
      fill
      title="Time"
      buttons={
        <>
          <Button
            icon="undo"
            color="transparent"
            tooltip="Reset all pod timings/delays"
            tooltipPosition="bottom-end"
            onClick={() => act('resetTiming')}
          />
          <Button
            icon={data.custom_rev_delay ? 'toggle-on' : 'toggle-off'}
            selected={data.custom_rev_delay}
            disabled={!data.effectReverse}
            color="transparent"
            tooltip="Toggle Reverse Delays. Note: Top set is normal delays, bottom set is reversing pod's delays"
            tooltipPosition="bottom-end"
            onClick={() => act('toggleRevDelays')}
          />
        </>
      }
    >
      <DelayHelper delayList={DELAYS} />
      {!!data.custom_rev_delay && (
        <>
          <Divider />
          <DelayHelper delayList={REV_DELAYS} reverse />
        </>
      )}
    </Section>
  );
};

type DelayHelperProps = {
  delayList: DelayEntry[];
  reverse?: boolean;
};

const DelayHelper = ({ delayList, reverse = false }: DelayHelperProps) => {
  const { act, data } = useBackend<CentcomPodLauncherData>();
  const delays: Record<string, number> =
    data.delays && !Array.isArray(data.delays) ? data.delays : {};
  const revDelays: Record<string, number> =
    data.rev_delays && !Array.isArray(data.rev_delays) ? data.rev_delays : {};
  const activeDelays = reverse ? revDelays : delays;

  return (
    <LabeledControls wrap>
      {delayList.map((delay, i) => {
        const delaySeconds = (activeDelays[String(i + 1)] ?? 0) / 10;
        return (
          <LabeledControls.Item
            key={delay.title}
            label={data.custom_rev_delay ? '' : delay.title}
          >
            <Knob
              inline
              step={0.02}
              size={data.custom_rev_delay ? 0.75 : 1}
              value={delaySeconds}
              unclamped
              minValue={0}
              maxValue={10}
              unit="s"
              format={(value) => toFixed(value, 2)}
              color={delaySeconds > 10 ? 'orange' : undefined}
              tickWhileDragging
              onChange={(_e, value) =>
                act('editTiming', {
                  timer: String(i + 1),
                  value: Math.max(value, 0),
                  reverse,
                })
              }
            />
          </LabeledControls.Item>
        );
      })}
    </LabeledControls>
  );
};

const Sounds = () => {
  const { act, data } = useBackend<CentcomPodLauncherData>();

  return (
    <Section
      fill
      title="Sounds"
      buttons={
        <Button
          icon="volume-up"
          color="transparent"
          selected={data.soundVolume !== data.defaultSoundVolume}
          tooltip={`Sound Volume: ${data.soundVolume ?? 0}`}
          onClick={() => act('soundVolume')}
        />
      }
    >
      {SOUNDS.map((sound) => (
        <Button
          key={sound.act}
          tooltip={sound.tooltip}
          tooltipPosition="top-end"
          selected={Boolean(data[sound.act])}
          onClick={() => act(sound.act)}
        >
          {sound.title}
        </Button>
      ))}
    </Section>
  );
};
