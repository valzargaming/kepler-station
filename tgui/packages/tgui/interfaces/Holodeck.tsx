import { Button, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type HolodeckProgram = {
  id: string;
  name: string;
};

type HolodeckData = {
  can_toggle_safety: BooleanLike;
  emagged?: BooleanLike;
  program?: string;
  default_programs?: HolodeckProgram[] | null;
  emag_programs?: HolodeckProgram[] | null;
};

const formatProgramName = (name: string) =>
  name.startsWith('Holodeck - ') ? name.slice(11) : name;

export const Holodeck = () => {
  const { act, data } = useBackend<HolodeckData>();
  const { can_toggle_safety, emagged, program } = data;
  const defaultPrograms = data.default_programs || [];
  const emagPrograms = data.emag_programs || [];

  return (
    <Window width={400} height={500}>
      <Window.Content scrollable>
        <Section
          title="Default Programs"
          buttons={
            <Button
              icon={emagged ? 'unlock' : 'lock'}
              color="bad"
              disabled={!can_toggle_safety}
              selected={!emagged}
              onClick={() => act('safety')}
            >
              Safeties
            </Button>
          }
        >
          {defaultPrograms.map((defProgram) => (
            <Button
              fluid
              key={defProgram.id}
              textAlign="center"
              selected={defProgram.id === program}
              onClick={() =>
                act('load_program', {
                  id: defProgram.id,
                })
              }
            >
              {formatProgramName(defProgram.name)}
            </Button>
          ))}
        </Section>
        {!!emagged && (
          <Section title="Dangerous Programs">
            {emagPrograms.map((emagProgram) => (
              <Button
                fluid
                key={emagProgram.id}
                color="bad"
                textAlign="center"
                selected={emagProgram.id === program}
                onClick={() =>
                  act('load_program', {
                    id: emagProgram.id,
                  })
                }
              >
                {formatProgramName(emagProgram.name)}
              </Button>
            ))}
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
