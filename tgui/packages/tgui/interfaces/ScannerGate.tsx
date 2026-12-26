import { ComponentType } from 'react';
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
import { InterfaceLockNoticeBox } from './common/InterfaceLockNoticeBox';

type ScannerGateData = {
  locked?: BooleanLike;
  siliconUser?: BooleanLike;
  scan_mode?: string;
  reverse?: BooleanLike;
  nanite_cloud?: number;
  disease_threshold?: string;
  target_species?: string;
  target_nutrition?: number;
};

const DISEASE_THRESHOLD_LIST = [
  'Positive',
  'Harmless',
  'Minor',
  'Medium',
  'Harmful',
  'Dangerous',
  'BIOHAZARD',
] as const;

const TARGET_SPECIES_LIST = [
  {
    name: 'Human',
    value: 'human',
  },
  {
    name: 'Lizardperson',
    value: 'lizard',
  },
  {
    name: 'Flyperson',
    value: 'fly',
  },
  {
    name: 'Felinid',
    value: 'felinid',
  },
  {
    name: 'Plasmaman',
    value: 'plasma',
  },
  {
    name: 'Mothperson',
    value: 'moth',
  },
  {
    name: 'Jellyperson',
    value: 'jelly',
  },
  {
    name: 'Podperson',
    value: 'pod',
  },
  {
    name: 'Golem',
    value: 'golem',
  },
  {
    name: 'Zombie',
    value: 'zombie',
  },
  {
    name: 'Beeperson',
    value: 'Bee',
  },
] as const;

const TARGET_NUTRITION_LIST = [
  {
    name: 'Starving',
    value: 150,
  },
  {
    name: 'Obese',
    value: 600,
  },
] as const;

export const ScannerGate = () => {
  const { act, data } = useBackend<ScannerGateData>();

  return (
    <Window width={400} height={300}>
      <Window.Content scrollable>
        <InterfaceLockNoticeBox onLockStatusChange={() => act('toggle_lock')} />
        {!data.locked && <ScannerGateControl />}
      </Window.Content>
    </Window>
  );
};

type RouteEntry = {
  title: string;
  component: () => ComponentType;
};

const SCANNER_GATE_ROUTES: Record<string, RouteEntry> = {
  Off: {
    title: 'Scanner Mode: Off',
    component: () => ScannerGateOff,
  },
  Wanted: {
    title: 'Scanner Mode: Wanted',
    component: () => ScannerGateWanted,
  },
  Guns: {
    title: 'Scanner Mode: Guns',
    component: () => ScannerGateGuns,
  },
  Mindshield: {
    title: 'Scanner Mode: Mindshield',
    component: () => ScannerGateMindshield,
  },
  Disease: {
    title: 'Scanner Mode: Disease',
    component: () => ScannerGateDisease,
  },
  Species: {
    title: 'Scanner Mode: Species',
    component: () => ScannerGateSpecies,
  },
  Nutrition: {
    title: 'Scanner Mode: Nutrition',
    component: () => ScannerGateNutrition,
  },
  Nanites: {
    title: 'Scanner Mode: Nanites',
    component: () => ScannerGateNanites,
  },
};

const ScannerGateControl = () => {
  const { act, data } = useBackend<ScannerGateData>();
  const scanMode = data.scan_mode || 'Off';
  const route = SCANNER_GATE_ROUTES[scanMode] || SCANNER_GATE_ROUTES.Off;
  const Component = route.component();

  return (
    <Section
      title={route.title}
      buttons={
        scanMode !== 'Off' && (
          <Button
            icon="arrow-left"
            onClick={() => act('set_mode', { new_mode: 'Off' })}
          >
            Back
          </Button>
        )
      }
    >
      <Component />
    </Section>
  );
};

const ScannerGateOff = () => {
  const { act } = useBackend<ScannerGateData>();

  return (
    <>
      <Box mb={2}>Select a scanning mode below.</Box>
      <Box>
        <Button onClick={() => act('set_mode', { new_mode: 'Wanted' })}>
          Wanted
        </Button>
        <Button onClick={() => act('set_mode', { new_mode: 'Guns' })}>
          Guns
        </Button>
        <Button onClick={() => act('set_mode', { new_mode: 'Mindshield' })}>
          Mindshield
        </Button>
        <Button onClick={() => act('set_mode', { new_mode: 'Disease' })}>
          Disease
        </Button>
        <Button onClick={() => act('set_mode', { new_mode: 'Species' })}>
          Species
        </Button>
        <Button onClick={() => act('set_mode', { new_mode: 'Nutrition' })}>
          Nutrition
        </Button>
        <Button onClick={() => act('set_mode', { new_mode: 'Nanites' })}>
          Nanites
        </Button>
      </Box>
    </>
  );
};

