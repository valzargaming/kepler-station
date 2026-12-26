import {
  AnimatedNumber,
  Box,
  Button,
  Modal,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { formatMoney } from 'tgui-core/format';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MarketEntry = {
  id: string;
  name: string;
};

type MarketItem = {
  id: string;
  name: string;
  cost: number;
  amount: number;
  desc: string;
};

type DeliveryMethod = {
  name: string;
  price: number;
};

type BlackMarketUplinkData = {
  categories?: string[] | null;
  markets?: MarketEntry[];
  items?: MarketItem[];
  money?: number | string;
  viewing_market?: string | null;
  viewing_category?: string | null;
  buying?: BooleanLike;
  ltsrbt_built?: BooleanLike;
  delivery_methods?: DeliveryMethod[];
  delivery_method_description?: Record<string, string>;
};

export const BlackMarketUplink = () => {
  const { act, data } = useBackend<BlackMarketUplinkData>();
  const { money, viewing_market, viewing_category } = data;
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const markets = Array.isArray(data.markets) ? data.markets : [];
  const items = Array.isArray(data.items) ? data.items : [];
  const hasMoney = typeof money === 'number';
  const numericMoney = hasMoney ? money : 0;

  return (
    <Window width={600} height={480} theme="hackerman">
      <ShipmentSelector />
      <Window.Content scrollable>
        <Section
          title="Black Market Uplink"
          buttons={
            <Box inline bold>
              {hasMoney ? (
                <AnimatedNumber
                  value={numericMoney}
                  format={(value) => `${formatMoney(value)} cr`}
                />
              ) : (
                money || 'N/A cr'
              )}
            </Box>
          }
        />
        <Tabs>
          {markets.map((market) => (
            <Tabs.Tab
              key={market.id}
              selected={market.id === viewing_market}
              onClick={() =>
                act('set_market', {
                  market: market.id,
                })
              }
            >
              {market.name}
            </Tabs.Tab>
          ))}
        </Tabs>
        <Stack>
          <Stack.Item>
            <Tabs vertical>
              {categories.map((category) => (
                <Tabs.Tab
                  key={category}
                  mt={0.5}
                  selected={viewing_category === category}
                  onClick={() =>
                    act('set_category', {
                      category,
                    })
                  }
                >
                  {category}
                </Tabs.Tab>
              ))}
            </Tabs>
          </Stack.Item>
          <Stack.Item grow basis={0}>
            {items.map((item) => (
              <Box
                key={item.id || item.name}
                className="candystripe"
                p={1}
                pb={2}
              >
                <Stack align="baseline">
                  <Stack.Item grow bold>
                    {item.name}
                  </Stack.Item>
                  <Stack.Item color="label">
                    {item.amount ? `${item.amount} in stock` : 'Out of stock'}
                  </Stack.Item>
                  <Stack.Item>{`${formatMoney(item.cost)} cr`}</Stack.Item>
                  <Stack.Item>
                    <Button
                      disabled={
                        !item.amount || !hasMoney || item.cost > numericMoney
                      }
                      onClick={() =>
                        act('select', {
                          item: item.id,
                        })
                      }
                    >
                      Buy
                    </Button>
                  </Stack.Item>
                </Stack>
                {item.desc}
              </Box>
            ))}
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};

const ShipmentSelector = () => {
  const { act, data } = useBackend<BlackMarketUplinkData>();
  const { buying, ltsrbt_built, money } = data;
  if (!buying) {
    return null;
  }

  const hasMoney = typeof money === 'number';
  const numericMoney = hasMoney ? money : 0;
  const descriptions = data.delivery_method_description || {};
  const rawMethods = Array.isArray(data.delivery_methods)
    ? data.delivery_methods
    : [];
  const deliveryMethods = rawMethods.map((method) => ({
    ...method,
    description: descriptions[method.name] || '',
  }));

  return (
    <Modal textAlign="center">
      <Stack mb={1}>
        {deliveryMethods.map((method) => {
          if (method.name === 'LTSRBT' && !ltsrbt_built) {
            return null;
          }
          return (
            <Stack.Item key={method.name} mx={1} width="250px">
              <Box fontSize="30px">{method.name}</Box>
              <Box mt={1}>{method.description}</Box>
              <Button
                mt={2}
                disabled={!hasMoney || numericMoney < method.price}
                onClick={() =>
                  act('buy', {
                    method: method.name,
                  })
                }
              >
                {`${formatMoney(method.price)} cr`}
              </Button>
            </Stack.Item>
          );
        })}
      </Stack>
      <Button color="bad" onClick={() => act('cancel')}>
        Cancel
      </Button>
    </Modal>
  );
};
