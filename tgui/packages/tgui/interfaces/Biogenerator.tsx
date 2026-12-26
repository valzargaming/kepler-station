import { useState } from 'react';
import {
  Box,
  Button,
  Dimmer,
  Flex,
  Icon,
  Input,
  NoticeBox,
  NumberInput,
  Section,
  Table,
  Tabs,
} from 'tgui-core/components';
import { formatMoney } from 'tgui-core/format';
import { BooleanLike, classes } from 'tgui-core/react';
import { createSearch } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

const MAX_SEARCH_RESULTS = 25;

type BiogeneratorItem = {
  id: string;
  name: string;
  cost: number;
};

type BiogeneratorCategory = {
  name: string;
  items?: BiogeneratorItem[] | null;
};

type BiogeneratorData = {
  beaker: BooleanLike;
  biomass?: number;
  processing: BooleanLike;
  can_process: BooleanLike;
  categories?: BiogeneratorCategory[];
};

export const Biogenerator = () => {
  const { data } = useBackend<BiogeneratorData>();
  const { beaker, processing } = data;

  return (
    <Window width={550} height={420}>
      {!!processing && (
        <Dimmer fontSize="32px">
          <Icon name="cog" spin />
          {' Processing...'}
        </Dimmer>
      )}
      <Window.Content scrollable>
        {!beaker && <NoticeBox>No Container</NoticeBox>}
        {!!beaker && <BiogeneratorContent />}
      </Window.Content>
    </Window>
  );
};

export const BiogeneratorContent = () => {
  const { act, data } = useBackend<BiogeneratorData>();
  const { biomass = 0, can_process, categories = [] } = data;
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const activeCategory =
    (selectedCategory &&
    categories.some((category) => category.name === selectedCategory)
      ? selectedCategory
      : null) ||
    categories[0]?.name ||
    null;

  const testSearch = createSearch<BiogeneratorItem>(
    searchText,
    (item) => item.name,
  );
  const items =
    searchText.length > 0
      ? categories
          .flatMap((category) => category.items || [])
          .filter(testSearch)
          .slice(0, MAX_SEARCH_RESULTS)
      : categories.find((category) => category.name === activeCategory)
          ?.items || [];

  return (
    <Section
      title={
        <Box inline color={biomass > 0 ? 'good' : 'bad'}>
          {formatMoney(biomass)} Biomass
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
          <Button icon="eject" onClick={() => act('detach')}>
            Eject
          </Button>
          <Button
            icon="cog"
            disabled={!can_process}
            onClick={() => act('activate')}
          >
            Activate
          </Button>
        </>
      }
    >
      <Flex>
        {searchText.length === 0 && (
          <Flex.Item>
            <Tabs vertical>
              {categories.map((category) => (
                <Tabs.Tab
                  key={category.name}
                  selected={category.name === activeCategory}
                  onClick={() => setSelectedCategory(category.name)}
                >
                  {category.name} ({category.items?.length || 0})
                </Tabs.Tab>
              ))}
            </Tabs>
          </Flex.Item>
        )}
        <Flex.Item grow={1} basis={0}>
          {items.length === 0 && (
            <NoticeBox>
              {searchText.length === 0
                ? 'No items in this category.'
                : 'No results found.'}
            </NoticeBox>
          )}
          <Table>
            <ItemList biomass={biomass} items={items} />
          </Table>
        </Flex.Item>
      </Flex>
    </Section>
  );
};

type HoveredItem = {
  id: string;
  cost: number;
  amount: number;
};

const ItemList = ({
  biomass,
  items,
}: {
  biomass: number;
  items: BiogeneratorItem[];
}) => {
  const { act } = useBackend<BiogeneratorData>();
  const [hoveredItem, setHoveredItem] = useState<HoveredItem | null>(null);
  const [amounts, setAmounts] = useState<Record<string, number>>({});

  return (
    <>
      {items.map((item) => {
        const amount = amounts[item.id] ?? 1;
        const notSameItem = hoveredItem !== null && hoveredItem.id !== item.id;
        const notEnoughHovered =
          hoveredItem !== null &&
          biomass - hoveredItem.cost * hoveredItem.amount < item.cost * amount;
        const disabled =
          biomass < item.cost * amount || (notSameItem && notEnoughHovered);

        return (
          <Table.Row key={item.id}>
            <Table.Cell>
              <span
                className={classes(['design32x32', item.id])}
                style={{
                  verticalAlign: 'middle',
                }}
              />{' '}
              <b>{item.name}</b>
            </Table.Cell>
            <Table.Cell collapsing>
              <NumberInput
                value={Math.round(amount)}
                width="35px"
                step={1}
                minValue={1}
                maxValue={10}
                onChange={(value) =>
                  setAmounts((prev) => ({
                    ...prev,
                    [item.id]: value,
                  }))
                }
              />
            </Table.Cell>
            <Table.Cell collapsing>
              <Button
                style={{
                  textAlign: 'right',
                }}
                fluid
                disabled={disabled}
                onMouseEnter={() =>
                  setHoveredItem({
                    id: item.id,
                    cost: item.cost,
                    amount,
                  })
                }
                onMouseLeave={() => setHoveredItem(null)}
                onClick={() =>
                  act('create', {
                    id: item.id,
                    amount,
                  })
                }
              >
                {`${item.cost * amount} BIO`}
              </Button>
            </Table.Cell>
          </Table.Row>
        );
      })}
    </>
  );
};
