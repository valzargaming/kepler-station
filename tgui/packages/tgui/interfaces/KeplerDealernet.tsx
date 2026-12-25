import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NumberInput,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DealernetListing = {
  id: number;
  item_name: string;
  base_value: number;
  vendor_price: number;
  price: number;
  sold: boolean;
  retrieved: boolean;
  direction: string;
};

type DealernetMessage = {
  from: string;
  to: string;
  text: string;
};

type DealernetData = {
  zone_id: string;
  listings: DealernetListing[];
  messages: DealernetMessage[];
  stability: number;
};

export const KeplerDealernet = () => {
  const { act, data } = useBackend<DealernetData>();
  const { zone_id = 'bunker', listings = [], messages = [], stability = 0 } = data;
  const [itemName, setItemName] = useState('');
  const [baseValue, setBaseValue] = useState(50);
  const [vendorPrice, setVendorPrice] = useState(25);
  const [credits, setCredits] = useState(200);
  const [msgTo, setMsgTo] = useState('');
  const [msgText, setMsgText] = useState('');

  return (
    <Window title="Dealernet Dead-Drop Terminal" width={680} height={540}>
      <Window.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section title={`Terminal — ${zone_id.toUpperCase()}`}>
              <LabeledList>
                <LabeledList.Item label="Sociostatic Stability">
                  {stability} / 1000
                </LabeledList.Item>
                <LabeledList.Item label="Available Credits">
                  <NumberInput
                    minValue={0}
                    maxValue={100000}
                    step={10}
                    value={credits}
                    onChange={(value) => setCredits(value)}
                  />
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
          <Stack.Item>
            <Section title="Active Listings">
              {listings.length === 0 ? (
                <Box color="label">No listings posted on Dealernet.</Box>
              ) : (
                <Table>
                  <Table.Row header>
                    <Table.Cell>Item</Table.Cell>
                    <Table.Cell collapsing>Base + Vendor</Table.Cell>
                    <Table.Cell collapsing>Price</Table.Cell>
                    <Table.Cell collapsing>Status</Table.Cell>
                    <Table.Cell collapsing>Action</Table.Cell>
                  </Table.Row>
                  {listings.map((item) => (
                    <Table.Row key={item.id}>
                      <Table.Cell>{item.item_name}</Table.Cell>
                      <Table.Cell collapsing>
                        {item.base_value} + {item.vendor_price}
                      </Table.Cell>
                      <Table.Cell collapsing>{item.price}</Table.Cell>
                      <Table.Cell collapsing>
                        {item.retrieved
                          ? 'RETRIEVED'
                          : item.sold
                            ? `DROP ${item.direction}`
                            : 'OPEN'}
                      </Table.Cell>
                      <Table.Cell collapsing>
                        {!item.sold ? (
                          <Button
                            icon="shopping-cart"
                            onClick={() =>
                              act('buy_listing', { id: item.id, credits })
                            }
                          >
                            Buy
                          </Button>
                        ) : !item.retrieved ? (
                          <Button
                            icon="box-open"
                            onClick={() => act('retrieve_drop', { id: item.id })}
                          >
                            Retrieve
                          </Button>
                        ) : null}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table>
              )}
            </Section>
          </Stack.Item>
          <Stack.Item>
            <Section title="Post Dead-Drop Listing">
              <Stack align="center">
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Item name"
                    value={itemName}
                    onChange={(value) => setItemName(value)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <NumberInput
                    minValue={0}
                    maxValue={50000}
                    value={baseValue}
                    format={(v) => `Base ${v}`}
                    onChange={(v) => setBaseValue(v)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <NumberInput
                    minValue={0}
                    maxValue={50000}
                    value={vendorPrice}
                    format={(v) => `Vendor ${v}`}
                    onChange={(v) => setVendorPrice(v)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="plus"
                    disabled={!itemName.trim()}
                    onClick={() => {
                      act('create_listing', {
                        item_name: itemName.trim(),
                        base_value: baseValue,
                        vendor_price: vendorPrice,
                      });
                      setItemName('');
                    }}
                  >
                    Post
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
          <Stack.Item>
            <Section title="Encrypted Channel">
              <Box maxHeight="110px" overflowY="auto" mb={1}>
                {messages.length === 0 ? (
                  <Box color="label">No messages.</Box>
                ) : (
                  messages.map((m, idx) => (
                    <Box key={idx}>
                      <b>
                        {m.from} → {m.to}:
                      </b>{' '}
                      {m.text}
                    </Box>
                  ))
                )}
              </Box>
              <Stack>
                <Stack.Item width="140px">
                  <Input
                    fluid
                    placeholder="Recipient"
                    value={msgTo}
                    onChange={(value) => setMsgTo(value)}
                  />
                </Stack.Item>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Message"
                    value={msgText}
                    onChange={(value) => setMsgText(value)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="paper-plane"
                    disabled={!msgTo.trim() || !msgText.trim()}
                    onClick={() => {
                      act('send_message', {
                        to: msgTo.trim(),
                        text: msgText.trim(),
                      });
                      setMsgText('');
                    }}
                  >
                    Send
                  </Button>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
