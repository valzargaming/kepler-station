import { useState } from 'react';
import {
  Box,
  Button,
  Flex,
  NoticeBox,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';

import { resolveAsset } from '../assets';
import { useBackend } from '../backend';
import { Window } from '../layouts';

type Portrait = {
  title?: string;
  md5: string;
  ckey?: string;
};

type PortraitList = Portrait[] | 0 | null | undefined;

type PortraitPickerData = {
  library?: PortraitList;
  library_secure?: PortraitList;
  library_private?: PortraitList;
};

export const PortraitPicker = () => {
  const { act, data } = useBackend<PortraitPickerData>();
  const [tabIndex, setTabIndex] = useState(0);
  const [listIndex, setListIndex] = useState(0);

  const tabs = [
    {
      name: 'Common Portraits',
      assetPrefix: 'library',
      list: Array.isArray(data.library) ? data.library : [],
    },
    {
      name: 'Secure Portraits',
      assetPrefix: 'library_secure',
      list: Array.isArray(data.library_secure) ? data.library_secure : [],
    },
    {
      name: 'Private Portraits',
      assetPrefix: 'library_private',
      list: Array.isArray(data.library_private) ? data.library_private : [],
    },
  ];

  const activeTab = tabs[tabIndex] || tabs[0];
  const currentList = activeTab.list;
  const maxIndex = Math.max(0, currentList.length - 1);
  const safeIndex = Math.min(listIndex, maxIndex);
  const currentPortrait = currentList[safeIndex];
  const currentPortraitAssetName = currentPortrait
    ? `${activeTab.assetPrefix}_${currentPortrait.md5}`
    : '';
  const currentPortraitTitle =
    currentPortrait?.title || currentPortraitAssetName;

  return (
    <Window theme="ntos" title="Portrait Picker" width={400} height={406}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section fitted>
              <Tabs fluid textAlign="center">
                {tabs.map((tabObj, index) => (
                  <Tabs.Tab
                    key={tabObj.assetPrefix}
                    selected={index === tabIndex}
                    onClick={() => {
                      setListIndex(0);
                      setTabIndex(index);
                    }}
                  >
                    {tabObj.name}
                  </Tabs.Tab>
                ))}
              </Tabs>
            </Section>
          </Stack.Item>
          <Stack.Item grow>
            <Section fill>
              <Flex
                height="100%"
                align="center"
                justify="center"
                direction="column"
              >
                {currentPortrait ? (
                  <>
                    <Flex.Item>
                      <img
                        src={resolveAsset(currentPortraitAssetName)}
                        alt={currentPortraitTitle}
                        height="96px"
                        width="96px"
                        style={{
                          verticalAlign: 'middle',
                          imageRendering: 'pixelated',
                        }}
                      />
                    </Flex.Item>
                    <Flex.Item className="Section__titleText">
                      {currentPortraitTitle}
                    </Flex.Item>
                  </>
                ) : (
                  <Flex.Item>
                    <Box color="label">
                      No portraits available in this library.
                    </Box>
                  </Flex.Item>
                )}
              </Flex>
            </Section>
          </Stack.Item>
          <Stack.Item>
            <Section>
              <Flex justify="space-between">
                <Flex.Item grow={1}>
                  <Button
                    icon="angle-double-left"
                    disabled={!currentPortrait || safeIndex === 0}
                    onClick={() => setListIndex(0)}
                  />
                </Flex.Item>
                <Flex.Item grow={3}>
                  <Button
                    disabled={!currentPortrait || safeIndex === 0}
                    icon="chevron-left"
                    onClick={() => setListIndex(Math.max(0, safeIndex - 1))}
                  />
                </Flex.Item>
                <Flex.Item grow={3}>
                  <Button
                    icon="check"
                    disabled={!currentPortrait}
                    onClick={() =>
                      act('select', {
                        tab: tabIndex + 1,
                        selected: safeIndex + 1,
                      })
                    }
                  >
                    Select Portrait
                  </Button>
                </Flex.Item>
                <Flex.Item grow={1}>
                  <Button
                    icon="chevron-right"
                    disabled={!currentPortrait || safeIndex >= maxIndex}
                    onClick={() =>
                      setListIndex(Math.min(maxIndex, safeIndex + 1))
                    }
                  />
                </Flex.Item>
                <Flex.Item>
                  <Button
                    icon="angle-double-right"
                    disabled={!currentPortrait || safeIndex >= maxIndex}
                    onClick={() => setListIndex(maxIndex)}
                  />
                </Flex.Item>
              </Flex>
            </Section>
          </Stack.Item>
          <Stack.Item>
            <NoticeBox info>
              Only the 23x23 or 24x24 canvas size art can be displayed. Make
              sure you read the warning below before embracing the wide
              wonderful world of artistic expression!
            </NoticeBox>
            <NoticeBox danger mb={0}>
              WARNING: While Central Command loves art as much as you do,
              choosing erotic art will lead to severe consequences.
              Additionally, Central Command reserves the right to request you
              change your display portrait, for any reason.
            </NoticeBox>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
