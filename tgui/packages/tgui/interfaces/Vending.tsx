import { Box, Button, Section, Table } from 'tgui-core/components';
import { BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type VendingUser = {
  name: string;
  cash: number;
  job?: string;
  department?: string;
};

type VendingProduct = {
  name: string;
  price: number;
  path?: string;
  max_amount?: number;
  ref?: string;
  premium?: BooleanLike;
  img?: string;
};

type VendingData = {
  onstation?: BooleanLike;
  department?: string;
  jobDiscount?: number;
  user?: VendingUser;
  product_records?: VendingProduct[];
  coin_records?: VendingProduct[];
  hidden_records?: VendingProduct[];
  stock?: Record<string, number>;
  extended_inventory?: BooleanLike;
  access?: BooleanLike;
  vending_machine_input?: VendingProduct[];
};

const VendingRow = ({
  product,
  productStock,
  custom,
}: {
  product: VendingProduct;
  productStock: number;
  custom: boolean;
}) => {
  const { act, data } = useBackend<VendingData>();
  const { onstation, department, user, jobDiscount = 1, access } = data;
  const discount = Boolean(
    onstation &&
      !product.premium &&
      department &&
      user?.department === department,
  );
  const effectivePrice =
    !onstation || product.price === 0
      ? 0
      : discount
        ? Math.max(Math.round(product.price * jobDiscount), 1)
        : product.price;
  const free = effectivePrice === 0;
  const maxAmount = product.max_amount ?? 0;

  return (
    <Table.Row>
      <Table.Cell collapsing>
        {product.img ? (
          <img
            src={`data:image/jpeg;base64,${product.img}`}
            alt={product.name}
            style={{
              verticalAlign: 'middle',
            }}
          />
        ) : (
          <span
            className={classes(['vending32x32', product.path || ''])}
            style={{
              verticalAlign: 'middle',
            }}
          />
        )}
      </Table.Cell>
      <Table.Cell bold>{product.name}</Table.Cell>
      <Table.Cell collapsing textAlign="center">
        <Box
          color={
            custom
              ? 'good'
              : productStock <= 0
                ? 'bad'
                : productStock <= maxAmount / 2
                  ? 'average'
                  : 'good'
          }
        >
          {productStock} in stock
        </Box>
      </Table.Cell>
      <Table.Cell collapsing textAlign="center">
        {custom ? (
          <Button
            fluid
            onClick={() =>
              act('dispense', {
                item: product.name,
              })
            }
          >
            {access ? 'FREE' : `${product.price} cr`}
          </Button>
        ) : (
          <Button
            fluid
            disabled={
              productStock <= 0 ||
              (!free && (!user || effectivePrice > user.cash))
            }
            onClick={() =>
              act('vend', {
                ref: product.ref,
              })
            }
          >
            {free ? 'FREE' : `${effectivePrice} cr`}
          </Button>
        )}
      </Table.Cell>
    </Table.Row>
  );
};

export const Vending = () => {
  const { data } = useBackend<VendingData>();
  const {
    user,
    onstation,
    product_records = [],
    coin_records = [],
    hidden_records = [],
    stock = {},
  } = data;

  let inventory: VendingProduct[];
  let custom = false;
  if (data.vending_machine_input) {
    inventory = data.vending_machine_input;
    custom = true;
  } else {
    inventory = [...product_records, ...coin_records];
    if (data.extended_inventory) {
      inventory = [...inventory, ...hidden_records];
    }
  }
  inventory = inventory.filter((item) => !!item);

  return (
    <Window title="Vending Machine" width={450} height={600}>
      <Window.Content scrollable>
        {!!onstation && (
          <Section title="User">
            {user ? (
              <Box>
                Welcome, <b>{user.name}</b>, <b>{user.job || 'Unemployed'}</b>!
                <br />
                Your balance is <b>{user.cash} credits</b>.
              </Box>
            ) : (
              <Box color="light-grey">
                No registered ID card!
                <br />
                Please contact your local HoP!
              </Box>
            )}
          </Section>
        )}
        <Section title="Products">
          <Table>
            {inventory.map((product) => (
              <VendingRow
                key={product.ref || product.name}
                custom={custom}
                product={product}
                productStock={stock[product.name] ?? 0}
              />
            ))}
          </Table>
        </Section>
      </Window.Content>
    </Window>
  );
};
