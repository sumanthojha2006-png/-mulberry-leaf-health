import React, { createContext, useContext, useState } from 'react';

const AntiGravityContext = createContext();

export const AntiGravityProvider = ({ children }) => {
  const [isAntiGravityActive, setIsAntiGravityActive] = useState(() => {
    return localStorage.getItem('antiGravityActive') === 'true';
  });

  const toggleAntiGravity = () => {
    setIsAntiGravityActive((prev) => {
      const next = !prev;
      localStorage.setItem('antiGravityActive', String(next));
      return next;
    });
  };

  return (
    <AntiGravityContext.Provider value={{ isAntiGravityActive, toggleAntiGravity }}>
      {children}
    </AntiGravityContext.Provider>
  );
};

export const useAntiGravity = () => useContext(AntiGravityContext);
