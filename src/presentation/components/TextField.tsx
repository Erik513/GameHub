import { useId, type InputHTMLAttributes, type ReactNode } from "react";

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "aria-describedby"> {
  /** A small button inside the box at the right edge, for example the eye that uncovers a covered text. */
  action?: ReactNode;
  error?: string;
  hint?: string;
  label: string;
}

export function TextField({ action, error, hint, id, label, ...props }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const description = error ?? hint;
  const descriptionId = description ? `${inputId}-description` : undefined;

  return (
    <div className="field">
      <label className="field__label" htmlFor={inputId}>
        {label}
      </label>
      {action ? (
        <div className="field__control">
          <input
            aria-describedby={descriptionId}
            aria-invalid={error ? true : undefined}
            className="field__input field__input--action"
            id={inputId}
            {...props}
          />
          <span className="field__action">{action}</span>
        </div>
      ) : (
        <input
          aria-describedby={descriptionId}
          aria-invalid={error ? true : undefined}
          className="field__input"
          id={inputId}
          {...props}
        />
      )}
      {description ? (
        <span
          className={error ? "field__message field__message--error" : "field__message"}
          id={descriptionId}
        >
          {description}
        </span>
      ) : null}
    </div>
  );
}
