import { Fragment } from 'react';
import {
  BlockQuote,
  Box,
  Button,
  Collapsible,
  Dimmer,
  Icon,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';

type Sect = {
  name: string;
  desc: string;
  alignment: string;
  quote: string;
  icon: string;
  path: string;
};

type Rite = {
  name: string;
  desc: string;
  favor: number;
  can_cast?: BooleanLike;
  path: string;
};

type ReligiousToolData = {
  sects?: Sect[] | null;
  alignment?: string;
  toolname?: string;
  name?: string;
  quote?: string;
  desc?: string;
  icon?: string;
  favordesc?: string | BooleanLike;
  favor?: number;
  wanted?: string | null;
  deity?: string;
  rites?: Rite[] | null;
  can_select_sect?: BooleanLike;
  can_invoke_rite?: BooleanLike;
  can_sacrifice_item?: BooleanLike;
};

const ALIGNMENT2COLOR: Record<string, string> = {
  good: 'yellow',
  neutral: 'white',
  evil: 'red',
};

const getAlignmentColor = (alignment?: string) =>
  (alignment && ALIGNMENT2COLOR[alignment]) || 'white';

export const ReligiousTool = () => {
  const { data } = useBackend<ReligiousToolData>();
  const [tab, setTab] = useSharedState('tab', 1);
  const { alignment, toolname } = data;
  const sects = Array.isArray(data.sects) ? data.sects : null;
  const activeTab = sects ? 1 : tab;
  const alignmentColor = getAlignmentColor(alignment);

  return (
    <Window title={toolname || 'Religious Tool'} width={560} height={500}>
      <Window.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Tabs textAlign="center" fluid>
              <Tabs.Tab selected={activeTab === 1} onClick={() => setTab(1)}>
                Sect <Icon name="place-of-worship" color={alignmentColor} />
              </Tabs.Tab>
              {!sects && (
                <Tabs.Tab selected={activeTab === 2} onClick={() => setTab(2)}>
                  Rites <Icon name="pray" color={alignmentColor} />
                </Tabs.Tab>
              )}
            </Tabs>
          </Stack.Item>
          <Stack.Item grow={1}>
            {activeTab === 1 && (sects ? <SectSelectTab /> : <SectTab />)}
            {activeTab === 2 && !sects && <RiteTab />}
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};

const SectTab = () => {
  const { data } = useBackend<ReligiousToolData>();
  const {
    name = '',
    quote = '',
    desc = '',
    icon = 'place-of-worship',
    favordesc,
    favor = 0,
    wanted,
    deity = 'Your deity',
    alignment,
  } = data;
  const alignmentColor = getAlignmentColor(alignment);

  return (
    <Section fill>
      <Stack fill vertical fontSize="15px" textAlign="center">
        <Stack.Item mt={2} fontSize="32px">
          <Icon name={icon} color={alignmentColor} />
          {` ${name} `}
          <Icon name={icon} color={alignmentColor} />
        </Stack.Item>
        <Stack.Item grow mb={2} color="grey">
          {`"${quote}"`}
        </Stack.Item>
        {!!favordesc && (
          <Stack.Item color={favor === 0 ? 'white' : 'green'}>
            {favordesc}
          </Stack.Item>
        )}
        <Stack.Item mb={2} textAlign="left">
          <BlockQuote>{desc}</BlockQuote>
        </Stack.Item>
        <Stack.Item>
          <Section mx={3} mt={-1} title="Wanted Sacrifices">
            {!wanted
              ? `${deity} doesn't want any sacrifices.`
              : `${deity} wishes for ${wanted}.`}
          </Section>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

const SectSelectTab = () => {
  const { act, data } = useBackend<ReligiousToolData>();
  const sects = Array.isArray(data.sects) ? data.sects : [];

  return (
    <Section fill title="Sect Select" scrollable>
      <Stack vertical>
        {sects.map((sect) => (
          <Fragment key={sect.path}>
            <Collapsible
              title={
                <Stack mt={-3.3} ml={3}>
                  <Stack.Item>
                    <Icon
                      name={sect.icon}
                      color={getAlignmentColor(sect.alignment)}
                    />
                  </Stack.Item>
                  <Stack.Item grow>{sect.name}</Stack.Item>
                  <Stack.Item italic>{`"${sect.quote}"`}</Stack.Item>
                </Stack>
              }
              color="transparent"
            >
              <Stack.Item>
                {sect.desc}
                <br />
                <Button
                  mt={0.25}
                  textAlign="center"
                  icon="plus"
                  fluid
                  onClick={() =>
                    act('sect_select', {
                      path: sect.path,
                    })
                  }
                >
                  Select {sect.name}
                </Button>
              </Stack.Item>
            </Collapsible>
            <Stack.Divider mt={-0.5} mb={0.5} />
          </Fragment>
        ))}
      </Stack>
    </Section>
  );
};

const RiteTab = () => {
  const { act, data } = useBackend<ReligiousToolData>();
  const {
    deity = 'Your deity',
    icon = 'place-of-worship',
    alignment,
    favor = 0,
  } = data;
  const rites = Array.isArray(data.rites) ? data.rites : [];
  const alignmentColor = getAlignmentColor(alignment);

  return (
    <>
      {!rites.length && (
        <Section fill>
          <Dimmer>
            <Stack vertical>
              <Stack.Item textAlign="center">
                <Icon color={alignmentColor} name={icon} size={10} />
              </Stack.Item>
              <Stack.Item fontSize="18px" color={alignmentColor}>
                {deity} does not have any invocations.
              </Stack.Item>
            </Stack>
          </Dimmer>
        </Section>
      )}
      <Stack vertical>
        {rites.map((rite) => (
          <Stack.Item key={rite.path}>
            <Section
              title={rite.name}
              buttons={
                <Button
                  textColor="white"
                  iconColor={alignmentColor}
                  disabled={favor < rite.favor}
                  color="transparent"
                  icon="arrow-right"
                  onClick={() =>
                    act('perform_rite', {
                      path: rite.path,
                    })
                  }
                >
                  Invoke
                </Button>
              }
            >
              <Box color={favor < rite.favor ? 'red' : 'grey'} mb={0.5}>
                <Icon name="star" color={alignmentColor} /> Costs {rite.favor}{' '}
                favor.
              </Box>
              <BlockQuote>{rite.desc}</BlockQuote>
            </Section>
          </Stack.Item>
        ))}
      </Stack>
    </>
  );
};
