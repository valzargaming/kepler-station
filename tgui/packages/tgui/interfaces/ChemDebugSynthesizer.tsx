import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type BeakerReagent = {
  name: string;
  volume: number;
};

type ChemDebugSynthesizerData = {
  amount?: number;
  beakerCurrentVolume?: number | null;
  beakerMaxVolume?: number | null;
  isBeakerLoaded: BooleanLike;
  beakerContents?: BeakerReagent[];
};

export const ChemDebugSynthesizer = () => {
  const { act, data } = useBackend<ChemDebugSynthesizerData>();
  const {
    amount = 10,
    beakerCurrentVolume,
    beakerMaxVolume,
    isBeakerLoaded,
    beakerContents = [],
  } = data;

  return (
    <Window width={390} height={330}>
      <Window.Content scrollable>
        <Section
          title="Recipient"
          buttons={
            isBeakerLoaded ? (
              <>
                <Button icon="eject" onClick={() => act('ejectBeaker')}>
                  Eject
                </Button>
                <NumberInput
                  value={amount}
                  unit="u"
                  minValue={1}
                  maxValue={beakerMaxVolume || 100}
                  step={1}
                  stepPixelSize={2}
                  onChange={(value) =>
                    act('amount', {
                      amount: value,
                    })
                  }
                />
                <Button icon="plus" onClick={() => act('input')}>
                  Input
                </Button>
              </>
            ) : (
              <Button icon="plus" onClick={() => act('makecup')}>
                Create Beaker
              </Button>
            )
          }
        >
          {isBeakerLoaded ? (
            <>
              <Box>
                <AnimatedNumber value={beakerCurrentVolume ?? 0} />
                {` / ${beakerMaxVolume ?? 0} u`}
              </Box>
              {beakerContents.length > 0 ? (
                <LabeledList>
                  {beakerContents.map((chem) => (
                    <LabeledList.Item key={chem.name} label={chem.name}>
                      {chem.volume} u
                    </LabeledList.Item>
                  ))}
                </LabeledList>
              ) : (
                <Box color="bad">Recipient Empty</Box>
              )}
            </>
          ) : (
            <Box color="average">No Recipient</Box>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
