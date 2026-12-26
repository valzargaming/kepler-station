import { Box, Button, Section, Table } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type CrewEntry = {
  name: string;
  rank: string;
};

type NtosCrewManifestData = {
  have_printer: BooleanLike;
  manifest?: Record<string, CrewEntry[] | null> | never[];
};

export const NtosCrewManifest = () => {
  const { act, data } = useBackend<NtosCrewManifestData>();
  const { have_printer, manifest } = data;
  const departments =
    manifest && !Array.isArray(manifest)
      ? Object.entries(manifest).filter(
          (entry): entry is [string, CrewEntry[]] =>
            Array.isArray(entry[1]) && entry[1].length > 0,
        )
      : [];

  return (
    <NtosWindow width={400} height={480}>
      <NtosWindow.Content scrollable>
        <Section
          title="Crew Manifest"
          buttons={
            <Button
              icon="print"
              disabled={!have_printer}
              onClick={() => act('PRG_print')}
            >
              Print
            </Button>
          }
        >
          {departments.length === 0 ? (
            <Box color="average">No crew records available.</Box>
          ) : (
            departments.map(([department, entries]) => (
              <Section key={department} title={department}>
                <Table>
                  {entries.map((entry, index) => (
                    <Table.Row
                      key={`${entry.name}-${index}`}
                      className="candystripe"
                    >
                      <Table.Cell bold>{entry.name}</Table.Cell>
                      <Table.Cell>({entry.rank})</Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              </Section>
            ))
          )}
        </Section>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
