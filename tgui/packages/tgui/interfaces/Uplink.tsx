import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';
import { formatMoney } from 'tgui-core/format';
import { BooleanLike } from 'tgui-core/react';
import { createSearch, decodeHtmlEntities } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

const MAX_SEARCH_RESULTS = 25;

type UplinkItem = {
  name: string;
  cost: number;
  desc: string;
};

type UplinkCategory = {
  name: string;
  items?: UplinkItem[] | null;
};

type UplinkData = {
  telecrystals?: number;
  compactMode?: BooleanLike;
  lockable?: BooleanLike;
  categories?: UplinkCategory[];
};

export const Uplink = () => {
  const { data } = useBackend<UplinkData>();
  const { telecrystals = 0 } = data;

  return (
    <Window width={620} height={580} theme="syndicate">
      <Window.Content scrollable>
        <GenericUplink currencyAmount={telecrystals} currencySymbol="TC" />
      </Window.Content>
    </Window>
  );
};

type GenericUplinkProps = {
  currencyAmount?: number;
  currencySymbol?: string;
};

export const GenericUplink = ({
  currencyAmount = 0,
  currencySymbol = 'cr',
}: GenericUplinkProps) => {
  const { act, data } = useBackend<UplinkData>();
  const { compactMode, lockable } = data;
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(
    categories[0]?.name,
  );
  const activeCategory =
    categories.find((category) => category.name === selectedCategory) ||
    categories[0];

  const testSearch = createSearch<UplinkItem>(
    searchText,
    (item) => `${item.name} ${item.desc}`,
  );
  const items: UplinkItem[] =
    searchText.length > 0
      ? categories
          .flatMap((category) => category.items || [])
          .filter(testSearch)
          .slice(0, MAX_SEARCH_RESULTS)
      : activeCategory?.items || [];

  return (
    <Section
      title={
        <Box inline color={currencyAmount > 0 ? 'good' : 'bad'}>
          {formatMoney(currencyAmount)} {currencySymbol}
        </Box>
      }
      buttons={
        <>
          Search
          <Input
            autoFocus
            value={searchText}
            onChange={(value) => setSearchText(value)}
            mx={1}
          />
          <Button
            icon={compactMode ? 'list' : 'info'}
            onClick={() => act('compact_toggle')}
          >
            {compactMode ? 'Compact' : 'Detailed'}
          </Button>
          {!!lockable && (
            <Button icon="lock" onClick={() => act('lock')}>
              Lock
            </Button>
          )}
        </>
      }
    >
      <Stack>
        {searchText.length === 0 && (
          <Stack.Item>
            <Tabs vertical>
              {categories.map((category) => (
                <Tabs.Tab
                  key={category.name}
                  selected={category.name === activeCategory?.name}
                  onClick={() => setSelectedCategory(category.name)}
                >
                  {category.name} ({category.items?.length || 0})
                </Tabs.Tab>
              ))}
            </Tabs>
          </Stack.Item>
        )}
        <Stack.Item grow basis={0}>
          {items.length === 0 && (
            <NoticeBox>
              {searchText.length === 0
                ? 'No items in this category.'
                : 'No results found.'}
            </NoticeBox>
          )}
          <ItemList
            compactMode={Boolean(searchText.length > 0 || compactMode)}
            currencyAmount={currencyAmount}
            currencySymbol={currencySymbol}
            items={items}
          />
        </Stack.Item>
      </Stack>
    </Section>
  );
};

type ItemListProps = {
  compactMode: boolean;
  currencyAmount: number;
  currencySymbol: string;
  items: UplinkItem[];
};

const ItemList = ({
  compactMode,
  currencyAmount,
  currencySymbol,
  items: rawItems,
}: ItemListProps) => {
  const { act } = useBackend<UplinkData>();
  const [hoveredItem, setHoveredItem] = useState<UplinkItem | null>(null);
  const hoveredCost =
    hoveredItem && currencyAmount >= hoveredItem.cost ? hoveredItem.cost : 0;

  const items = rawItems.map((item) => {
    const notSameItem = hoveredItem !== null && hoveredItem.name !== item.name;
    const notEnoughHovered = currencyAmount - hoveredCost < item.cost;
    const disabledDueToHovered = notSameItem && notEnoughHovered;
    const disabled = currencyAmount < item.cost || disabledDueToHovered;
    return {
      ...item,
      disabled,
    };
  });

  if (compactMode) {
    return (
      <Table>
        {items.map((item) => (
          <Table.Row key={item.name} className="candystripe">
            <Table.Cell bold>{decodeHtmlEntities(item.name)}</Table.Cell>
            <Table.Cell collapsing textAlign="right">
              <Button
                fluid
                disabled={item.disabled}
                tooltip={decodeHtmlEntities(item.desc)}
                tooltipPosition="left"
                onMouseEnter={() => setHoveredItem(item)}
                onMouseLeave={() => setHoveredItem(null)}
                onClick={() =>
                  act('buy', {
                    name: item.name,
                  })
                }
              >
                {`${formatMoney(item.cost)} ${currencySymbol}`}
              </Button>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>
    );
  }

  return (
    <>
      {items.map((item) => (
        <Section
          key={item.name}
          title={decodeHtmlEntities(item.name)}
          buttons={
            <Button
              disabled={item.disabled}
              onMouseEnter={() => setHoveredItem(item)}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={() =>
                act('buy', {
                  name: item.name,
                })
              }
            >
              {`${formatMoney(item.cost)} ${currencySymbol}`}
            </Button>
          }
        >
          {decodeHtmlEntities(item.desc)}
        </Section>
      ))}
    </>
  );
};
