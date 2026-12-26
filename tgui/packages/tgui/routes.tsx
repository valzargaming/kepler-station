/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

import { Component, type ReactNode } from 'react';
import { Box, NoticeBox, Section } from 'tgui-core/components';

import { useBackend } from './backend';
import { useDebug } from './debug';
import { LoadingScreen } from './interfaces/common/LoadingScreen';
import { Window } from './layouts';

const requireInterface = require.context('./interfaces');
const requireLegacyInterface = require.context(
  './interfaces_legacy',
  false,
  /\.(js|jsx|tsx)$/,
);

type LegacyFallbackProps = {
  error?: Error | null;
};

const LegacyFallback = ({ error }: LegacyFallbackProps = {}) => {
  const { config, data } = useBackend();
  const rawInterface = config?.interface;
  const name =
    typeof rawInterface === 'string' ? rawInterface : rawInterface?.name;
  return (
    <Window title={name || 'Legacy Interface'} width={560} height={420}>
      <Window.Content scrollable>
        {error ? (
          <NoticeBox danger>
            Interface <b>{name || '(unknown)'}</b> encountered a compatibility
            error: {error.message}
          </NoticeBox>
        ) : (
          <NoticeBox info>
            Interface <b>{name || '(unknown)'}</b> is not yet available.
          </NoticeBox>
        )}
        <Section title="Current Data Payload">
          <Box
            as="pre"
            fontFamily="monospace"
            fontSize={0.9}
            style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
          >
            {JSON.stringify(data ?? {}, null, 2)}
          </Box>
        </Section>
      </Window.Content>
    </Window>
  );
};

class LegacyErrorBoundary extends Component<
  { name: string; children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prevProps: { name: string }) {
    if (prevProps.name !== this.props.name && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return <LegacyFallback error={this.state.error} />;
    }
    return this.props.children;
  }
}

const RoutingError = () => {
  const { config } = useBackend();
  const rawInterface = config?.interface;
  const name =
    typeof rawInterface === 'string' ? rawInterface : rawInterface?.name;
  return (
    <Window title={name || 'Interface'}>
      <Window.Content scrollable>
        <div>
          Interface <b>{name}</b> is missing an export.
        </div>
      </Window.Content>
    </Window>
  );
};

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

  const rawInterface = (config as any)?.interface;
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
  if (!esModule && name) {
    const legacyPaths = [`./${name}.js`, `./${name}.jsx`, `./${name}.tsx`];
    for (const legacyPath of legacyPaths) {
      try {
        esModule = requireLegacyInterface(legacyPath);
        if (esModule) {
          const LegacyComponent = esModule[name];
          if (!LegacyComponent) {
            return RoutingError;
          }
          const WrappedLegacy = (props: any) => (
            <LegacyErrorBoundary name={name}>
              <LegacyComponent {...props} />
            </LegacyErrorBoundary>
          );
          return WrappedLegacy;
        }
      } catch (err) {
        if (err.code !== 'MODULE_NOT_FOUND') {
          throw err;
        }
      }
    }
  }
  if (!esModule) {
    return LegacyFallback;
  }
  const Component = esModule[name];
  if (!Component) {
    return RoutingError;
  }
  return Component;
};
