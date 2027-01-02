import type {
  EventBus,
  ReactiveStore,
  SignalListener,
  StoreAction,
  StoreReducer,
  Unsubscribe,
} from '../types.ts';
import {
  BUILT_IN_REDUCERS,
  createDefaultClientState,
  type BuiltInStoreActionType,
  type ClientState,
} from './defaultState.ts';
import { createSignal } from './signals.ts';

/** Initial state, custom action reducers, and EventBus options for `createReactiveStore`. */
export interface CreateReactiveStoreOptions<
  TState extends Record<string, unknown> = ClientState,
  TAction extends string = BuiltInStoreActionType,
> {
  initialState?: TState;
  reducers?: Partial<Record<TAction, StoreReducer<TState>>>;
  eventBus?: EventBus | null;
}

const buildReactiveStore = <
  TState extends Record<string, unknown>,
  TAction extends string = BuiltInStoreActionType,
>(
  initialState: TState,
  reducers: Partial<Record<TAction, StoreReducer<TState>>>,
  eventBus: EventBus | null,
  builtInReducers?: Readonly<Record<BuiltInStoreActionType, StoreReducer<TState>>>,
): ReactiveStore<TState> => {
  const stateSignal = createSignal<TState>(structuredClone(initialState));
  const customReducerMap = new Map<string, StoreReducer<TState>>(
    Object.entries(reducers).filter((e): e is [string, StoreReducer<TState>] => typeof e[1] === 'function'),
  );
  const builtInReducerMap = builtInReducers ? new Map<string, StoreReducer<TState>>(Object.entries(builtInReducers)) : null;

  const getState = (): TState => {
    return stateSignal.get();
  };

  const dispatch = (actionOrType: string | StoreAction, payload?: unknown): TState => {
    const action: StoreAction =
      typeof actionOrType === 'string'
        ? { type: actionOrType, payload }
        : actionOrType;

    if (!action || typeof action.type !== 'string') {
      throw new Error('Action must include a string "type".');
    }

    const prevState = stateSignal.get();
    const customReducer = customReducerMap.get(action.type);
    const builtInReducer = builtInReducerMap?.get(action.type);
    const reducer = customReducer ?? builtInReducer;
    const nextState =
      typeof reducer === 'function'
        ? reducer(prevState, action.payload, action)
        : prevState;

    stateSignal.set(nextState);
    if (eventBus) {
      eventBus.emit(`store:${action.type}`, { action, state: nextState });
    }
    return nextState;
  };

  const select = <TSelected>(
    selectorFn: (state: TState) => TSelected,
    listener: SignalListener<TSelected>,
    { immediate = true }: { immediate?: boolean } = {},
  ): Unsubscribe => {
    let lastSelected = selectorFn(stateSignal.get());
    if (immediate) listener(lastSelected, undefined);
    return stateSignal.subscribe((next) => {
      const selected = selectorFn(next);
      if (!Object.is(selected, lastSelected)) {
        const prev = lastSelected;
        lastSelected = selected;
        listener(selected, prev);
      }
    });
  };

  return Object.freeze({
    getState,
    dispatch,
    select,
    subscribe: stateSignal.subscribe,
  });
};

const isClientState = (value: Record<string, unknown>): value is ClientState => {
  return (
    'route' in value &&
    'session' in value &&
    'profiles' in value &&
    'catalog' in value &&
    'watchlist' in value &&
    'watchHistory' in value
  );
};

const isClientStoreOptions = <TState extends Record<string, unknown>, TAction extends string = BuiltInStoreActionType>(
  options: CreateReactiveStoreOptions<ClientState, TAction> | (CreateReactiveStoreOptions<TState, TAction> & { initialState: TState }),
): options is CreateReactiveStoreOptions<ClientState, TAction> => options.initialState === undefined || isClientState(options.initialState);

/** Creates a signal-backed reactive store defaulting to `ClientState` when `initialState` is omitted. */
export function createReactiveStore<TAction extends string = BuiltInStoreActionType>(
  options?: CreateReactiveStoreOptions<ClientState, TAction>,
): ReactiveStore<ClientState>;
export function createReactiveStore<TState extends Record<string, unknown>, TAction extends string = BuiltInStoreActionType>(
  options: CreateReactiveStoreOptions<TState, TAction> & { initialState: TState },
): ReactiveStore<TState>;
export function createReactiveStore<TState extends Record<string, unknown> = ClientState, TAction extends string = BuiltInStoreActionType>(
  options: CreateReactiveStoreOptions<ClientState, TAction> | (CreateReactiveStoreOptions<TState, TAction> & { initialState: TState }) = {},
): ReactiveStore<ClientState> | ReactiveStore<TState> {
  if (isClientStoreOptions(options)) {
    return buildReactiveStore<ClientState>(
      options.initialState ?? createDefaultClientState(),
      options.reducers ?? {},
      options.eventBus ?? null,
      BUILT_IN_REDUCERS,
    );
  }
  return buildReactiveStore<TState>(
    options.initialState,
    options.reducers ?? {},
    options.eventBus ?? null,
  );
}
