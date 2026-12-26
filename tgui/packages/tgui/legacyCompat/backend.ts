import {
  useBackend as _useBackend,
  useLocalState as _useLocalState,
  useSharedState as _useSharedState,
} from '../backend';

export {
  backendSetSharedState,
  backendUpdate,
  globalStore,
  selectBackend,
  useDispatch,
  useSelector,
} from '../backend';

export const useBackend = <TData = Record<string, any>>(_context?: any) =>
  _useBackend<TData>();

export const useLocalState = <T = any>(
  arg1: any,
  arg2: any,
  arg3?: any,
): [T, (nextState: any) => void] => {
  if (typeof arg1 === 'string') {
    return _useLocalState<T>(arg1, arg2);
  }
  return _useLocalState<T>(arg2, arg3);
};

export const useSharedState = <T = any>(
  arg1: any,
  arg2: any,
  arg3?: any,
): [T, (nextState: any) => void] => {
  if (typeof arg1 === 'string') {
    return _useSharedState<T>(arg1, arg2);
  }
  return _useSharedState<T>(arg2, arg3);
};
