import { useState } from 'react';
import {
  BlockQuote,
  Box,
  Button,
  NoticeBox,
  NumberInput,
  Section,
  Table,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { capitalizeFirst, toTitleCase } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MaterialEntry = {
  id: string;
  name: string;
  amount: number;
  value?: number | null;
};

type DiskDesign = {
  index: number;
  name: string;
  canupload: BooleanLike | number;
};

type OreRedemptionData = {
  unclaimedPoints?: number;
  materials?: MaterialEntry[];
  alloys?: MaterialEntry[];
  disconnected?: string;
  diskDesigns?: DiskDesign[];
  hasDisk?: BooleanLike;
};

export const OreRedemptionMachine = () => {
  const { act, data } = useBackend<OreRedemptionData>();
  const {
    unclaimedPoints = 0,
    materials = [],
    alloys = [],
    disconnected,
    diskDesigns = [],
    hasDisk,
  } = data;

  return (
    <Window title="Ore Redemption Machine" width={440} height={550}>
      <Window.Content scrollable>
        {!!disconnected && (
          <NoticeBox>{capitalizeFirst(disconnected)}.</NoticeBox>
        )}
        <Section>
          <BlockQuote mb={1}>
            This machine only accepts ore.
            <br />
            Gibtonite and Slag are not accepted.
          </BlockQuote>
          <Box>
            <Box inline color="label" mr={1}>
              Unclaimed points:
            </Box>
            {unclaimedPoints}
            <Button
              ml={2}
              disabled={!unclaimedPoints}
              onClick={() => act('Claim')}
            >
              Claim
            </Button>
          </Box>
        </Section>
        <Section>
          {hasDisk ? (
            <>
              <Box mb={1}>
                <Button icon="eject" onClick={() => act('diskEject')}>
                  Eject design disk
                </Button>
              </Box>
              <Table>
                {diskDesigns.map((design) => (
                  <Table.Row key={design.index}>
                    <Table.Cell>
                      File {design.index}: {design.name}
                    </Table.Cell>
                    <Table.Cell collapsing>
                      <Button
                        disabled={!design.canupload}
                        onClick={() =>
                          act('diskUpload', {
                            design: design.index,
                          })
                        }
                      >
                        Upload
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            </>
          ) : (
            <Button icon="save" onClick={() => act('diskInsert')}>
              Insert design disk
            </Button>
          )}
        </Section>
        <Section title="Materials">
          <Table>
            {materials.map((material) => (
              <MaterialRow
                key={material.id}
                material={material}
                onRelease={(amount) =>
                  act('Release', {
                    id: material.id,
                    sheets: amount,
                  })
                }
              />
            ))}
          </Table>
        </Section>
        <Section title="Alloys">
          <Table>
            {alloys.map((material) => (
              <MaterialRow
                key={material.id}
                material={material}
                onRelease={(amount) =>
                  act('Smelt', {
                    id: material.id,
                    sheets: amount,
                  })
                }
              />
            ))}
          </Table>
        </Section>
      </Window.Content>
    </Window>
  );
};

const MaterialRow = ({
  material,
  onRelease,
}: {
  material: MaterialEntry;
  onRelease: (amount: number) => void;
}) => {
  const [amount, setAmount] = useState(1);
  const amountAvailable = Math.floor(material.amount || 0);

  return (
    <Table.Row>
      <Table.Cell>
        {toTitleCase(material.name || '').replace('Alloy', '')}
      </Table.Cell>
      <Table.Cell collapsing textAlign="right">
        <Box mr={2} color="label" inline>
          {!!material.value && `${material.value} cr`}
        </Box>
      </Table.Cell>
      <Table.Cell collapsing textAlign="right">
        <Box mr={2} color="label" inline>
          {amountAvailable} sheets
        </Box>
      </Table.Cell>
      <Table.Cell collapsing>
        <NumberInput
          width="32px"
          step={1}
          stepPixelSize={5}
          minValue={1}
          maxValue={50}
          value={amount}
          onChange={(value) => setAmount(value)}
        />
        <Button
          disabled={amountAvailable < 1}
          onClick={() => onRelease(amount)}
        >
          Release
        </Button>
      </Table.Cell>
    </Table.Row>
  );
};
