import {
  Box,
  Button,
  Icon,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type DownloadableProgram = {
  filename: string;
  filedesc: string;
  fileinfo: string;
  compatibility: string;
  size: number;
  access: BooleanLike;
};

type NtosNetDownloaderData = {
  PC_device_theme?: string;
  disk_size?: number;
  disk_used?: number;
  downloadable_programs?: DownloadableProgram[];
  error?: string | BooleanLike;
  hacked_programs?: DownloadableProgram[];
  hackedavailable?: BooleanLike;
  downloading?: BooleanLike;
  downloadname?: string;
  downloadsize?: number;
  downloadcompletion?: number;
};

export const NtosNetDownloader = () => {
  const { act, data } = useBackend<NtosNetDownloaderData>();
  const {
    PC_device_theme,
    disk_size = 0,
    disk_used = 0,
    downloadable_programs = [],
    error,
    hacked_programs = [],
    hackedavailable,
  } = data;

  return (
    <NtosWindow theme={PC_device_theme} width={480} height={735}>
      <NtosWindow.Content scrollable>
        {!!error && (
          <NoticeBox>
            <Box mb={1}>{error}</Box>
            <Button onClick={() => act('PRG_reseterror')}>Reset</Button>
          </NoticeBox>
        )}
        <Section>
          <LabeledList>
            <LabeledList.Item label="Disk usage">
              <ProgressBar
                value={disk_used}
                minValue={0}
                maxValue={disk_size || 1}
              >
                {`${disk_used} GQ / ${disk_size} GQ`}
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section>
          {downloadable_programs
            .filter((program) => program.access)
            .map((program) => (
              <Program key={program.filename} program={program} />
            ))}
          {downloadable_programs
            .filter((program) => !program.access)
            .map((program) => (
              <Program key={program.filename} program={program} />
            ))}
        </Section>
        {!!hackedavailable && (
          <Section title="UNKNOWN Software Repository">
            <NoticeBox mb={1}>
              Please note that Nanotrasen does not recommend download of
              software from non-official servers.
            </NoticeBox>
            {hacked_programs.map((program) => (
              <Program key={program.filename} program={program} />
            ))}
          </Section>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};

type ProgramProps = {
  program: DownloadableProgram;
};

const Program = ({ program }: ProgramProps) => {
  const { act, data } = useBackend<NtosNetDownloaderData>();
  const {
    disk_size = 0,
    disk_used = 0,
    downloadcompletion = 0,
    downloading,
    downloadname,
    downloadsize = 0,
  } = data;
  const diskFree = disk_size - disk_used;

  return (
    <Box mb={3}>
      <Stack align="baseline">
        <Stack.Item bold grow>
          {program.filedesc}
        </Stack.Item>
        <Stack.Item color="label" nowrap>
          {program.size} GQ
        </Stack.Item>
        <Stack.Item ml={2} width="94px" textAlign="center">
          {program.filename === downloadname ? (
            <ProgressBar
              color="green"
              minValue={0}
              maxValue={downloadsize || 1}
              value={downloadcompletion}
            />
          ) : (
            <Button
              fluid
              icon="download"
              disabled={
                Boolean(downloading) ||
                program.size > diskFree ||
                !program.access
              }
              onClick={() =>
                act('PRG_downloadfile', {
                  filename: program.filename,
                })
              }
            >
              Download
            </Button>
          )}
        </Stack.Item>
      </Stack>
      {program.compatibility !== 'Compatible' && (
        <Box mt={1} italic fontSize="12px" position="relative">
          <Icon mx={1} color="red" name="times" />
          Incompatible!
        </Box>
      )}
      {!program.access && (
        <Box mt={1} italic fontSize="12px" position="relative">
          <Icon mx={1} color="red" name="times" />
          Invalid credentials loaded!
        </Box>
      )}
      {program.size > diskFree && (
        <Box mt={1} italic fontSize="12px" position="relative">
          <Icon mx={1} color="red" name="times" />
          Not enough disk space!
        </Box>
      )}
      <Box mt={1} italic color="label" fontSize="12px">
        {program.fileinfo}
      </Box>
    </Box>
  );
};