const ScannerGateWanted = () => {
  const { data } = useBackend<ScannerGateData>();
  const { reverse } = data;

  return (
    <>
      <Box mb={2}>
        Trigger if the person scanned {reverse ? 'does not have' : 'has'} any
        warrants for their arrest.
      </Box>
      <ScannerGateMode />
    </>
  );
};

const ScannerGateGuns = () => {
  const { data } = useBackend<ScannerGateData>();
  const { reverse } = data;

  return (
    <>
      <Box mb={2}>
        Trigger if the person scanned {reverse ? 'does not have' : 'has'} any
        guns.
      </Box>
      <ScannerGateMode />
    </>
  );
};

const ScannerGateMindshield = () => {
  const { data } = useBackend<ScannerGateData>();
  const { reverse } = data;

  return (
    <>
      <Box mb={2}>
        Trigger if the person scanned {reverse ? 'does not have' : 'has'} a
        mindshield.
      </Box>
      <ScannerGateMode />
    </>
  );
};

const ScannerGateDisease = () => {
  const { act, data } = useBackend<ScannerGateData>();
  const { reverse, disease_threshold = 'Minor' } = data;

  return (
    <>
      <Box mb={2}>
        Trigger if the person scanned {reverse ? 'does not have' : 'has'} a
        disease equal or worse than {disease_threshold}.
      </Box>
      <Box mb={2}>
        {DISEASE_THRESHOLD_LIST.map((threshold) => (
          <Button.Checkbox
            key={threshold}
            checked={threshold === disease_threshold}
            onClick={() =>
              act('set_disease_threshold', {
                new_threshold: threshold,
              })
            }
          >
            {threshold}
          </Button.Checkbox>
        ))}
      </Box>
      <ScannerGateMode />
    </>
  );
};

const ScannerGateSpecies = () => {
  const { act, data } = useBackend<ScannerGateData>();
  const { reverse, target_species = 'human' } = data;
  const species = TARGET_SPECIES_LIST.find(
    (entry) => entry.value === target_species,
  );

  return (
    <>
      <Box mb={2}>
        Trigger if the person scanned is {reverse ? 'not ' : ''}of the{' '}
        {species?.name || target_species} species.
        {target_species === 'zombie' &&
          ' All zombie types will be detected, including dormant zombies.'}
      </Box>
      <Box mb={2}>
        {TARGET_SPECIES_LIST.map((entry) => (
          <Button.Checkbox
            key={entry.value}
            checked={entry.value === target_species}
            onClick={() =>
              act('set_target_species', {
                new_species: entry.value,
              })
            }
          >
            {entry.name}
          </Button.Checkbox>
        ))}
      </Box>
      <ScannerGateMode />
    </>
  );
};

const ScannerGateNutrition = () => {
  const { act, data } = useBackend<ScannerGateData>();
  const { reverse, target_nutrition = 600 } = data;
  const nutrition = TARGET_NUTRITION_LIST.find(
    (entry) => entry.value === target_nutrition,
  );

  return (
    <>
      <Box mb={2}>
        Trigger if the person scanned {reverse ? 'does not have' : 'has'} the{' '}
        {nutrition?.name || 'Unknown'} nutrition level.
      </Box>
      <Box mb={2}>
        {TARGET_NUTRITION_LIST.map((entry) => (
          <Button.Checkbox
            key={entry.name}
            checked={entry.value === target_nutrition}
            onClick={() =>
              act('set_target_nutrition', {
                new_nutrition: entry.name,
              })
            }
          >
            {entry.name}
          </Button.Checkbox>
        ))}
      </Box>
      <ScannerGateMode />
    </>
  );
};

const ScannerGateNanites = () => {
  const { act, data } = useBackend<ScannerGateData>();
  const { reverse, nanite_cloud = 1 } = data;

  return (
    <>
      <Box mb={2}>
        Trigger if the person scanned {reverse ? 'does not have' : 'has'} nanite
        cloud {nanite_cloud}.
      </Box>
      <Box mb={2}>
        <LabeledList>
          <LabeledList.Item label="Cloud ID">
            <NumberInput
              value={nanite_cloud}
              width="65px"
              step={1}
              minValue={1}
              maxValue={100}
              stepPixelSize={2}
              onChange={(value) =>
                act('set_nanite_cloud', {
                  new_cloud: value,
                })
              }
            />
          </LabeledList.Item>
        </LabeledList>
      </Box>
      <ScannerGateMode />
    </>
  );
};

const ScannerGateMode = () => {
  const { act, data } = useBackend<ScannerGateData>();
  const { reverse } = data;

  return (
    <LabeledList>
      <LabeledList.Item label="Scanning Mode">
        <Button
          icon={reverse ? 'random' : 'long-arrow-alt-right'}
          color={reverse ? 'bad' : 'good'}
          onClick={() => act('toggle_reverse')}
        >
          {reverse ? 'Inverted' : 'Default'}
        </Button>
      </LabeledList.Item>
    </LabeledList>
  );
};
