import {
  Box,
  Button,
  NoticeBox,
  Section,
  Table,
  Tooltip,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type NtosFile = {
  name: string;
  type: string;
  size: number;
  undeletable: BooleanLike;
  alert_able?: BooleanLike;
  alert_silenced?: BooleanLike;
};

type NtosFileManagerData = {
  error?: string;
  usbconnected?: BooleanLike;
  files?: NtosFile[];
  usbfiles?: NtosFile[];
};

export const NtosFileManager = () => {
  const { act, data } = useBackend<NtosFileManagerData>();
  const { error, usbconnected, files = [], usbfiles = [] } = data;

  return (
    <NtosWindow>
      <NtosWindow.Content scrollable>
        {!!error && <NoticeBox danger>{error}</NoticeBox>}
        <Section>
          <FileTable
            files={files}
            usbconnected={usbconnected}
            onUpload={(file) => act('PRG_copytousb', { name: file })}
            onDelete={(file) => act('PRG_deletefile', { name: file })}
            onRename={(file, newName) =>
              act('PRG_rename', {
                name: file,
                new_name: newName,
              })
            }
            onToggleSilence={(file) => act('PRG_togglesilence', { name: file })}
          />
        </Section>
        {!!usbconnected && (
          <Section title="Data Disk">
            <FileTable
              usbmode
              files={usbfiles}
              usbconnected={usbconnected}
              onUpload={(file) => act('PRG_copyfromusb', { name: file })}
              onDelete={(file) => act('PRG_usbdeletefile', { name: file })}
            />
          </Section>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};

type FileTableProps = {
  files: NtosFile[];
  usbconnected?: BooleanLike;
  usbmode?: boolean;
  onUpload: (file: string) => void;
  onDelete: (file: string) => void;
  onRename?: (file: string, newName: string) => void;
  onToggleSilence?: (file: string) => void;
};

const FileTable = ({
  files = [],
  usbconnected,
  usbmode,
  onUpload,
  onDelete,
  onRename,
  onToggleSilence,
}: FileTableProps) => {
  return (
    <Table>
      <Table.Row header>
        <Table.Cell>File</Table.Cell>
        <Table.Cell collapsing>Type</Table.Cell>
        <Table.Cell collapsing>Size</Table.Cell>
        <Table.Cell collapsing />
      </Table.Row>
      {files.map((file) => (
        <Table.Row key={`${file.name}.${file.type}`} className="candystripe">
          <Table.Cell>
            {!file.undeletable && onRename ? (
              <Tooltip content="Rename">
                <Box>
                  <Button.Input
                    fluid
                    value={file.name}
                    onCommit={(value) => onRename(file.name, value)}
                  />
                </Box>
              </Tooltip>
            ) : (
              file.name
            )}
          </Table.Cell>
          <Table.Cell>{file.type}</Table.Cell>
          <Table.Cell>{file.size}</Table.Cell>
          <Table.Cell collapsing>
            {!!file.alert_able && onToggleSilence && (
              <Button
                icon={file.alert_silenced ? 'bell-slash' : 'bell'}
                color={file.alert_silenced ? 'red' : undefined}
                tooltip={file.alert_silenced ? 'Unmute Alerts' : 'Mute Alerts'}
                onClick={() => onToggleSilence(file.name)}
              />
            )}
            {!file.undeletable && (
              <>
                <Button.Confirm
                  icon="trash"
                  confirmIcon="times"
                  confirmContent=""
                  tooltip="Delete"
                  onClick={() => onDelete(file.name)}
                />
                {!!usbconnected &&
                  (usbmode ? (
                    <Button
                      icon="download"
                      tooltip="Download"
                      onClick={() => onUpload(file.name)}
                    />
                  ) : (
                    <Button
                      icon="upload"
                      tooltip="Upload"
                      onClick={() => onUpload(file.name)}
                    />
                  ))}
              </>
            )}
          </Table.Cell>
        </Table.Row>
      ))}
    </Table>
  );
};
