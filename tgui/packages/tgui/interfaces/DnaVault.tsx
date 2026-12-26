import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DnaVaultData = {
  completed?: BooleanLike;
  used?: BooleanLike;
  choiceA?: string;
  choiceB?: string;
  dna?: number;
  dna_max?: number;
  plants?: number;
  plants_max?: number;
  animals?: number;
  animals_max?: number;
};

export const DnaVault = () => {
  const { act, data } = useBackend<DnaVaultData>();
  const {
    completed,
    used,
    choiceA = '',
    choiceB = '',
    dna = 0,
    dna_max = 0,
    plants = 0,
    plants_max = 0,
    animals = 0,
    animals_max = 0,
  } = data;

  return (
    <Window width={350} height={400}>
      <Window.Content>
        <Section title="DNA Vault Database">
          <LabeledList>
            <LabeledList.Item label="Human DNA">
              <ProgressBar value={dna_max > 0 ? dna / dna_max : 0}>
                {`${dna} / ${dna_max} Samples`}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Plant DNA">
              <ProgressBar value={plants_max > 0 ? plants / plants_max : 0}>
                {`${plants} / ${plants_max} Samples`}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Animal DNA">
              <ProgressBar value={animals_max > 0 ? animals / animals_max : 0}>
                {`${animals} / ${animals_max} Samples`}
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        {Boolean(completed && !used) && (
          <Section title="Personal Gene Therapy">
            <Box bold textAlign="center" mb={1}>
              Applicable Gene Therapy Treatments
            </Box>
            <Stack>
              <Stack.Item grow basis={0}>
                <Button
                  fluid
                  bold
                  textAlign="center"
                  onClick={() =>
                    act('gene', {
                      choice: choiceA,
                    })
                  }
                >
                  {choiceA}
                </Button>
              </Stack.Item>
              <Stack.Item grow basis={0}>
                <Button
                  fluid
                  bold
                  textAlign="center"
                  onClick={() =>
                    act('gene', {
                      choice: choiceB,
                    })
                  }
                >
                  {choiceB}
                </Button>
              </Stack.Item>
            </Stack>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
