import type { AccountActionKind, AccountSessionKind } from './enums.ts';

/** Active user/guest identity summary projected into `<sbc-account-menu>`. */
export interface AccountIdentity {
  readonly id?: string;
  readonly displayName: string;
  readonly subtitle?: string;
  readonly initials?: string;
  readonly avatarUrl?: string;
}

/** Switchable household or user profile entry in `<sbc-account-menu>`. */
export interface AccountProfileOption {
  readonly id: string;
  readonly name: string;
  readonly initials?: string;
  readonly active?: boolean;
}

/** Actionable CTA descriptor projected into `<sbc-account-menu>`. */
export interface AccountMenuAction {
  readonly kind: AccountActionKind;
  readonly label: string;
  readonly targetPath?: string;
  readonly profileId?: string;
  readonly danger?: boolean;
}

/** Navigation link entry projected into `<sbc-account-menu>`. */
export interface AccountMenuLink {
  readonly label: string;
  readonly path: string;
}

/** Capability-projected contract rendered by `<sbc-account-menu>`. */
export interface AccountMenuContract {
  readonly sessionKind: AccountSessionKind;
  readonly identity: AccountIdentity;
  readonly profiles?: ReadonlyArray<AccountProfileOption>;
  readonly primaryAction: AccountMenuAction;
  readonly links: ReadonlyArray<AccountMenuLink>;
  readonly appVersion?: string;
}

/** Result returned by an `AuthFlowStepSpec.validateAndAdvance` gate. */
export type AuthFlowStepGateResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

/** Selectable option for a `'select'` field inside `<sbc-step-flow-modal>`. */
export interface AuthFlowStepFieldOption {
  readonly value: string;
  readonly label: string;
  readonly description?: string;
}

/** Form field descriptor rendered for a single step in `<sbc-step-flow-modal>`. */
export interface AuthFlowStepField {
  readonly name: string;
  readonly label: string;
  readonly type?: 'text' | 'password' | 'url' | 'select' | 'readonly';
  readonly placeholder?: string;
  readonly value?: string;
  readonly required?: boolean;
  readonly options?: ReadonlyArray<AuthFlowStepFieldOption>;
}

/** Single gated step executed by `<sbc-step-flow-modal>`. */
export interface AuthFlowStepSpec<TContext extends Record<string, unknown> = Record<string, unknown>> {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly primaryActionLabel: string;
  readonly fields?: ReadonlyArray<AuthFlowStepField> | ((ctx: TContext) => ReadonlyArray<AuthFlowStepField>);
  readonly shouldSkip?: (ctx: TContext) => boolean;
  readonly validateAndAdvance: (
    values: Readonly<Record<string, string>>,
    ctx: TContext,
  ) => Promise<AuthFlowStepGateResult> | AuthFlowStepGateResult;
}

/** Backend-agnostic stepped authentication/connection plugin executed by `<sbc-step-flow-modal>`. */
export interface AuthFlowPlugin<TContext extends Record<string, unknown> = Record<string, unknown>> {
  readonly id: string;
  readonly title: string;
  readonly initialContext?: () => TContext;
  readonly steps: ReadonlyArray<AuthFlowStepSpec<TContext>>;
  readonly onComplete?: (ctx: TContext) => Promise<void> | void;
}
