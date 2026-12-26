import { useState } from 'react';
import {
  Box,
  Button,
  Icon,
  Input,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { createSearch } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type OutfitEntry = {
  category: string;
  path?: string;
  ref?: string;
  name: string;
  priority?: BooleanLike;
};

type DecoratedOutfitEntry = OutfitEntry & {
  favorite: boolean;
};

type SelectEquipmentData = {
  name?: string;
  icon64?: string;
  current_outfit?: string;
  favorites?: string[] | null;
  outfits?: OutfitEntry[] | null;
  custom_outfits?: OutfitEntry[] | null;
};

// Custom outfits give a ref keyword instead of path
const getOutfitKey = (outfit: OutfitEntry) => outfit.path || outfit.ref || '';

export const SelectEquipment = () => {
  const { data } = useBackend<SelectEquipmentData>();
  const { name = '', icon64 = '', current_outfit } = data;
  const favorites = Array.isArray(data.favorites) ? data.favorites : [];
  const baseOutfits = Array.isArray(data.outfits) ? data.outfits : [];
  const customOutfits = Array.isArray(data.custom_outfits)
    ? data.custom_outfits
    : [];

  const outfits: DecoratedOutfitEntry[] = [
    ...baseOutfits,
    ...customOutfits,
  ].map((entry) => ({
    ...entry,
    favorite: Boolean(entry.path && favorites.includes(entry.path)),
  }));

  // Even if no custom outfits were sent, ensure there is a 'Custom' tab so the
  // button to create a new one appears
  const categories = Array.from(
    new Set([...outfits.map((entry) => entry.category), 'Custom']),
  );

  const [selectedTab, setSelectedTab] = useState(categories[0] || 'Custom');
  const activeTab = categories.includes(selectedTab)
    ? selectedTab
    : categories[0] || 'Custom';

  const [searchText, setSearchText] = useState('');
  const searchFilter = createSearch<DecoratedOutfitEntry>(
    searchText,
    (entry) => (entry.name || '') + (entry.path || ''),
  );

  const visibleOutfits = outfits
    .filter((entry) => entry.category === activeTab)
    .filter(searchFilter)
    .sort((a, b) => {
      if (a.favorite !== b.favorite) {
        return a.favorite ? -1 : 1;
      }
      if (Boolean(a.priority) !== Boolean(b.priority)) {
        return a.priority ? -1 : 1;
      }
      return (a.name || '').localeCompare(b.name || '');
    });

  const currentOutfitEntry = outfits.find(
    (outfit) => getOutfitKey(outfit) === current_outfit,
  );

  return (
    <Window width={650} height={415}>
      <Window.Content>
        <Stack fill>
          <Stack.Item>
            <Stack fill vertical>
              <Stack.Item>
                <Input
                  fluid
                  autoFocus
                  placeholder="Search"
                  value={searchText}
                  onChange={(value) => setSearchText(value)}
                />
              </Stack.Item>
              <Stack.Item>
                <DisplayTabs
                  categories={categories}
                  selectedTab={activeTab}
                  onSelectTab={setSelectedTab}
                />
              </Stack.Item>
              <Stack.Item mt={0} grow={1} basis={0}>
                <OutfitDisplay
                  entries={visibleOutfits}
                  currentTab={activeTab}
                />
              </Stack.Item>
            </Stack>
          </Stack.Item>
          <Stack.Item grow={1} basis={0}>
            <Stack fill vertical>
              <Stack.Item>
                <Section>
                  <CurrentlySelectedDisplay entry={currentOutfitEntry} />
                </Section>
              </Stack.Item>
              <Stack.Item grow={1}>
                <Section fill title={name} textAlign="center">
                  {!!icon64 && (
                    <Box
                      as="img"
                      m={0}
                      height="100%"
                      style={{
                        imageRendering: 'pixelated',
                      }}
                      {...({
                        src: `data:image/jpeg;base64,${icon64}`,
                      } as Record<string, unknown>)}
                    />
                  )}
                </Section>
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};

type DisplayTabsProps = {
  categories: string[];
  selectedTab: string;
  onSelectTab: (tab: string) => void;
};

const DisplayTabs = ({
  categories,
  selectedTab,
  onSelectTab,
}: DisplayTabsProps) => {
  return (
    <Tabs textAlign="center">
      {categories.map((category) => (
        <Tabs.Tab
          key={category}
          selected={selectedTab === category}
          onClick={() => onSelectTab(category)}
        >
          {category}
        </Tabs.Tab>
      ))}
    </Tabs>
  );
};

type OutfitDisplayProps = {
  entries: DecoratedOutfitEntry[];
  currentTab: string;
};

const OutfitDisplay = ({ entries, currentTab }: OutfitDisplayProps) => {
  const { act, data } = useBackend<SelectEquipmentData>();
  const { current_outfit } = data;

  return (
    <Section fill scrollable>
      {entries.map((entry) => {
        const key = getOutfitKey(entry);
        return (
          <Button
            key={key}
            fluid
            ellipsis
            icon={entry.favorite ? 'star' : undefined}
            iconColor="gold"
            tooltip={entry.path || entry.name}
            selected={key === current_outfit}
            onClick={() => act('preview', { path: key })}
          >
            {entry.name}
          </Button>
        );
      })}
      {currentTab === 'Custom' && (
        <Button
          color="transparent"
          icon="plus"
          fluid
          onClick={() => act('customoutfit')}
        >
          Create a custom outfit...
        </Button>
      )}
    </Section>
  );
};

const CurrentlySelectedDisplay = ({
  entry,
}: {
  entry?: DecoratedOutfitEntry;
}) => {
  const { act, data } = useBackend<SelectEquipmentData>();
  const { current_outfit } = data;

  return (
    <Stack align="center">
      {entry?.path && (
        <Stack.Item>
          <Icon
            size={1.6}
            name={entry.favorite ? 'star' : 'star-o'}
            color="gold"
            style={{ cursor: 'pointer' }}
            onClick={() =>
              act('togglefavorite', {
                path: entry.path,
              })
            }
          />
        </Stack.Item>
      )}
      <Stack.Item grow={1} basis={0}>
        <Box color="label">Currently selected:</Box>
        <Box
          style={{
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis',
          }}
        >
          {entry?.name}
        </Box>
      </Stack.Item>
      <Stack.Item>
        <Button
          mr={0.8}
          lineHeight={2}
          color="green"
          onClick={() =>
            act('applyoutfit', {
              path: current_outfit,
            })
          }
        >
          Confirm
        </Button>
      </Stack.Item>
    </Stack>
  );
};
