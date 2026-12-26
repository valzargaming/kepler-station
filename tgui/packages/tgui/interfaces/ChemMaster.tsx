import {
  AnimatedNumber,
  Box,
  Button,
  ColorBox,
  LabeledList,
  NumberInput,
  Section,
  Table,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';

type ReagentEntry = {
  id: string;
  name: string;
  volume: number;
};

type PillStyle = {
  id: number;
  className: string;
};

type CondiStyle = {
  id: string;
  className: string;
  title: string;
};

type AnalyzeVars = {
  name: string;
  state: string;
  color: string;
  description: string;
  metaRate: number;
  overD: number;
  addicD?: number | string | null;
};

type ChemMasterData = {
  isBeakerLoaded: BooleanLike;
  beakerCurrentVolume?: number | null;
  beakerMaxVolume?: number | null;
  mode: BooleanLike;
  condi: BooleanLike;
  screen?: string;
  analyzeVars?: AnalyzeVars | never[] | null;
  chosenPillStyle?: number;
  chosenCondiStyle?: string;
  autoCondiStyle?: string;
  isPillBottleLoaded: BooleanLike;
  pillBottleCurrentAmount?: number;
  pillBottleMaxAmount?: number;
  beakerContents?: ReagentEntry[];
  bufferContents?: ReagentEntry[];
  pillStyles?: PillStyle[];
  condiStyles?: CondiStyle[];
};

export const ChemMaster = () => {
  const { data } = useBackend<ChemMasterData>();
  const { screen } = data;

  return (
    <Window width={465} height={550}>
      <Window.Content scrollable>
        {screen === 'analyze' ? <AnalysisResults /> : <ChemMasterContent />}
      </Window.Content>
    </Window>
  );
};

const ChemMasterContent = () => {
  const { act, data } = useBackend<ChemMasterData>();
  const {
    beakerContents = [],
    bufferContents = [],
    beakerCurrentVolume = 0,
    beakerMaxVolume = 0,
    isBeakerLoaded,
    isPillBottleLoaded,
    pillBottleCurrentAmount = 0,
    pillBottleMaxAmount = 0,
    mode,
  } = data;

  return (
    <>
      <Section
        title="Beaker"
        buttons={
          !!isBeakerLoaded && (
            <>
              <Box inline color="label" mr={2}>
                <AnimatedNumber value={beakerCurrentVolume ?? 0} initial={0} />
                {` / ${beakerMaxVolume ?? 0} units`}
              </Box>
              <Button icon="eject" onClick={() => act('eject')}>
                Eject
              </Button>
            </>
          )
        }
      >
        {!isBeakerLoaded && (
          <Box color="label" mt="3px" mb="5px">
            No beaker loaded.
          </Box>
        )}
        {!!isBeakerLoaded && beakerContents.length === 0 && (
          <Box color="label" mt="3px" mb="5px">
            Beaker is empty.
          </Box>
        )}
        {beakerContents.length > 0 && (
          <Table>
            {beakerContents.map((chemical) => (
              <ChemicalBufferEntry
                key={chemical.id}
                chemical={chemical}
                transferTo="buffer"
              />
            ))}
          </Table>
        )}
      </Section>
      <Section
        title="Buffer"
        buttons={
          <>
            <Box inline color="label" mr={1}>
              Mode:
            </Box>
            <Button
              color={mode ? 'good' : 'bad'}
              icon={mode ? 'exchange-alt' : 'times'}
              onClick={() => act('toggleMode')}
            >
              {mode ? 'Transfer' : 'Destroy'}
            </Button>
          </>
        }
      >
        {bufferContents.length === 0 && (
          <Box color="label" mt="3px" mb="5px">
            Buffer is empty.
          </Box>
        )}
        {bufferContents.length > 0 && (
          <Table>
            {bufferContents.map((chemical) => (
              <ChemicalBufferEntry
                key={chemical.id}
                chemical={chemical}
                transferTo="beaker"
              />
            ))}
          </Table>
        )}
      </Section>
      <Section title="Packaging">
        <PackagingControls />
      </Section>
      {!!isPillBottleLoaded && (
        <Section
          title="Pill Bottle"
          buttons={
            <>
              <Box inline color="label" mr={2}>
                {pillBottleCurrentAmount} / {pillBottleMaxAmount} pills
              </Box>
              <Button icon="eject" onClick={() => act('ejectPillBottle')}>
                Eject
              </Button>
            </>
          }
        />
      )}
    </>
  );
};

const ChemicalBufferEntry = ({
  chemical,
  transferTo,
}: {
  chemical: ReagentEntry;
  transferTo: 'beaker' | 'buffer';
}) => {
  const { act } = useBackend<ChemMasterData>();

  return (
    <Table.Row>
      <Table.Cell color="label">
        <AnimatedNumber value={chemical.volume} initial={0} />
        {` units of ${chemical.name}`}
      </Table.Cell>
      <Table.Cell collapsing>
        <Button
          onClick={() =>
            act('transfer', {
              id: chemical.id,
              amount: 1,
              to: transferTo,
            })
          }
        >
          1
        </Button>
        <Button
          onClick={() =>
            act('transfer', {
              id: chemical.id,
              amount: 5,
              to: transferTo,
            })
          }
        >
          5
        </Button>
        <Button
          onClick={() =>
            act('transfer', {
              id: chemical.id,
              amount: 10,
              to: transferTo,
            })
          }
        >
          10
        </Button>
        <Button
          onClick={() =>
            act('transfer', {
              id: chemical.id,
              amount: 1000,
              to: transferTo,
            })
          }
        >
          All
        </Button>
        <Button
          icon="ellipsis-h"
          tooltip="Custom amount"
          onClick={() =>
            act('transfer', {
              id: chemical.id,
              amount: -1,
              to: transferTo,
            })
          }
        />
        <Button
          icon="question"
          tooltip="Analyze"
          onClick={() =>
            act('analyze', {
              id: chemical.id,
            })
          }
        />
      </Table.Cell>
    </Table.Row>
  );
};

const PackagingControlsItem = ({
  label,
  amountUnit,
  amount,
  onChangeAmount,
  onCreate,
  sideNote,
}: {
  label: string;
  amountUnit: string;
  amount: number;
  onChangeAmount: (value: number) => void;
  onCreate: () => void;
  sideNote: string;
}) => {
  return (
    <LabeledList.Item label={label}>
      <NumberInput
        width="84px"
        unit={amountUnit}
        step={1}
        stepPixelSize={15}
        value={amount}
        minValue={1}
        maxValue={10}
        onChange={onChangeAmount}
      />
      <Button ml={1} onClick={onCreate}>
        Create
      </Button>
      <Box inline ml={1} color="label">
        {sideNote}
      </Box>
    </LabeledList.Item>
  );
};

const PackagingControls = () => {
  const { act, data } = useBackend<ChemMasterData>();
  const [pillAmount, setPillAmount] = useSharedState<number>('pillAmount', 1);
  const [patchAmount, setPatchAmount] = useSharedState<number>(
    'patchAmount',
    1,
  );
  const [bottleAmount, setBottleAmount] = useSharedState<number>(
    'bottleAmount',
    1,
  );
  const [packAmount, setPackAmount] = useSharedState<number>('packAmount', 1);
  const {
    condi,
    chosenPillStyle,
    chosenCondiStyle,
    autoCondiStyle,
    pillStyles = [],
    condiStyles = [],
  } = data;
  const autoCondiStyleChosen = autoCondiStyle === chosenCondiStyle;

  return (
    <LabeledList>
      {!condi && (
        <LabeledList.Item label="Pill type">
          {pillStyles.map((pill) => (
            <Button
              key={pill.id}
              width="30px"
              selected={pill.id === chosenPillStyle}
              textAlign="center"
              color="transparent"
              onClick={() => act('pillStyle', { id: pill.id })}
            >
              <Box mx={-1} className={pill.className} />
            </Button>
          ))}
        </LabeledList.Item>
      )}
      {!condi && (
        <PackagingControlsItem
          label="Pills"
          amount={pillAmount}
          amountUnit="pills"
          sideNote="max 50u"
          onChangeAmount={(value) => setPillAmount(value)}
          onCreate={() =>
            act('create', {
              type: 'pill',
              amount: pillAmount,
              volume: 'auto',
            })
          }
        />
      )}
      {!condi && (
        <PackagingControlsItem
          label="Patches"
          amount={patchAmount}
          amountUnit="patches"
          sideNote="max 40u"
          onChangeAmount={(value) => setPatchAmount(value)}
          onCreate={() =>
            act('create', {
              type: 'patch',
              amount: patchAmount,
              volume: 'auto',
            })
          }
        />
      )}
      {!condi && (
        <PackagingControlsItem
          label="Bottles"
          amount={bottleAmount}
          amountUnit="bottles"
          sideNote="max 30u"
          onChangeAmount={(value) => setBottleAmount(value)}
          onCreate={() =>
            act('create', {
              type: 'bottle',
              amount: bottleAmount,
              volume: 'auto',
            })
          }
        />
      )}
      {!!condi && (
        <LabeledList.Item label="Bottle type">
          <Button.Checkbox
            onClick={() => {
              const nextId = autoCondiStyleChosen
                ? condiStyles[0]?.id
                : autoCondiStyle;
              if (nextId !== undefined) {
                act('condiStyle', { id: nextId });
              }
            }}
            checked={autoCondiStyleChosen}
            disabled={condiStyles.length === 0}
          >
            Guess from contents
          </Button.Checkbox>
        </LabeledList.Item>
      )}
      {!!condi && !autoCondiStyleChosen && (
        <LabeledList.Item label="">
          {condiStyles.map((style) => (
            <Button
              key={style.id}
              width="30px"
              selected={style.id === chosenCondiStyle}
              textAlign="center"
              color="transparent"
              tooltip={style.title}
              onClick={() => act('condiStyle', { id: style.id })}
            >
              <Box mx={-1} className={style.className} />
            </Button>
          ))}
        </LabeledList.Item>
      )}
      {!!condi && (
        <PackagingControlsItem
          label="Bottles"
          amount={bottleAmount}
          amountUnit="bottles"
          sideNote="max 50u"
          onChangeAmount={(value) => setBottleAmount(value)}
          onCreate={() =>
            act('create', {
              type: 'condimentBottle',
              amount: bottleAmount,
              volume: 'auto',
            })
          }
        />
      )}
      {!!condi && (
        <PackagingControlsItem
          label="Packs"
          amount={packAmount}
          amountUnit="packs"
          sideNote="max 10u"
          onChangeAmount={(value) => setPackAmount(value)}
          onCreate={() =>
            act('create', {
              type: 'condimentPack',
              amount: packAmount,
              volume: 'auto',
            })
          }
        />
      )}
    </LabeledList>
  );
};

const AnalysisResults = () => {
  const { act, data } = useBackend<ChemMasterData>();
  const analyzeVars =
    data.analyzeVars && !Array.isArray(data.analyzeVars)
      ? data.analyzeVars
      : null;

  return (
    <Section
      title="Analysis Results"
      buttons={
        <Button
          icon="arrow-left"
          onClick={() =>
            act('goScreen', {
              screen: 'home',
            })
          }
        >
          Back
        </Button>
      }
    >
      {!analyzeVars ? (
        <Box color="label">No analysis data available.</Box>
      ) : (
        <LabeledList>
          <LabeledList.Item label="Name">{analyzeVars.name}</LabeledList.Item>
          <LabeledList.Item label="State">{analyzeVars.state}</LabeledList.Item>
          <LabeledList.Item label="Color">
            <ColorBox color={analyzeVars.color} mr={1} />
            {analyzeVars.color}
          </LabeledList.Item>
          <LabeledList.Item label="Description">
            {analyzeVars.description}
          </LabeledList.Item>
          <LabeledList.Item label="Metabolization Rate">
            {analyzeVars.metaRate} u/minute
          </LabeledList.Item>
          <LabeledList.Item label="Overdose Threshold">
            {analyzeVars.overD}
          </LabeledList.Item>
          {analyzeVars.addicD !== undefined && analyzeVars.addicD !== null && (
            <LabeledList.Item label="Addiction Threshold">
              {analyzeVars.addicD}
            </LabeledList.Item>
          )}
        </LabeledList>
      )}
    </Section>
  );
};
