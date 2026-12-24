import { Button } from "../components";
import { stepBack } from "./slideDirection";

interface Step {
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
}

interface StepNavProps {
  readonly back: Step;
  /** "ready" gives the button the blue frame: it is the next thing to do. */
  readonly next: Step & { readonly ready?: boolean };
  /** Extra class for rules of a game. */
  readonly className?: string;
}

/** Back and next: two equally wide buttons at the bottom edge. */
export function StepNav({ back, next, className = "" }: StepNavProps) {
  return (
    <div className={`kit-step-nav ${className}`.trim()}>
      <Button
        disabled={back.disabled ?? false}
        onClick={() => {
          stepBack();
          back.onClick();
        }}
        variant="secondary"
      >
        {back.label}
      </Button>
      <Button
        data-next={next.ready ? true : undefined}
        disabled={next.disabled ?? false}
        onClick={next.onClick}
        variant="success"
      >
        {next.label}
      </Button>
    </div>
  );
}
