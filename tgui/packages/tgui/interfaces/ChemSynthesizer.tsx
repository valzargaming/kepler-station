import { Box, Button, Section } from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ChemicalEntry = {
  id: string;
  title: string;
};

type ChemSynthesizerData = {
  amount: number;
  current_reagent?: string | null;
  chemicals?: ChemicalEntry[];
  possible_amounts?: number[];
};

export const ChemSynthesizer = () => {
  const { act, data } = useBackend<ChemSynthesizerData>();
  const {
    amount = 1,
    current_reagent,
    chemicals = [],
    possible_amounts = [],
  } = data;

  return (
    <Window width={300} height={375}>
      <Window.Content scrollable>
        <Section>
          <Box>
            {possible_amounts.map((possibleAmount) => (
              <Button
                icon="plus"
                key={toFixed(possibleAmount, 0)}
                selected={possibleAmount === amount}
                onClick={() =>
                  act('amount', {
                    target: possibleAmount,
                  })
                }
              >
                {toFixed(possibleAmount, 0)}
              </Button>
            ))}
          </Box>
          <Box mt={1}>
            {chemicals.map((chemical) => (
              <Button
                key={chemical.id}
                icon="tint"
                width="129px"
                selected={chemical.id === current_reagent}
                onClick={() =>
                  act('select', {
                    reagent: chemical.id,
                  })
                }
              >
                {chemical.title}
              </Button>
            ))}
          </Box>
        </Section>
      </Window.Content>
    </Window>
  );
};
