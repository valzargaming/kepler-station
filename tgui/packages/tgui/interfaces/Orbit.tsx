import { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Flex,
  Icon,
  Image,
  Input,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { createSearch } from 'tgui-core/string';

import { resolveAsset } from '../assets';
import { useBackend } from '../backend';
import { Window } from '../layouts';

const PATTERN_NUMBER = / \(([0-9]+)\)$/;

type OrbitObservable = {
  name: string;
  ref: string;
  orbiters?: number;
};

type AntagObservable = OrbitObservable & {
  antag: string;
};

type OrbitData = {
  auto_observe?: BooleanLike;
  alive?: OrbitObservable[];
  antagonists?: AntagObservable[];
  dead?: OrbitObservable[];
  ghosts?: OrbitObservable[];
  misc?: OrbitObservable[];
  npcs?: OrbitObservable[];
};

const searchFor = (searchText: string) =>
  createSearch<OrbitObservable>(searchText, (thing) => thing.name);

const compareString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const compareNumberedText = (a: OrbitObservable, b: OrbitObservable) => {
  const aName = a.name;
  const bName = b.name;

  // Check if aName and bName are the same except for a number at the end
  // e.g. Medibot (2) and Medibot (3)
  const aNumberMatch = aName.match(PATTERN_NUMBER);
  const bNumberMatch = bName.match(PATTERN_NUMBER);

  if (
    aNumberMatch &&
    bNumberMatch &&
    aName.replace(PATTERN_NUMBER, '') === bName.replace(PATTERN_NUMBER, '')
  ) {
    const aNumber = parseInt(aNumberMatch[1], 10);
    const bNumber = parseInt(bNumberMatch[1], 10);

    return aNumber - bNumber;
  }

  return compareString(aName, bName);
};

const BasicSection = ({
  searchText,
  source,
  title,
}: {
  searchText: string;
  source: OrbitObservable[];
  title: string;
}) => {
  const { act } = useBackend<OrbitData>();
  if (source.length === 0) {
    return null;
  }
  const things = source.filter(searchFor(searchText));
  things.sort(compareNumberedText);

  return (
    <Section title={`${title} - (${source.length})`}>
      {things.map((thing) => (
        <Button
          key={thing.ref}
          onClick={() =>
            act('orbit', {
              ref: thing.ref,
            })
          }
        >
          {thing.name}
        </Button>
      ))}
    </Section>
  );
};

const OrbitedButton = ({
  color,
  thing,
}: {
  color: string;
  thing: OrbitObservable;
}) => {
  const { act } = useBackend<OrbitData>();

  return (
    <Button
      color={color}
      onClick={() =>
        act('orbit', {
          ref: thing.ref,
        })
      }
    >
      {thing.name}
      {!!thing.orbiters && (
        <Box inline ml={1}>
          {`(${thing.orbiters} `}
          <Image src={resolveAsset('ghost.png')} opacity={0.7} />
          {')'}
        </Box>
      )}
    </Button>
  );
};

export const Orbit = () => {
  const { act, data } = useBackend<OrbitData>();
  const {
    alive = [],
    antagonists = [],
    auto_observe,
    dead = [],
    ghosts = [],
    misc = [],
    npcs = [],
  } = data;

  const [searchText, setSearchText] = useState('');

  const collatedAntagonists: Record<string, AntagObservable[]> = {};
  for (const antagonist of antagonists) {
    if (collatedAntagonists[antagonist.antag] === undefined) {
      collatedAntagonists[antagonist.antag] = [];
    }
    collatedAntagonists[antagonist.antag].push(antagonist);
  }

  const sortedAntagonists = Object.entries(collatedAntagonists);
  sortedAntagonists.sort((a, b) => compareString(a[0], b[0]));

  const orbitMostRelevant = (query: string) => {
    const sources: OrbitObservable[][] = [
      sortedAntagonists.flatMap(([, antags]) => antags),
      alive,
      ghosts,
      dead,
      npcs,
      misc,
    ];
    for (const source of sources) {
      const member = source
        .filter(searchFor(query))
        .sort(compareNumberedText)[0];
      if (member !== undefined) {
        act('orbit', { ref: member.ref });
        break;
      }
    }
  };

  return (
    <Window title="Orbit" width={350} height={700}>
      <Window.Content scrollable>
        <Section>
          <Flex>
            <Flex.Item>
              <Icon name="search" mr={1} />
            </Flex.Item>
            <Flex.Item grow={1}>
              <Input
                placeholder="Search..."
                autoFocus
                fluid
                value={searchText}
                onChange={(value) => setSearchText(value)}
                onEnter={(value) => orbitMostRelevant(value)}
              />
            </Flex.Item>
            <Flex.Item>
              <Divider vertical />
            </Flex.Item>
            <Flex.Item>
              <Button
                inline
                color="transparent"
                tooltip="Toggle Auto-Observe. When active, you'll see the UI / full inventory of whoever you're orbiting. Neat!"
                tooltipPosition="bottom-end"
                selected={auto_observe}
                icon={auto_observe ? 'toggle-on' : 'toggle-off'}
                onClick={() => act('toggle_observe')}
              />
              <Button
                inline
                color="transparent"
                tooltip="Refresh"
                tooltipPosition="bottom-end"
                icon="sync-alt"
                onClick={() => act('refresh')}
              />
            </Flex.Item>
          </Flex>
        </Section>
        {antagonists.length > 0 && (
          <Section title="Ghost-Visible Antagonists">
            {sortedAntagonists.map(([name, antags]) => (
              <Section key={name} title={name}>
                {antags
                  .filter(searchFor(searchText))
                  .sort(compareNumberedText)
                  .map((antag) => (
                    <OrbitedButton key={antag.ref} color="bad" thing={antag} />
                  ))}
              </Section>
            ))}
          </Section>
        )}

        <Section title={`Alive - (${alive.length})`}>
          {alive
            .filter(searchFor(searchText))
            .sort(compareNumberedText)
            .map((thing) => (
              <OrbitedButton key={thing.ref} color="good" thing={thing} />
            ))}
        </Section>

        <Section title={`Ghosts - (${ghosts.length})`}>
          {ghosts
            .filter(searchFor(searchText))
            .sort(compareNumberedText)
            .map((thing) => (
              <OrbitedButton key={thing.ref} color="grey" thing={thing} />
            ))}
        </Section>

        <BasicSection title="Dead" source={dead} searchText={searchText} />

        <BasicSection title="NPCs" source={npcs} searchText={searchText} />

        <BasicSection title="Misc" source={misc} searchText={searchText} />
      </Window.Content>
    </Window>
  );
};
