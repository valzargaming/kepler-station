import { Box, Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ChangelingAbility = {
  name: string;
  desc: string;
  helptext?: string | null;
  owned: BooleanLike;
  dna_cost: number;
  can_purchase?: BooleanLike;
};

type CellularEmporiumData = {
  can_readapt?: BooleanLike;
  genetic_points_remaining?: number;
  absorbed_dna_count?: number;
  abilities?: ChangelingAbility[];
};

export const CellularEmporium = () => {
  const { act, data } = useBackend<CellularEmporiumData>();
  const { can_readapt, genetic_points_remaining = 0 } = data;
  const abilities = Array.isArray(data.abilities) ? data.abilities : [];

  return (
    <Window width={900} height={480}>
      <Window.Content scrollable>
        <Section>
          <LabeledList>
            <LabeledList.Item
              label="Genetic Points"
              buttons={
                <Button
                  icon="undo"
                  disabled={!can_readapt}
                  onClick={() => act('readapt')}
                >
                  Readapt
                </Button>
              }
            >
              {genetic_points_remaining}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section>
          <LabeledList>
            {abilities.map((ability) => (
              <LabeledList.Item
                key={ability.name}
                className="candystripe"
                label={ability.name}
                buttons={
                  <>
                    {ability.dna_cost}{' '}
                    <Button
                      selected={ability.owned}
                      onClick={() =>
                        act('evolve', {
                          name: ability.name,
                        })
                      }
                    >
                      {ability.owned ? 'Evolved' : 'Evolve'}
                    </Button>
                  </>
                }
              >
                {ability.desc}
                {!!ability.helptext && (
                  <Box color="good">{ability.helptext}</Box>
                )}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
