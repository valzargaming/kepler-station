import { Box, Button, Section, Table } from 'tgui-core/components';
import { toTitleCase } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type OreMaterial = {
  id?: string;
  name: string;
  amount: number;
};

type OreBoxData = {
  materials?: OreMaterial[];
};

export const OreBox = () => {
  const { act, data } = useBackend<OreBoxData>();
  const materials = data.materials || [];

  return (
    <Window width={335} height={415}>
      <Window.Content scrollable>
        <Section
          title="Ores"
          buttons={<Button onClick={() => act('removeall')}>Empty</Button>}
        >
          <Table>
            <Table.Row header>
              <Table.Cell>Ore</Table.Cell>
              <Table.Cell collapsing textAlign="right">
                Amount
              </Table.Cell>
            </Table.Row>
            {materials.map((material) => (
              <Table.Row key={material.id || material.name}>
                <Table.Cell>{toTitleCase(material.name || '')}</Table.Cell>
                <Table.Cell collapsing textAlign="right">
                  <Box color="label" inline>
                    {material.amount}
                  </Box>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table>
        </Section>
        <Section>
          <Box>
            All ores will be placed in here when you are wearing a mining
            satchel on your belt or in a pocket while dragging the ore box.
            <br />
            Gibtonite is not accepted.
          </Box>
        </Section>
      </Window.Content>
    </Window>
  );
};
