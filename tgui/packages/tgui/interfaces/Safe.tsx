import { Fragment } from 'react';
import { Box, Button, Icon, Image, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { resolveAsset } from '../assets';
import { useBackend } from '../backend';
import { Window } from '../layouts';

type SafeItem = {
  name: string;
  sprite?: string;
};

type SafeData = {
  dial?: number;
  open?: BooleanLike;
  locked?: BooleanLike;
  broken?: BooleanLike;
  contents?: SafeItem[];
};

export const Safe = () => {
  const { data } = useBackend<SafeData>();
  const { dial = 0, open } = data;

  return (
    <Window width={625} height={800} theme="ntos">
      <Window.Content>
        <Box className="Safe__engraving">
          <Dialer />
          <Box>
            <Box className="Safe__engraving-hinge" top="25%" />
            <Box className="Safe__engraving-hinge" top="75%" />
          </Box>
          <Icon
            className="Safe__engraving-arrow"
            name="long-arrow-alt-down"
            size={5}
          />
          <br />
          {open ? (
            <Contents />
          ) : (
            <Image
              className="Safe__dial"
              src={resolveAsset('safe_dial.png')}
              style={{
                transform: `rotate(-${3.6 * dial}deg)`,
              }}
            />
          )}
        </Box>
        {!open && <Help />}
      </Window.Content>
    </Window>
  );
};

const Dialer = () => {
  const { act, data } = useBackend<SafeData>();
  const { dial = 0, open, locked, broken } = data;

  const dialButton = (amount: number, right?: boolean) => (
    <Button
      key={`${right ? 'right' : 'left'}-${amount}`}
      disabled={Boolean(open || (right && !locked) || broken)}
      icon={`arrow-${right ? 'right' : 'left'}`}
      iconPosition={right ? 'right' : 'left'}
      onClick={() =>
        act(!right ? 'turnright' : 'turnleft', {
          num: amount,
        })
      }
    >
      {`${right ? 'Right' : 'Left'} ${amount}`}
    </Button>
  );

  return (
    <Box className="Safe__dialer">
      <Button
        disabled={Boolean(locked && !broken)}
        icon={open ? 'lock' : 'lock-open'}
        mb="0.5rem"
        onClick={() => act('open')}
      >
        {open ? 'Close' : 'Open'}
      </Button>
      <br />
      <Box position="absolute">
        {dialButton(50)}
        {dialButton(10)}
        {dialButton(1)}
      </Box>
      <Box className="Safe__dialer-right" position="absolute" right="5px">
        {dialButton(1, true)}
        {dialButton(10, true)}
        {dialButton(50, true)}
      </Box>
      <Box className="Safe__dialer-number">{dial}</Box>
    </Box>
  );
};

const Contents = () => {
  const { act, data } = useBackend<SafeData>();
  const contents = Array.isArray(data.contents) ? data.contents : [];

  return (
    <Box className="Safe__contents" overflow="auto">
      {contents.map((item, index) => (
        <Fragment key={`${item.name}-${index}`}>
          <Button
            mb="0.5rem"
            onClick={() =>
              act('retrieve', {
                index: index + 1,
              })
            }
          >
            {!!item.sprite && (
              <Image
                src={`${item.sprite}.png`}
                verticalAlign="middle"
                ml="-6px"
                mr="0.5rem"
              />
            )}
            {item.name}
          </Button>
          <br />
        </Fragment>
      ))}
    </Box>
  );
};

const Help = () => {
  return (
    <Section
      className="Safe__help"
      title="Safe opening instructions (because you all keep forgetting)"
    >
      <Box>
        1. Turn the dial left to the first number.
        <br />
        2. Turn the dial right to the second number.
        <br />
        3. Continue repeating this process for each number, switching between
        left and right each time.
        <br />
        4. Open the safe.
      </Box>
      <Box bold>
        To lock fully, turn the dial to the left after closing the safe.
      </Box>
    </Section>
  );
};
