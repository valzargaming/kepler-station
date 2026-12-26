import { useState } from 'react';
import { Box, Button, NumberInput, Stack } from 'tgui-core/components';
import { BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type RouletteData = {
  IsAnchored?: BooleanLike;
  BetAmount?: number;
  BetType?: string;
  HouseBalance?: number | null;
  LastSpin?: number;
  Spinning?: BooleanLike;
  AccountBalance?: number;
  CanUnbolt?: BooleanLike;
};

const getNumberColor = (number: number) => {
  if (number === 0) {
    return 'green';
  }

  const evenRedRanges = [
    [1, 10],
    [19, 28],
  ];
  let oddRed = true;

  for (const range of evenRedRanges) {
    if (number >= range[0] && number <= range[1]) {
      oddRed = false;
      break;
    }
  }

  const isEven = number % 2 === 0;

  return (oddRed ? isEven : !isEven) ? 'red' : 'black';
};

export const RouletteNumberButton = ({ number }: { number: number }) => {
  const { act } = useBackend<RouletteData>();

  return (
    <Button
      bold
      color={getNumberColor(number)}
      width="40px"
      height="28px"
      fontSize="20px"
      textAlign="center"
      mb={0}
      className="Roulette__board-extrabutton"
      onClick={() => act('ChangeBetType', { type: number.toString() })}
    >
      {number}
    </Button>
  );
};

export const RouletteBoard = () => {
  const { act } = useBackend<RouletteData>();

  const firstRow = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36];
  const secondRow = [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35];
  const thirdRow = [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34];

  return (
    <table
      className="Table"
      style={{
        // Setting it to 1 px makes sure it always takes up minimum width
        width: '1px',
      }}
    >
      <tbody>
        <tr className="Roulette__board-row">
          <td rowSpan={3} className="Roulette__board-cell">
            <Button
              color="transparent"
              height="88px"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: '0' })}
            >
              0
            </Button>
          </td>
          {firstRow.map((number) => (
            <td
              key={number}
              className="Roulette__board-cell Table__cell-collapsing"
            >
              <RouletteNumberButton number={number} />
            </td>
          ))}
          <td className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 's3rd col' })}
            >
              2 to 1
            </Button>
          </td>
        </tr>
        <tr>
          {secondRow.map((number) => (
            <td
              key={number}
              className="Roulette__board-cell Table__cell-collapsing"
            >
              <RouletteNumberButton number={number} />
            </td>
          ))}
          <td className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 's2nd col' })}
            >
              2 to 1
            </Button>
          </td>
        </tr>
        <tr>
          {thirdRow.map((number) => (
            <td
              key={number}
              className="Roulette__board-cell Table__cell-collapsing"
            >
              <RouletteNumberButton number={number} />
            </td>
          ))}
          <td className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 's1st col' })}
            >
              2 to 1
            </Button>
          </td>
        </tr>
        <tr>
          <td />
          <td colSpan={4} className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 's1-12' })}
            >
              1st 12
            </Button>
          </td>
          <td colSpan={4} className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 's13-24' })}
            >
              2nd 12
            </Button>
          </td>
          <td colSpan={4} className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 's25-36' })}
            >
              3rd 12
            </Button>
          </td>
        </tr>
        <tr>
          <td />
          <td colSpan={2} className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 's1-18' })}
            >
              1-18
            </Button>
          </td>
          <td colSpan={2} className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 'even' })}
            >
              Even
            </Button>
          </td>
          <td colSpan={2} className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="black"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 'black' })}
            >
              Black
            </Button>
          </td>
          <td colSpan={2} className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="red"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 'red' })}
            >
              Red
            </Button>
          </td>
          <td colSpan={2} className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 'odd' })}
            >
              Odd
            </Button>
          </td>
          <td colSpan={2} className="Roulette__board-cell">
            <Button
              fluid
              bold
              color="transparent"
              className="Roulette__board-extrabutton"
              onClick={() => act('ChangeBetType', { type: 's19-36' })}
            >
              19-36
            </Button>
          </td>
        </tr>
      </tbody>
    </table>
  );
};

