import { Component, type ErrorInfo, type ReactNode } from "react";
import { withTranslation, type WithTranslation } from "react-i18next";
import { Button } from "../components";

interface Props extends WithTranslation {
  readonly children: ReactNode;
}

interface State {
  readonly error: Error | null;
}

/**
 * Catches an error while a screen is drawn, the same for every game: instead of an empty (black) screen the players see
 * what went wrong and can try again. Saved data stays untouched.
 */
class Boundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("A screen of GameHub failed", error, info.componentStack);
  }

  override render() {
    const { error } = this.state;
    const { t } = this.props;
    if (!error) return this.props.children;
    return (
      <section className="kit-crash" role="alert">
        <strong>{t("kitCrash.title")}</strong>
        <p>{t("kitCrash.text")}</p>
        <pre>{error.message}</pre>
        <Button onClick={() => this.setState({ error: null })}>{t("kitCrash.retry")}</Button>
      </section>
    );
  }
}

export const GameErrorBoundary = withTranslation()(Boundary);
