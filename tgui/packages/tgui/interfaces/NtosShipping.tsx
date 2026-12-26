import { Box, Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type NtosShippingData = {
  current_user?: string | null;
  card_owner?: string | null;
  has_printer?: BooleanLike;
  paperamt?: string | null;
  barcode_split?: number;
  has_id_slot?: BooleanLike;
};

export const NtosShipping = () => {
  const { act, data } = useBackend<NtosShippingData>();
  const {
    current_user,
    card_owner,
    has_printer,
    paperamt,
    barcode_split = 0,
    has_id_slot,
  } = data;

  return (
    <NtosWindow width={450} height={350}>
      <NtosWindow.Content scrollable>
        <Section
          title="NTOS Shipping Hub."
          buttons={
            <Button icon="eject" onClick={() => act('ejectid')}>
              Eject Id
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Current User">
              {current_user || 'N/A'}
            </LabeledList.Item>
            <LabeledList.Item label="Inserted Card">
              {card_owner || 'N/A'}
            </LabeledList.Item>
            <LabeledList.Item label="Available Paper">
              {has_printer ? paperamt : 'N/A'}
            </LabeledList.Item>
            <LabeledList.Item label="Profit on Sale">
              {barcode_split}%
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Shipping Options">
          <Box>
            <Button
              icon="id-card"
              tooltip="The currently ID card will become the current user."
              tooltipPosition="right"
              disabled={!has_id_slot}
              onClick={() => act('selectid')}
            >
              Set Current ID
            </Button>
          </Box>
          <Box>
            <Button
              icon="print"
              tooltip="Print a barcode to use on a wrapped package."
              tooltipPosition="right"
              disabled={!has_printer || !current_user}
              onClick={() => act('print')}
            >
              Print Barcode
            </Button>
          </Box>
          <Box>
            <Button
              icon="tags"
              tooltip="Set how much profit you'd like on your package."
              tooltipPosition="right"
              onClick={() => act('setsplit')}
            >
              Set Profit Margin
            </Button>
          </Box>
          <Box>
            <Button icon="sync-alt" onClick={() => act('resetid')}>
              Reset ID
            </Button>
          </Box>
        </Section>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
