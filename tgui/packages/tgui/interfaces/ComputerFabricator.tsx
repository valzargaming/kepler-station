import {
  Box,
  Button,
  Section,
  Stack,
  Table,
  Tooltip,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ComputerFabricatorData = {
  state?: number;
  devtype?: number;
  hw_battery?: number;
  hw_disk?: number;
  hw_netcard?: number;
  hw_tesla?: number;
  hw_nanoprint?: number;
  hw_card?: number;
  hw_cpu?: number;
  totalprice?: number;
  credits?: number;
};

export const ComputerFabricator = () => {
  const { act, data } = useBackend<ComputerFabricatorData>();
  const state = data.state ?? 0;

  return (
    <Window title="Personal Computer Vendor" width={500} height={400}>
      <Window.Content>
        <Section italic fontSize="20px">
          Your perfect device, only three steps away...
        </Section>
        {state !== 0 && (
          <Button fluid mb={1} icon="circle" onClick={() => act('clean_order')}>
            Clear Order
          </Button>
        )}
        {state === 0 && <CfStep1 />}
        {state === 1 && <CfStep2 />}
        {state === 2 && <CfStep3 />}
        {state === 3 && <CfStep4 />}
      </Window.Content>
    </Window>
  );
};

const CfStep1 = () => {
  const { act } = useBackend<ComputerFabricatorData>();
  return (
    <Section title="Step 1" minHeight="306px">
      <Box mt={5} bold textAlign="center" fontSize="40px">
        Choose your Device
      </Box>
      <Box mt={3}>
        <Stack fill>
          <Stack.Item grow>
            <Button
              fluid
              icon="laptop"
              textAlign="center"
              fontSize="30px"
              lineHeight={2}
              onClick={() =>
                act('pick_device', {
                  pick: '1',
                })
              }
            >
              Laptop
            </Button>
          </Stack.Item>
          <Stack.Item grow>
            <Button
              fluid
              icon="tablet-alt"
              textAlign="center"
              fontSize="30px"
              lineHeight={2}
              onClick={() =>
                act('pick_device', {
                  pick: '2',
                })
              }
            >
              Tablet
            </Button>
          </Stack.Item>
        </Stack>
      </Box>
    </Section>
  );
};

const CfStep2 = () => {
  const { act, data } = useBackend<ComputerFabricatorData>();
  return (
    <Section
      title="Step 2: Customize your device"
      minHeight="282px"
      buttons={
        <Box bold color="good">
          {data.totalprice ?? 0} cr
        </Box>
      }
    >
      <Table>
        <Table.Row>
          <Table.Cell bold position="relative">
            <Tooltip
              content="Allows your device to operate without external utility power source. Advanced batteries increase battery life."
              position="right"
            >
              <Box>Battery:</Box>
            </Tooltip>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_battery === 1}
              onClick={() =>
                act('hw_battery', {
                  battery: '1',
                })
              }
            >
              Standard
            </Button>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_battery === 2}
              onClick={() =>
                act('hw_battery', {
                  battery: '2',
                })
              }
            >
              Upgraded
            </Button>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_battery === 3}
              onClick={() =>
                act('hw_battery', {
                  battery: '3',
                })
              }
            >
              Advanced
            </Button>
          </Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.Cell bold position="relative">
            <Tooltip
              content="Stores file on your device. Advanced drives can store more files, but use more power, shortening battery life."
              position="right"
            >
              <Box>Hard Drive:</Box>
            </Tooltip>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_disk === 1}
              onClick={() =>
                act('hw_disk', {
                  disk: '1',
                })
              }
            >
              Standard
            </Button>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_disk === 2}
              onClick={() =>
                act('hw_disk', {
                  disk: '2',
                })
              }
            >
              Upgraded
            </Button>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_disk === 3}
              onClick={() =>
                act('hw_disk', {
                  disk: '3',
                })
              }
            >
              Advanced
            </Button>
          </Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.Cell bold position="relative">
            <Tooltip
              content="Allows your device to wirelessly connect to stationwide NTNet network. Basic cards are limited to on-station use, while advanced cards can operate anywhere near the station, which includes asteroid outposts"
              position="right"
            >
              <Box>Network Card:</Box>
            </Tooltip>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_netcard === 0}
              onClick={() =>
                act('hw_netcard', {
                  netcard: '0',
                })
              }
            >
              None
            </Button>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_netcard === 1}
              onClick={() =>
                act('hw_netcard', {
                  netcard: '1',
                })
              }
            >
              Standard
            </Button>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_netcard === 2}
              onClick={() =>
                act('hw_netcard', {
                  netcard: '2',
                })
              }
            >
              Advanced
            </Button>
          </Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.Cell bold position="relative">
            <Tooltip
              content="A device that allows for various paperwork manipulations, such as, scanning of documents or printing new ones. This device was certified EcoFriendlyPlus and is capable of recycling existing paper for printing purposes."
              position="right"
            >
              <Box>Nano Printer:</Box>
            </Tooltip>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_nanoprint === 0}
              onClick={() =>
                act('hw_nanoprint', {
                  print: '0',
                })
              }
            >
              None
            </Button>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_nanoprint === 1}
              onClick={() =>
                act('hw_nanoprint', {
                  print: '1',
                })
              }
            >
              Standard
            </Button>
          </Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.Cell bold position="relative">
            <Tooltip
              content="Adds a secondary RFID card reader, for manipulating or reading from a second standard RFID card. Please note that a primary card reader is necessary to allow the device to read your identification, but one is included in the base price."
              position="right"
            >
              <Box>Secondary Card Reader:</Box>
            </Tooltip>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_card === 0}
              onClick={() =>
                act('hw_card', {
                  card: '0',
                })
              }
            >
              None
            </Button>
          </Table.Cell>
          <Table.Cell>
            <Button
              selected={data.hw_card === 1}
              onClick={() =>
                act('hw_card', {
                  card: '1',
                })
              }
            >
              Standard
            </Button>
          </Table.Cell>
        </Table.Row>
        {data.devtype !== 2 && (
          <>
            <Table.Row>
              <Table.Cell bold position="relative">
                <Tooltip
                  content="A component critical for your device's functionality. It allows you to run programs from your hard drive. Advanced CPUs use more power, but allow you to run more programs on background at once."
                  position="right"
                >
                  <Box>Processor Unit:</Box>
                </Tooltip>
              </Table.Cell>
              <Table.Cell>
                <Button
                  selected={data.hw_cpu === 1}
                  onClick={() =>
                    act('hw_cpu', {
                      cpu: '1',
                    })
                  }
                >
                  Standard
                </Button>
              </Table.Cell>
              <Table.Cell>
                <Button
                  selected={data.hw_cpu === 2}
                  onClick={() =>
                    act('hw_cpu', {
                      cpu: '2',
                    })
                  }
                >
                  Advanced
                </Button>
              </Table.Cell>
            </Table.Row>
            <Table.Row>
              <Table.Cell bold position="relative">
                <Tooltip
                  content="An advanced wireless power relay that allows your device to connect to nearby area power controller to provide alternative power source. This component is currently unavailable on tablet computers due to size restrictions."
                  position="right"
                >
                  <Box>Tesla Relay:</Box>
                </Tooltip>
              </Table.Cell>
              <Table.Cell>
                <Button
                  selected={data.hw_tesla === 0}
                  onClick={() =>
                    act('hw_tesla', {
                      tesla: '0',
                    })
                  }
                >
                  None
                </Button>
              </Table.Cell>
              <Table.Cell>
                <Button
                  selected={data.hw_tesla === 1}
                  onClick={() =>
                    act('hw_tesla', {
                      tesla: '1',
                    })
                  }
                >
                  Standard
                </Button>
              </Table.Cell>
            </Table.Row>
          </>
        )}
      </Table>
      <Button
        fluid
        mt={3}
        color="good"
        textAlign="center"
        fontSize="18px"
        lineHeight={2}
        onClick={() => act('confirm_order')}
      >
        Confirm Order
      </Button>
    </Section>
  );
};

