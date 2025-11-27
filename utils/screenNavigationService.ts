type ScreenNavigationCallback = (screenName: string) => void;

let navigationCallback: ScreenNavigationCallback | null = null;

export const setScreenNavigationCallback = (callback: ScreenNavigationCallback) => {
  navigationCallback = callback;
};

export const navigateToScreen = (screenName: string) => {
  if (navigationCallback) {
    navigationCallback(screenName);
  }
};
