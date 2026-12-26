import { Box, Button, NoticeBox, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SpawnerEntry = {
  name: string;
  short_desc?: string;
  flavor_text?: string;
  desc?: string;
  important_info?: string;
  important_warning?: string;
  refs?: string[];
  amount_left: number;
};

type SpawnersMenuData = {
  spawners?: SpawnerEntry[];
};

export const SpawnersMenu = () => {
  const { act, data } = useBackend<SpawnersMenuData>();
  const spawners = data.spawners || [];

  return (
    <Window title="Spawners Menu" width={700} height={600}>
      <Window.Content scrollable>
        <Section>
          {spawners.length === 0 ? (
            <NoticeBox>There are no spawners available.</NoticeBox>
          ) : (
            spawners.map((spawner) => {
              const description = spawner.flavor_text || spawner.desc;
              const important =
                spawner.important_info || spawner.important_warning;

              return (
                <Section
                  key={spawner.name}
                  title={`${spawner.name} (${spawner.amount_left} left)`}
                  buttons={
                    <>
                      <Button
                        onClick={() =>
                          act('jump', {
                            name: spawner.name,
                          })
                        }
                      >
                        Jump
                      </Button>
                      <Button
                        onClick={() =>
                          act('spawn', {
                            name: spawner.name,
                          })
                        }
                      >
                        Spawn
                      </Button>
                    </>
                  }
                >
                  {!!spawner.short_desc && (
                    <Box bold mb={1} fontSize="20px">
                      {spawner.short_desc}
                    </Box>
                  )}
                  {!!description && <Box>{description}</Box>}
                  {!!important && (
                    <Box mt={1} bold color="bad" fontSize="26px">
                      {important}
                    </Box>
                  )}
                </Section>
              );
            })
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