const CfStep3 = () => {
  const { act, data } = useBackend<ComputerFabricatorData>();
  const credits = data.credits ?? 0;
  const totalprice = data.totalprice ?? 0;

  return (
    <Section title="Step 3: Payment" minHeight="282px">
      <Box italic textAlign="center" fontSize="20px">
        Your device is ready for fabrication...
      </Box>
      <Box bold mt={2} textAlign="center" fontSize="16px">
        <Box inline>Please insert the required</Box>{' '}
        <Box inline color="good">
          {totalprice} cr
        </Box>
      </Box>
      <Box bold mt={1} textAlign="center" fontSize="18px">
        Current:
      </Box>
      <Box
        bold
        mt={0.5}
        textAlign="center"
        fontSize="18px"
        color={credits >= totalprice ? 'good' : 'bad'}
      >
        {credits} cr
      </Box>
      <Button
        fluid
        disabled={credits < totalprice}
        mt={8}
        color="good"
        textAlign="center"
        fontSize="20px"
        lineHeight={2}
        onClick={() => act('purchase')}
      >
        Purchase
      </Button>
    </Section>
  );
};

const CfStep4 = () => {
  return (
    <Section minHeight="282px">
      <Box bold textAlign="center" fontSize="28px" mt={10}>
        Thank you for your purchase!
      </Box>
      <Box italic mt={1} textAlign="center">
        If you experience any difficulties with your new device, please contact
        your local network administrator.
      </Box>
    </Section>
  );
};
