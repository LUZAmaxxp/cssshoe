"use client";

import { forwardRef, useId } from "react";
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

type BaseProps = {
  label: string;
  name: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  labelClassName?: string;
  controlClassName?: string;
  id?: string;
};

type InputFieldProps = BaseProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, keyof BaseProps | "type" | "name"> & {
    type?: "text" | "tel" | "email";
  };

type TextareaFieldProps = BaseProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, keyof BaseProps | "type" | "name"> & {
    type: "textarea";
  };

type SelectFieldProps = BaseProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, keyof BaseProps | "type" | "name"> & {
    type: "select";
    children: ReactNode;
  };

export type FieldProps = InputFieldProps | TextareaFieldProps | SelectFieldProps;

export const Field = forwardRef<
  HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  FieldProps
>(function Field(props, ref) {
  const generatedId = useId();
  const { label, name, hint, error, required, className, labelClassName, controlClassName } = props;
  const id = props.id || `${name}-${generatedId.replace(/:/g, "")}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  const controlBase =
    "w-full border bg-white px-3.5 text-base text-charcoal placeholder:text-muted-foreground/70 transition-colors duration-300 focus:border-charcoal focus:outline-none focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 md:text-sm";
  const controlState = error
    ? "border-red-600 bg-red-50/30"
    : "border-border hover:border-charcoal/40";
  const controlClass = [controlBase, controlState, controlClassName || ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={["flex flex-col gap-1.5", className || ""].filter(Boolean).join(" ")}>
      <label
        htmlFor={id}
        className={["text-sm text-charcoal", labelClassName || ""].filter(Boolean).join(" ")}
      >
        {label}
        {required && (
          <span className="ms-1 text-red-600" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {props.type === "textarea"
        ? (() => {
            const {
              type,
              label: _label,
              hint: _hint,
              error: _error,
              className: _className,
              labelClassName: _labelClassName,
              controlClassName: _controlClassName,
              ...textareaProps
            } = props as TextareaFieldProps & { id?: string };
            void type;
            void _label;
            void _hint;
            void _error;
            void _className;
            void _labelClassName;
            void _controlClassName;
            return (
              <textarea
                {...textareaProps}
                id={id}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={describedBy}
                className={[controlClass, "min-h-[140px] py-3 leading-7"].join(" ")}
                ref={ref as React.Ref<HTMLTextAreaElement>}
              />
            );
          })()
        : props.type === "select"
          ? (() => {
              const {
                type,
                label: _label,
                hint: _hint,
                error: _error,
                className: _className,
                labelClassName: _labelClassName,
                controlClassName: _controlClassName,
                children,
                ...selectProps
              } = props as SelectFieldProps & { id?: string };
              void type;
              void _label;
              void _hint;
              void _error;
              void _className;
              void _labelClassName;
              void _controlClassName;
              return (
                <select
                  {...selectProps}
                  id={id}
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={describedBy}
                  className={[controlClass, "min-h-12"].join(" ")}
                  ref={ref as React.Ref<HTMLSelectElement>}
                >
                  {children}
                </select>
              );
            })()
          : (() => {
              const {
                type,
                label: _label,
                hint: _hint,
                error: _error,
                className: _className,
                labelClassName: _labelClassName,
                controlClassName: _controlClassName,
                ...inputProps
              } = props as InputFieldProps & { id?: string };
              void _label;
              void _hint;
              void _error;
              void _className;
              void _labelClassName;
              void _controlClassName;
              return (
                <input
                  {...inputProps}
                  id={id}
                  type={type ?? "text"}
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={describedBy}
                  className={[controlClass, "h-12"].join(" ")}
                  ref={ref as React.Ref<HTMLInputElement>}
                />
              );
            })()}

      {error ? (
        <p id={`${id}-error`} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
