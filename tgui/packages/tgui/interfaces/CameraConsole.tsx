import { useState } from 'react';
import { Button, ByondUi, Input, Section, Stack } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { createSearch } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

export type Camera = {
  name: string;
  status?: BooleanLike;
};

type CameraConsoleData = {
  mapRef?: string;
  network?: string[];
  activeCamera?: Camera | null;
  cameras?: Camera[];
};

/**
 * Returns previous and next camera names relative to the currently
 * active camera.
 */
export const prevNextCamera = (
  cameras: Camera[],
  activeCamera?: Camera | null,
): [string | undefined, string | undefined] => {
  if (!activeCamera) {
    return [undefined, undefined];
  }
  const index = cameras.findIndex(
    (camera) => camera.name === activeCamera.name,
  );
  if (index === -1) {
    return [undefined, undefined];
  }
  return [cameras[index - 1]?.name, cameras[index + 1]?.name];
};

/**
 * Camera selector.
 *
 * Filters cameras, applies search terms and sorts them alphabetically.
 */
export const selectCameras = (
  cameras: Camera[] = [],
  searchText = '',
): Camera[] => {
  const testSearch = createSearch<Camera>(searchText, (camera) => camera.name);
  let filtered = (Array.isArray(cameras) ? cameras : []).filter(
    (camera): camera is Camera => Boolean(camera?.name),
  );
  if (searchText) {
    filtered = filtered.filter(testSearch);
  }
  return [...filtered].sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
};

export const CameraConsole = () => {
  const { act, data } = useBackend<CameraConsoleData>();
  const { mapRef, activeCamera } = data;
  const cameras = selectCameras(data.cameras);
  const [prevCameraName, nextCameraName] = prevNextCamera(
    cameras,
    activeCamera,
  );

  return (
    <Window width={870} height={708}>
      <Window.Content>
        <Stack fill>
          <Stack.Item width="220px">
            <CameraConsoleContent />
          </Stack.Item>
          <Stack.Item grow>
            <Stack vertical fill>
              <Stack.Item>
                <Stack align="center">
                  <Stack.Item grow>
                    <b>Camera: </b>
                    {activeCamera?.name || '—'}
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="chevron-left"
                      disabled={!prevCameraName}
                      onClick={() =>
                        prevCameraName &&
                        act('switch_camera', {
                          name: prevCameraName,
                        })
                      }
                    />
                    <Button
                      icon="chevron-right"
                      disabled={!nextCameraName}
                      onClick={() =>
                        nextCameraName &&
                        act('switch_camera', {
                          name: nextCameraName,
                        })
                      }
                    />
                  </Stack.Item>
                </Stack>
              </Stack.Item>
              <Stack.Item grow>
                <ByondUi
                  height="100%"
                  width="100%"
                  params={{
                    id: mapRef,
                    type: 'map',
                  }}
                />
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};

export const CameraConsoleContent = () => {
  const { act, data } = useBackend<CameraConsoleData>();
  const [searchText, setSearchText] = useState('');
  const { activeCamera } = data;
  const cameras = selectCameras(data.cameras, searchText);

  return (
    <Stack vertical fill>
      <Stack.Item>
        <Input
          autoFocus
          fluid
          placeholder="Search for a camera"
          value={searchText}
          onChange={(value) => setSearchText(value)}
        />
      </Stack.Item>
      <Stack.Item grow>
        <Section fill scrollable>
          {cameras.map((camera) => (
            <Button
              key={camera.name}
              fluid
              ellipsis
              color="transparent"
              selected={activeCamera?.name === camera.name}
              onClick={() =>
                act('switch_camera', {
                  name: camera.name,
                })
              }
            >
              {camera.name}
            </Button>
          ))}
        </Section>
      </Stack.Item>
    </Stack>
  );
};
