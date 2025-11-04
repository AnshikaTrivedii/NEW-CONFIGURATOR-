import React, { createContext, useContext, useState, ReactNode } from 'react';

interface ScreenConfiguration {
  width?: number;
  height?: number;
  unit?: 'ft' | 'm' | 'mm';
}

interface ConfigurationContextType {
  screenConfig: ScreenConfiguration;
  setScreenConfig: (config: ScreenConfiguration) => void;
  clearScreenConfig: () => void;
}

const ConfigurationContext = createContext<ConfigurationContextType | undefined>(undefined);

export const ConfigurationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [screenConfig, setScreenConfig] = useState<ScreenConfiguration>({
    unit: 'ft' // Default unit
  });

  const clearScreenConfig = () => {
    setScreenConfig({ unit: 'ft' });
  };

  return (
    <ConfigurationContext.Provider
      value={{
        screenConfig,
        setScreenConfig,
        clearScreenConfig,
      }}
    >
      {children}
    </ConfigurationContext.Provider>
  );
};

export const useConfiguration = () => {
  const context = useContext(ConfigurationContext);
  if (context === undefined) {
    throw new Error('useConfiguration must be used within a ConfigurationProvider');
  }
  return context;
};

