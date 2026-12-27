import { cloneDeep, get, set } from 'lodash-es';
import React from 'react';
import { Base, Node, useBase } from './base';
import useId from './useId';

type Path = (string | number)[];
type Values = Record<string, unknown>;
interface FormInstance {
  setFieldsValue: (v: Values) => void;
}
export interface Rule {
  type?: string;
  required?: boolean;
  pattern?: RegExp;
  min?: number;
  max?: number;
  message?: Node;
}
interface FormProps extends Base {
  initialValues?: Values;
  layout?: string;
  prefixCls?: string;
  form?: FormInstance;
  onValuesChange?: (change: Values, all: Values) => void;
  onFinish?: (values: Values) => void;
}
interface State {
  values: Values;
  path: Path;
  change: (path: Path, value: unknown) => void;
  submitted: boolean;
}
const Context = React.createContext<State>({
  values: {},
  path: [],
  change: () => {},
  submitted: false,
});
function useForm() {
  const instance = React.useMemo<FormInstance>(
    () => ({ setFieldsValue: () => {} }),
    [],
  );
  return [instance] as const;
}
function FormView({
  children,
  initialValues,
  form,
  onValuesChange,
  onFinish,
  style,
  layout,
  prefixCls,
  ...props
}: FormProps) {
  const { cls } = useBase('form');
  const [values, update] = React.useState<Values>(initialValues ?? {});
  const [submitted, submit] = React.useState(false);
  React.useLayoutEffect(() => {
    if (!form) return;
    form.setFieldsValue = update;
    return () => {
      form.setFieldsValue = () => {};
    };
  }, [form]);
  function change(path: Path, value: unknown) {
    const next = set(cloneDeep(values), path, value);
    update(next);
    onValuesChange?.(set({}, path, value), next);
  }
  return (
    <Context.Provider value={{ values, change, path: [], submitted }}>
      <form
        {...props}
        className={prefixCls ?? cls}
        data-layout={layout}
        style={style}
        onSubmit={(event) => {
          event.preventDefault();
          submit(true);
          if (!event.currentTarget.querySelector('[aria-invalid="true"]'))
            onFinish?.(values);
        }}
      >
        {children}
      </form>
    </Context.Provider>
  );
}
function validate(value: unknown, rule: Rule) {
  if (value == null || value === '') return !!rule.required;
  const n = Array.isArray(value) ? value.length : Number(value);
  return (
    (rule.pattern && !rule.pattern.test(String(value))) ||
    (rule.type === 'number' && !Number.isFinite(n)) ||
    (rule.min !== undefined && n < rule.min) ||
    (rule.max !== undefined && n > rule.max)
  );
}
function Item({
  children,
  label,
  name,
  rules,
  style,
}: Base & { label?: Node; name?: string | number | Path; rules?: Rule[] }) {
  const { cls, token } = useBase('form-item');
  const context = React.useContext(Context);
  const id = useId();
  const [touched, touch] = React.useState(false);
  const path = context.path.concat(name ?? []);
  const value = get(context.values, path);
  const issue = name !== undefined && rules?.find((r) => validate(value, r));
  const bind =
    name !== undefined &&
    React.isValidElement<{
      value?: unknown;
      onChange?: (event: unknown) => void;
      id?: string;
      'aria-invalid'?: boolean;
      'aria-required'?: boolean;
    }>(children);
  return (
    <div
      className={cls}
      style={{ marginBottom: 22, fontSize: token.fontSize, ...style }}
    >
      {label && (
        <label
          htmlFor={id}
          className={cls + '-label'}
          data-agentic-required={
            rules?.some((rule) => rule.required) || undefined
          }
          style={{ display: 'block', marginBottom: 5 }}
        >
          {label}
        </label>
      )}
      <div
        className={cls + '-control'}
        data-form-control
        aria-invalid={!!issue}
      >
        {bind
          ? React.cloneElement(children, {
              id,
              value: value ?? '',
              'aria-invalid': !!issue,
              'aria-required':
                rules?.some((rule) => rule.required) || undefined,
              onChange: (event: unknown) => {
                const next =
                  event && typeof event === 'object' && 'target' in event
                    ? (event.target as HTMLInputElement).value
                    : event;
                context.change(path, next);
                touch(true);
                children.props.onChange?.(event);
              },
            })
          : children}
      </div>
      {issue && (touched || context.submitted) && (
        <div role="alert" style={{ color: token.colorError }}>
          {issue.message}
        </div>
      )}
    </div>
  );
}
function FieldList({
  name,
  children,
}: {
  name: string | Path;
  children: (
    fields: { key: number; name: number }[],
    actions: { add: (value?: unknown) => void; remove: (i: number) => void },
  ) => Node;
}) {
  const context = React.useContext(Context);
  const path = context.path.concat(name);
  const current = get(context.values, path);
  const values: unknown[] = Array.isArray(current) ? current : [];
  return (
    <Context.Provider value={{ ...context, path }}>
      {children(
        values.map((_, i) => ({ key: i, name: i })),
        {
          add: (value) => context.change(path, [...values, value]),
          remove: (i) =>
            context.change(
              path,
              values.filter((_, j) => j !== i),
            ),
        },
      )}
    </Context.Provider>
  );
}
export const Form = Object.assign(FormView, { Item, List: FieldList, useForm });
