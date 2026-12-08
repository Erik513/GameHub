import { useId, type ReactNode } from "react";

interface SetupSectionProps {
  readonly children: ReactNode;
  readonly title: string;
}

/**
 * The box of a setup screen with a heading, for example "Settings". It is always open and reaches down to the main
 * button; the heading stays and only the content scrolls when it is higher than the box.
 */
export function SetupSection({ children, title }: SetupSectionProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="kit-setup-section">
      <h2 id={headingId}>{title}</h2>
      <div className="kit-setup-section__body">{children}</div>
    </section>
  );
}
