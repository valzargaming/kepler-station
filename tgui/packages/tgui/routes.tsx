/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

import { NoticeBox } from 'tgui-core/components';

import { useBackend } from './backend';
import { useDebug } from './debug';
import { LoadingScreen } from './interfaces/common/LoadingScreen';
import { Window } from './layouts';

const requireInterface = require.context('./interfaces');

type RoutingErrorProps = {
  type: 'notFound' | 'missingExport';
};

const RoutingError = (props: RoutingErrorProps) => {
  const { config } = useBackend();
  const rawInterface = config?.interface;
  const name =
    typeof rawInterface === 'string' ? rawInterface : rawInterface?.name;
  return (
    <Window title={name || 'Interface'}>
      <Window.Content scrollable>
        <NoticeBox danger>
          {props.type === 'notFound' ? (
            <>
              Interface <b>{name || '(unknown)'}</b> was not found.
            </>
          ) : (
            <>
              Interface <b>{name || '(unknown)'}</b> is missing an export.
            </>
          )}
        </NoticeBox>
      </Window.Content>
    </Window>
  );
};

const RoutingErrorNotFound = () => <RoutingError type="notFound" />;
const RoutingErrorMissingExport = () => <RoutingError type="missingExport" />;

// Displays an empty Window with scrollable content
const SuspendedWindow = () => {
  return (
    <Window>
      <Window.Content scrollable />
    </Window>
  );
};

// Displays a loading screen with a spinning icon
const RefreshingWindow = () => {
  return (
    <Window title="Loading">
      <Window.Content>
        <LoadingScreen />
      </Window.Content>
    </Window>
  );
};

// Get the component for the current route
export const getRoutedComponent = () => {
  const { suspended, config } = useBackend();
  const { kitchenSink = false } = useDebug();

  if (suspended) {
    return SuspendedWindow;
  }
  if (config?.refreshing) {
    return RefreshingWindow;
  }
  if (process.env.NODE_ENV !== 'production') {
    // Show a kitchen sink
    if (kitchenSink) {
      return require('./debug').KitchenSink;
    }
  }

  const rawInterface = config?.interface;
  const name =
    typeof rawInterface === 'string' ? rawInterface : rawInterface?.name;
  const interfacePathBuilders = [
    (name: string) => `./${name}.tsx`,
    (name: string) => `./${name}.jsx`,
    (name: string) => `./${name}/index.tsx`,
    (name: string) => `./${name}/index.jsx`,
  ];
  let esModule;
  while (name && !esModule && interfacePathBuilders.length > 0) {
    const interfacePathBuilder = interfacePathBuilders.shift()!;
    const interfacePath = interfacePathBuilder(name);
    try {
      esModule = requireInterface(interfacePath);
    } catch (err) {
      if (err.code !== 'MODULE_NOT_FOUND') {
        throw err;
      }
    }
  }
  if (!name || !esModule) {
    return RoutingErrorNotFound;
  }
  const Component = esModule[name];
  if (!Component) {
    return RoutingErrorMissingExport;
  }
  return Component;
};
