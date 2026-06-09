import { useState, useEffect } from 'react';

export const useSettings = () => {
  const [cardView, setCardView] = useState(() => {
    const stored = localStorage.getItem('cardView');
    return stored === null ? false : stored === 'true';
  });
  const [bottomBar, setBottomBar] = useState(() => {
    const stored = localStorage.getItem('bottomBar');
    return stored === null ? false : stored === 'true';
  });

  useEffect(() => {
    localStorage.setItem('cardView', cardView);
    localStorage.setItem('bottomBar', bottomBar);
  }, [cardView, bottomBar]);

  return { cardView, setCardView, bottomBar, setBottomBar };
};