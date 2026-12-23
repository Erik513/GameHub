import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppRoot } from "./app/AppRoot";
import { IndexedDbImposterCardRepository } from "./data/indexedDbImposterCardRepository";
import { IndexedDbTabooCardRepository } from "./data/indexedDbTabooCardRepository";
import { tabooStandardCards } from "./data/tabooStandardCards";
import { loadTabooCardPack } from "./data/tabooCardPool";
import { gameHubI18n } from "./i18n";
import { parseSupportedLanguage, resolveInitialLanguage } from "./i18n/languagePreference";
import {
  createLocalStorageCardLanguagePreferenceStore,
  createLocalStorageLanguagePreferenceStore,
} from "./infrastructure/localStorageLanguagePreferenceStore";
import { createAppRefresh } from "./infrastructure/appUpdate";
import { createInstallPrompt } from "./infrastructure/installPrompt";
import { createLocalStoragePlayerGroupStore } from "./infrastructure/localStoragePlayerGroupStore";
import { createLocalStoragePlayerRosterStore } from "./infrastructure/localStoragePlayerRosterStore";
import { createLocalStoragePlayedCardsStore } from "./infrastructure/localStoragePlayedCardsStore";
import { createLocalStorageGameSettingsMemory } from "./infrastructure/localStorageGameSettingsMemory";
import { createScreenWakeLock } from "./infrastructure/screenWakeLock";
import { createStorageProblems } from "./infrastructure/storageProblems";
import { createWebAudioFeedback } from "./infrastructure/webAudioFeedback";
import { createTabooModule } from "./presentation/taboo/tabooModule";
import { createWerewolfModule } from "./presentation/werewolf/werewolfModule";
import { createWordBombModule } from "./presentation/wordBomb/wordBombModule";
import { createImposterModule } from "./presentation/imposter/imposterModule";
import "./presentation/styles/global.css";
import "./presentation/styles/kit-screen.css";
import "./presentation/styles/kit-hud.css";
import "./presentation/styles/kit-choice.css";
import "./presentation/styles/kit-result.css";
import "./presentation/styles/kit-info.css";
import "./presentation/styles/kit-setup.css";
import "./presentation/styles/kit-desktop.css";
import "./presentation/styles/kit-feedback.css";
import "./presentation/styles/games/taboo.css";
import "./presentation/styles/games/werewolf.css";
import "./presentation/styles/games/word-bomb.css";
import "./presentation/styles/games/imposter.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("GameHub root element is missing.");
}

const languagePreferenceStore = createLocalStorageLanguagePreferenceStore(window.localStorage);
const initialLanguage = resolveInitialLanguage(languagePreferenceStore.read(), navigator.languages);
const cardLanguagePreferenceStore = createLocalStorageCardLanguagePreferenceStore(
  window.localStorage,
);
const initialCardLanguage =
  parseSupportedLanguage(cardLanguagePreferenceStore.read()) ?? initialLanguage;
const storageProblems = createStorageProblems();
const playerRosterStore = createLocalStoragePlayerRosterStore(
  window.localStorage,
  storageProblems.report,
);
// Safari on iPhone and iPad shows the pressed look (`:active`) only when the page listens for touches.
document.addEventListener("touchstart", () => undefined, { passive: true });

// The browser offers the installation once and early: it is caught here, before the first screen.
const installPrompt = createInstallPrompt(window);
const feedbackPlayer = createWebAudioFeedback(window);
const screenWakeLock = createScreenWakeLock(window);
const refreshApp = createAppRefresh({
  serviceWorker: "serviceWorker" in navigator ? navigator.serviceWorker : undefined,
  reload: () => window.location.reload(),
});
await gameHubI18n.changeLanguage(initialLanguage);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  const workerUrl = new URL(`${import.meta.env.BASE_URL}gamehub-sw.js`, document.baseURI);
  void navigator.serviceWorker.register(workerUrl).catch((error: unknown) => {
    console.warn("GameHub offline support could not be enabled.", error);
  });
}

createRoot(rootElement).render(
  <StrictMode>
    <AppRoot
      modules={[
        createTabooModule({
          cards: tabooStandardCards,
          loadCardPack: loadTabooCardPack,
          playedCards: createLocalStoragePlayedCardsStore(window.localStorage),
          repository: new IndexedDbTabooCardRepository(),
        }),
        createWerewolfModule(),
        createWordBombModule(),
        createImposterModule({ repository: new IndexedDbImposterCardRepository() }),
      ]}
      cardLanguagePreferenceStore={cardLanguagePreferenceStore}
      initialCardLanguage={initialCardLanguage}
      installPrompt={installPrompt}
      feedbackPlayer={feedbackPlayer}
      refreshApp={refreshApp}
      screenWakeLock={screenWakeLock}
      languagePreferenceStore={languagePreferenceStore}
      playerGroupStore={createLocalStoragePlayerGroupStore(
        window.localStorage,
        playerRosterStore,
        storageProblems.report,
      )}
      playerRosterStore={playerRosterStore}
      gameSettingsMemory={createLocalStorageGameSettingsMemory(
        window.localStorage,
        storageProblems.report,
      )}
      storageProblems={storageProblems}
    />
  </StrictMode>,
);
