import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DamageKey = 'bruteLoss' | 'fireLoss' | 'toxLoss' | 'oxyLoss';

type SleeperOccupant = {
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
  cloneLoss?: number;
  brainLoss?: number;
};

type SleeperChem = {
  name: string;
  id: string;
  allowed: BooleanLike;
};

type SleeperData = {
  occupied: BooleanLike;
  open: BooleanLike;
  chems?: SleeperChem[];
  occupant?: SleeperOccupant | never[];
};

const damageTypes: { label: string; type: DamageKey }[] = [
  {
    label: 'Brute',
    type: 'bruteLoss',
  },
  {
    label: 'Burn',
    type: 'fireLoss',
  },
  {
    label: 'Toxin',
    type: 'toxLoss',
  },
  {
    label: 'Oxygen',
    type: 'oxyLoss',
  },
];

export const Sleeper = () => {
  const { act, data } = useBackend<SleeperData>();
  const { open, occupied } = data;
  const occupant: SleeperOccupant =
    data.occupant && !Array.isArray(data.occupant) ? data.occupant : {};
  const chems = [...(data.chems || [])].sort((a, b) =>
    a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
  );
  const maxHealth = occupant.maxHealth || 100;

  return (
    <Window width={310} height={465}>
      <Window.Content>
        <Section
          title={occupant.name ? occupant.name : 'No Occupant'}
          minHeight="210px"
          buttons={
            !!occupant.stat && (
              <Box inline bold color={occupant.statstate}>
                {occupant.stat}
              </Box>
            )
          }
        >
          {!!occupied && (
            <>
              <ProgressBar
                value={occupant.health ?? 0}
                minValue={occupant.minHealth ?? -100}
                maxValue={maxHealth}
                ranges={{
                  good: [50, Infinity],
                  average: [0, 50],
                  bad: [-Infinity, 0],
                }}
              />
              <Box mt={1} />
              <LabeledList>
                {damageTypes.map((type) => (
                  <LabeledList.Item key={type.type} label={type.label}>
                    <ProgressBar
                      value={occupant[type.type] ?? 0}
                      minValue={0}
                      maxValue={maxHealth}
                      color="bad"
                    />
                  </LabeledList.Item>
                ))}
                <LabeledList.Item
                  label="Cells"
                  color={occupant.cloneLoss ? 'bad' : 'good'}
                >
                  {occupant.cloneLoss ? 'Damaged' : 'Healthy'}
                </LabeledList.Item>
                <LabeledList.Item
                  label="Brain"
                  color={occupant.brainLoss ? 'bad' : 'good'}
                >
                  {occupant.brainLoss ? 'Abnormal' : 'Healthy'}
                </LabeledList.Item>
              </LabeledList>
            </>
          )}
        </Section>
        <Section
          title="Medicines"
          minHeight="205px"
          buttons={
            <Button
              icon={open ? 'door-open' : 'door-closed'}
              onClick={() => act('door')}
            >
              {open ? 'Open' : 'Closed'}
            </Button>
          }
        >
          {chems.map((chem) => (
            <Button
              key={chem.id || chem.name}
              icon="flask"
              disabled={!occupied || !chem.allowed}
              width="140px"
              onClick={() =>
                act('inject', {
                  chem: chem.id,
                })
              }
            >
              {chem.name}
            </Button>
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