export const RouletteBetTable = () => {
  const { act, data } = useBackend<RouletteData>();
  const [customBet, setCustomBet] = useState(500);

  const rawBetType = data.BetType ?? '';
  const betType = rawBetType.startsWith('s')
    ? rawBetType.substring(1)
    : rawBetType;
  const lastSpin = data.LastSpin ?? 0;

  return (
    <table className="Roulette__lowertable">
      <tbody>
        <tr>
          <th
            className={classes([
              'Roulette',
              'Roulette__lowertable--cell',
              'Roulette__lowertable--header',
            ])}
          >
            Last Spun:
          </th>
          <th
            className={classes([
              'Roulette',
              'Roulette__lowertable--cell',
              'Roulette__lowertable--header',
            ])}
          >
            Current Bet:
          </th>
        </tr>
        <tr>
          <td
            className={classes([
              'Roulette',
              'Roulette__lowertable--cell',
              'Roulette__lowertable--spinresult',
              `Roulette__lowertable--spinresult-${getNumberColor(lastSpin)}`,
            ])}
          >
            {lastSpin}
          </td>
          <td
            className={classes([
              'Roulette',
              'Roulette__lowertable--cell',
              'Roulette__lowertable--betscell',
            ])}
          >
            <Box bold mt={1} mb={1} fontSize="25px" textAlign="center">
              {data.BetAmount ?? 0} cr on {betType}
            </Box>
            <Box ml={1} mr={1}>
              <Button
                fluid
                onClick={() =>
                  act('ChangeBetAmount', {
                    amount: 10,
                  })
                }
              >
                Bet 10 cr
              </Button>
              <Button
                fluid
                onClick={() =>
                  act('ChangeBetAmount', {
                    amount: 50,
                  })
                }
              >
                Bet 50 cr
              </Button>
              <Button
                fluid
                onClick={() =>
                  act('ChangeBetAmount', {
                    amount: 100,
                  })
                }
              >
                Bet 100 cr
              </Button>
              <Button
                fluid
                onClick={() =>
                  act('ChangeBetAmount', {
                    amount: 500,
                  })
                }
              >
                Bet 500 cr
              </Button>
              <Stack mt={0.5}>
                <Stack.Item grow>
                  <Button
                    fluid
                    onClick={() =>
                      act('ChangeBetAmount', {
                        amount: customBet,
                      })
                    }
                  >
                    Bet custom amount...
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <NumberInput
                    value={customBet}
                    minValue={10}
                    maxValue={500}
                    step={10}
                    stepPixelSize={4}
                    width="40px"
                    onChange={(value) => setCustomBet(value)}
                  />
                </Stack.Item>
              </Stack>
            </Box>
          </td>
        </tr>
        <tr>
          <td colSpan={2}>
            <Box bold m={1} fontSize="14px" textAlign="center">
              Swipe an ID card with a connected account to spin!
            </Box>
          </td>
        </tr>
        <tr>
          <td className="Roulette__lowertable--cell">
            <Box inline bold mr={1}>
              House Balance:
            </Box>
            <Box inline>
              {data.HouseBalance ? `${data.HouseBalance} cr` : 'None'}
            </Box>
          </td>
          <td className="Roulette__lowertable--cell">
            <Button
              fluid
              m={1}
              color="transparent"
              textAlign="center"
              onClick={() => act('anchor')}
            >
              {data.IsAnchored ? 'Bolted' : 'Unbolted'}
            </Button>
          </td>
        </tr>
      </tbody>
    </table>
  );
};

export const Roulette = () => {
  return (
    <Window width={603} height={475} theme="cardtable">
      <Window.Content>
        <RouletteBoard />
        <RouletteBetTable />
      </Window.Content>
    </Window>
  );
};
