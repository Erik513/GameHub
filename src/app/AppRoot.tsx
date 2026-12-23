import { useState } from "react";
import { I18nextProvider } from "react-i18next";
import { gameHubI18n, type SupportedLanguage } from "../i18n";
import type { FeedbackPlayer } from "../business/shared/feedback";
import type { ScreenWakeLock } from "../business/shared/screenWakeLock";
import type { PlayerGroupStore } from "../business/shared/playerGroups";
import type { AppRefreshResult } from "../infrastructure/appUpdate";
import type { InstallPrompt } from "../infrastructure/installPrompt";
import type { PlayerRosterStore } from "../business/shared/playerRoster";
import type { GameSettingsMemory } from "../business/shared/gameSettingsMemory";
import type { LanguagePreferenceStore } from "../i18n/languagePreference";
import type { StorageProblems } from "../business/shared/storageProblems";
import { App } from "../presentation/App";
import { SaveFailedNotice } from "../presentation/SaveFailedNotice";
import { InstallProvider } from "../presentation/install/InstallProvider";
import {
  FeedbackProvider,
  GameSettingsMemoryProvider,
  PlayerRosterProvider,
} from "../presentation/game-kit";
import { useDocumentLanguage } from "./useDocumentLanguage";
import type { GameModule } from "../presentation/gameModule";

interface AppRootProps {
  modules?: readonly GameModule[];
  cardLanguagePreferenceStore?: LanguagePreferenceStore;
  initialCardLanguage?: SupportedLanguage;
  /** Plays the sounds of the games; without it the app is silent. */
  feedbackPlayer?: FeedbackPlayer;
  /** Offers to install the web page as an app (caught from the start of the page). */
  installPrompt?: InstallPrompt;
  languagePreferenceStore?: LanguagePreferenceStore;
  /** Pulling down looks for a new version of the app and reloads it. */
  refreshApp?: () => Promise<AppRefreshResult>;
  /** Keeps the screen on while a game is running. */
  screenWakeLock?: ScreenWakeLock;
  /** Keeps the saved players of all games. */
  playerRosterStore?: PlayerRosterStore;
  /** Keeps the groups of the saved players. */
  playerGroupStore?: PlayerGroupStore;
  /** Remembers the settings of every game, so a new game starts with the last choices. */
  gameSettingsMemory?: GameSettingsMemory;
  /** Tells when one of the stores could not save. */
  storageProblems?: StorageProblems;
}

function DocumentLanguage() {
  useDocumentLanguage();
  return null;
}

export function AppRoot({
  modules = [],
  cardLanguagePreferenceStore,
  feedbackPlayer,
  gameSettingsMemory,
  initialCardLanguage = "en",
  installPrompt,
  languagePreferenceStore,
  playerGroupStore,
  playerRosterStore,
  refreshApp,
  screenWakeLock,
  storageProblems,
}: AppRootProps) {
  const [cardLanguage, setCardLanguage] = useState(initialCardLanguage);

  function handleCardLanguageChange(language: SupportedLanguage) {
    setCardLanguage(language);
    cardLanguagePreferenceStore?.write(language);
  }

  return (
    <I18nextProvider i18n={gameHubI18n}>
      <DocumentLanguage />
      {storageProblems && <SaveFailedNotice problems={storageProblems} />}
      <InstallProvider prompt={installPrompt}>
        <PlayerRosterProvider
          defaultGroupName={gameHubI18n.t("kitRoster.defaultGroup")}
          groupStore={playerGroupStore}
          store={playerRosterStore}
        >
          <GameSettingsMemoryProvider memory={gameSettingsMemory}>
            <FeedbackProvider player={feedbackPlayer}>
              <App
                modules={modules}
                cardLanguage={cardLanguage}
                onCardLanguageChange={handleCardLanguageChange}
                onLanguageChange={(language) => languagePreferenceStore?.write(language)}
                {...(screenWakeLock ? { screenWakeLock } : {})}
                {...(refreshApp ? { onRefresh: refreshApp } : {})}
              />
            </FeedbackProvider>
          </GameSettingsMemoryProvider>
        </PlayerRosterProvider>
      </InstallProvider>
    </I18nextProvider>
  );
}
