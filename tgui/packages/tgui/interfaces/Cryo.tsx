import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DamageKey = 'bruteLoss' | 'oxyLoss' | 'toxLoss' | 'fireLoss';

type CryoOccupant = {
  name?: string;
  stat?: string;
  statstate?: string;
  health?: number;
  maxHealth?: number;
  minHealth?: number;
  bruteLoss?: number;
  oxyLoss?: number;
  toxLoss?: number;
  fireLoss?: number;
  bodyTemperature?: number;
  temperaturestatus?: string;
};

type BeakerReagent = {
  name: string;
  volume: number;
};

type CryoData = {
  isOperating: BooleanLike;
  hasOccupant: BooleanLike;
  isOpen: BooleanLike;
  autoEject: BooleanLike;
  occupant?: CryoOccupant;
  cellTemperature: number;
  isBeakerLoaded: BooleanLike;
  beakerContents?: BeakerReagent[];
};

const damageTypes: { label: string; type: DamageKey }[] = [
  {
    label: 'Brute',
    type: 'bruteLoss',
  },
  {
    label: 'Respiratory',
    type: 'oxyLoss',
  },
  {
    label: 'Toxin',
    type: 'toxLoss',
  },
  {
    label: 'Burn',
    type: 'fireLoss',
  },
];

export const Cryo = () => {
  return (
    <Window width={400} height={550}>
      <Window.Content scrollable>
        <CryoContent />
      </Window.Content>
    </Window>
  );
};

const CryoContent = () => {
  const { act, data } = useBackend<CryoData>();
  const occupant = data.occupant || {};
  const beakerContents = data.beakerContents || [];
  const health = occupant.health ?? 0;
  const maxHealth = occupant.maxHealth || 1;

  return (
    <>
      <Section title="Occupant">
        <LabeledList>
          <LabeledList.Item label="Occupant">
            {occupant.name || 'No Occupant'}
          </LabeledList.Item>
          {!!data.hasOccupant && (
            <>
              <LabeledList.Item label="State" color={occupant.statstate}>
                {occupant.stat}
              </LabeledList.Item>
              <LabeledList.Item
                label="Temperature"
                color={occupant.temperaturestatus}
              >
                <AnimatedNumber value={occupant.bodyTemperature ?? 0} />
                {' K'}
              </LabeledList.Item>
              <LabeledList.Item label="Health">
                <ProgressBar
                  value={health / maxHealth}
                  color={health > 0 ? 'good' : 'average'}
                >
                  <AnimatedNumber value={health} />
                </ProgressBar>
              </LabeledList.Item>
              {damageTypes.map((damageType) => {
                const value = occupant[damageType.type] ?? 0;
                return (
                  <LabeledList.Item
                    key={damageType.type}
                    label={damageType.label}
                  >
                    <ProgressBar value={value / 100}>
                      <AnimatedNumber value={value} />
                    </ProgressBar>
                  </LabeledList.Item>
                );
              })}
            </>
          )}
        </LabeledList>
      </Section>
      <Section title="Cell">
        <LabeledList>
          <LabeledList.Item label="Power">
            <Button
              icon={data.isOperating ? 'power-off' : 'times'}
              disabled={Boolean(data.isOpen)}
              color={data.isOperating ? 'green' : undefined}
              onClick={() => act('power')}
            >
              {data.isOperating ? 'On' : 'Off'}
            </Button>
          </LabeledList.Item>
          <LabeledList.Item label="Temperature">
            <AnimatedNumber value={data.cellTemperature} /> K
          </LabeledList.Item>
          <LabeledList.Item label="Door">
            <Button
              icon={data.isOpen ? 'unlock' : 'lock'}
              onClick={() => act('door')}
            >
              {data.isOpen ? 'Open' : 'Closed'}
            </Button>
            <Button
              icon={data.autoEject ? 'sign-out-alt' : 'sign-in-alt'}
              onClick={() => act('autoeject')}
            >
              {data.autoEject ? 'Auto' : 'Manual'}
            </Button>
          </LabeledList.Item>
        </LabeledList>
      </Section>
      <Section
        title="Beaker"
        buttons={
          <Button
            icon="eject"
            disabled={!data.isBeakerLoaded}
            onClick={() => act('ejectbeaker')}
          >
            Eject
          </Button>
        }
      >
        <Box>
          {(!data.isBeakerLoaded && (
            <Box color="label">No beaker loaded.</Box>
          )) ||
            (beakerContents.length === 0 && (
              <Box color="label">Beaker is empty.</Box>
            ))}
          {beakerContents.map((chemical) => (
            <Box key={chemical.name} color="label">
              {chemical.volume} units of {chemical.name}
            </Box>
          ))}
        </Box>
      </Section>
    </>
  );
};
