import { Button, NoticeBox, Section, Table } from 'tgui-core/components';
import { toTitleCase } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SeedExtractorData = {
  seeds?: Record<string, number> | never[];
};

type ParsedSeed = {
  key: string;
  amount: number;
  name: string;
  lifespan?: string;
  endurance?: string;
  maturation?: string;
  production?: string;
  yield?: string;
  potency?: string;
  instability?: string;
};

const splitSeedString = (text: string): Record<string, string> => {
  const re = /([^;=]+)=([^;]+)/g;
  const ret: Record<string, string> = {};
  let match: RegExpExecArray | null = re.exec(text);
  while (match) {
    ret[match[1]] = match[2];
    match = re.exec(text);
  }
  return ret;
};

const createSeeds = (seedStrings: Record<string, number>): ParsedSeed[] => {
  return Object.keys(seedStrings)
    .map((key) => {
      const parsed = splitSeedString(key);
      return {
        key,
        amount: seedStrings[key],
        name: toTitleCase((parsed.name || '').replace('pack of ', '')),
        lifespan: parsed.lifespan,
        endurance: parsed.endurance,
        maturation: parsed.maturation,
        production: parsed.production,
        yield: parsed.yield,
        potency: parsed.potency,
        instability: parsed.instability,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
};

export const SeedExtractor = () => {
  const { act, data } = useBackend<SeedExtractorData>();
  const rawSeeds: Record<string, number> =
    data.seeds && !Array.isArray(data.seeds) ? data.seeds : {};
  const seeds = createSeeds(rawSeeds);

  return (
    <Window width={1000} height={400}>
      <Window.Content scrollable>
        <Section title="Stored seeds:">
          {seeds.length === 0 ? (
            <NoticeBox>No seeds stored.</NoticeBox>
          ) : (
            <Table textAlign="center">
              <Table.Row header>
                <Table.Cell>Name</Table.Cell>
                <Table.Cell>Lifespan</Table.Cell>
                <Table.Cell>Endurance</Table.Cell>
                <Table.Cell>Maturation</Table.Cell>
                <Table.Cell>Production</Table.Cell>
                <Table.Cell>Yield</Table.Cell>
                <Table.Cell>Potency</Table.Cell>
                <Table.Cell>Instability</Table.Cell>
                <Table.Cell>Stock</Table.Cell>
              </Table.Row>
              {seeds.map((item) => (
                <Table.Row key={item.key}>
                  <Table.Cell bold>{item.name}</Table.Cell>
                  <Table.Cell>{item.lifespan}</Table.Cell>
                  <Table.Cell>{item.endurance}</Table.Cell>
                  <Table.Cell>{item.maturation}</Table.Cell>
                  <Table.Cell>{item.production}</Table.Cell>
                  <Table.Cell>{item.yield}</Table.Cell>
                  <Table.Cell>{item.potency}</Table.Cell>
                  <Table.Cell>{item.instability}</Table.Cell>
                  <Table.Cell>
                    <Button
                      mr={1}
                      onClick={() =>
                        act('select', {
                          item: item.key,
                        })
                      }
                    >
                      Vend
                    </Button>
                    ({item.amount} left)
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
