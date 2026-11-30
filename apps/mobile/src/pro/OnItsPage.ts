import { createContext, useContext } from 'react';

/**
 * True inside a part of My account opened on its own page (A155): there the
 * page's title already says what the card is, so a card drops its white
 * frame and its heading and its contents sit straight on the page.
 */
export const OnItsPage = createContext(false);
export const useOnItsPage = () => useContext(OnItsPage);
