import { Box, Button, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type EldritchKnowledge = {
  type?: string;
  name: string;
  cost: number;
  disabled: BooleanLike;
  path: string;
  state: string;
  flavour?: string | null;
  desc: string;
};

type ForbiddenLoreData = {
  charges?: number;
  to_know?: EldritchKnowledge[] | null;
};

export const ForbiddenLore = () => {
  const { act, data } = useBackend<ForbiddenLoreData>();
  const { charges = 0 } = data;
  const rawKnowledge = Array.isArray(data.to_know) ? data.to_know : null;
  const toKnow = rawKnowledge
    ? [...rawKnowledge].sort((a, b) => {
        const aNotResearch = a.state !== 'Research' ? 1 : 0;
        const bNotResearch = b.state !== 'Research' ? 1 : 0;
        if (aNotResearch !== bNotResearch) {
          return aNotResearch - bNotResearch;
        }
        const aSide = a.path === 'Side' ? 1 : 0;
        const bSide = b.path === 'Side' ? 1 : 0;
        return aSide - bSide;
      })
    : null;

  return (
    <Window width={500} height={900}>
      <Window.Content scrollable>
        <Section title="Research Eldritch Knowledge">
          Charges left : {charges}
          {toKnow && toKnow.length > 0 ? (
            toKnow.map((knowledge) => (
              <Section key={knowledge.name} title={knowledge.name}>
                <Box bold my={1}>
                  {knowledge.path} path
                </Box>
                <Box my={1}>
                  <Button
                    disabled={knowledge.disabled}
                    onClick={() =>
                      act('research', {
                        name: knowledge.name,
                        cost: knowledge.cost,
                      })
                    }
                  >
                    {knowledge.state}
                  </Button>{' '}
                  Cost : {knowledge.cost}
                </Box>
                <Box italic my={1}>
                  {knowledge.flavour}
                </Box>
                <Box my={1}>{knowledge.desc}</Box>
              </Section>
            ))
          ) : (
            <Box>No more knowledge can be found</Box>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
