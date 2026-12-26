import {
  filter as baseFilter,
  map as baseMap,
  sortBy as baseSortBy,
  uniq as baseUniq,
  uniqBy as baseUniqBy,
} from 'common/collections';

export {
  binaryInsertWith,
  deepMerge,
  paginate,
  range,
  reduce,
  sort,
  zip,
} from 'common/collections';

export const map = (...args: any[]): any => {
  if (args.length === 1 && typeof args[0] === 'function') {
    const fn = args[0];
    return (collection: any) => baseMap(collection, fn);
  }
  return (baseMap as any)(args[0], args[1]);
};

export const filter = (...args: any[]): any => {
  if (args.length === 1 && typeof args[0] === 'function') {
    const fn = args[0];
    return (collection: any) => baseFilter(collection, fn);
  }
  return (baseFilter as any)(args[0], args[1]);
};

export const sortBy = (...args: any[]): any => {
  if (args.length === 1 && typeof args[0] === 'function') {
    const fn = args[0];
    return (collection: any) => baseSortBy(collection, fn);
  }
  if (args.length >= 2 && typeof args[0] === 'function') {
    const fns = args;
    return (collection: any) => (baseSortBy as any)(collection, ...fns);
  }
  return (baseSortBy as any)(...args);
};

export const uniqBy = (...args: any[]): any => {
  if (args.length === 1 && typeof args[0] === 'function') {
    const fn = args[0];
    return (collection: any) => baseUniqBy(collection, fn);
  }
  return (baseUniqBy as any)(args[0], args[1]);
};

export const uniq = (collection: any): any =>
  Array.isArray(collection) ? baseUniq(collection) : collection;

export const toArray = (collection: any): any[] => {
  if (Array.isArray(collection)) {
    return collection;
  }
  if (collection && typeof collection === 'object') {
    return Object.values(collection);
  }
  return [];
};
