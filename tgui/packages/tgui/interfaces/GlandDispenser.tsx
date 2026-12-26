import { Button, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GlandItem = {
  id: number;
  color: string;
  amount: number;
};

type GlandDispenserData = {
  glands?: GlandItem[];
};

export const GlandDispenser = () => {
  const { act, data } = useBackend<GlandDispenserData>();
  const glands = Array.isArray(data.glands) ? data.glands : [];

  return (
    <Window width={300} height={338} theme="abductor">
      <Window.Content>
        <Section>
          {glands.map((gland) => (
            <Button
              key={gland.id}
              width="60px"
              height="60px"
              m={0.75}
              textAlign="center"
              lineHeight="55px"
              icon="eject"
              backgroundColor={gland.color}
              disabled={!gland.amount}
              onClick={() =>
                act('dispense', {
                  gland_id: gland.id,
                })
              }
            >
              {gland.amount || '0'}
            </Button>
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
