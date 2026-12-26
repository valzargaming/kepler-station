import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { CargoCatalog } from './Cargo';
import { InterfaceLockNoticeBox } from './common/InterfaceLockNoticeBox';

type CargoExpressData = {
  points?: number;
  locked: BooleanLike;
  siliconUser?: BooleanLike;
  beaconzone?: string;
  usingBeacon: BooleanLike;
  canBeacon?: BooleanLike;
  canBuyBeacon: BooleanLike;
  beaconError?: string;
  hasBeacon: BooleanLike;
  beaconName?: string;
  printMsg?: string;
  message?: string;
};

export const CargoExpress = () => {
  const { data } = useBackend<CargoExpressData>();

  return (
    <Window width={600} height={700}>
      <Window.Content scrollable>
        <InterfaceLockNoticeBox accessText="a QM-level ID card" />
        {!data.locked && <CargoExpressContent />}
      </Window.Content>
    </Window>
  );
};

const CargoExpressContent = () => {
  const { act, data } = useBackend<CargoExpressData>();
  const {
    points = 0,
    usingBeacon,
    hasBeacon,
    beaconzone,
    beaconName = 'No Beacon Found',
    printMsg = 'Print Beacon',
    canBuyBeacon,
    message,
  } = data;

  return (
    <>
      <Section
        title="Cargo Express"
        buttons={
          <Box inline bold>
            <AnimatedNumber value={Math.round(points)} />
            {' credits'}
          </Box>
        }
      >
        <LabeledList>
          <LabeledList.Item label="Landing Location">
            <Button selected={!usingBeacon} onClick={() => act('LZCargo')}>
              Cargo Bay
            </Button>
            <Button
              selected={usingBeacon}
              disabled={!hasBeacon}
              onClick={() => act('LZBeacon')}
            >
              {beaconzone ? `${beaconzone} (${beaconName})` : beaconName}
            </Button>
            <Button disabled={!canBuyBeacon} onClick={() => act('printBeacon')}>
              {printMsg}
            </Button>
          </LabeledList.Item>
          <LabeledList.Item label="Notice">{message}</LabeledList.Item>
        </LabeledList>
      </Section>
      <CargoCatalog express />
    </>
  );
};
