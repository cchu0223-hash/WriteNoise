import { useState, useCallback } from 'react';
import type { WeatherConfig, WeatherType } from '../types';

const DEFAULT_CONFIG: WeatherConfig = {
  weatherType: 0,
  rainIntensity: 0.6,
  fogAmount: 0.2,
  refraction: 1.0,
};

export function useWeather(initial?: Partial<WeatherConfig>) {
  const [config, setConfig] = useState<WeatherConfig>({
    ...DEFAULT_CONFIG,
    ...initial,
  });

  const setWeatherType = useCallback((weatherType: WeatherType) => {
    setConfig((prev) => ({
      ...prev,
      weatherType,
      // Snow defaults to a gentle intensity
      rainIntensity: weatherType === 1 ? 0.1 : prev.rainIntensity,
    }));
  }, []);

  const setRainIntensity = useCallback((rainIntensity: number) => {
    setConfig((prev) => ({ ...prev, rainIntensity }));
  }, []);

  const setFogAmount = useCallback((fogAmount: number) => {
    setConfig((prev) => ({ ...prev, fogAmount }));
  }, []);

  const setRefraction = useCallback((refraction: number) => {
    setConfig((prev) => ({ ...prev, refraction }));
  }, []);

  const reset = useCallback(() => setConfig(DEFAULT_CONFIG), []);

  return {
    config,
    setConfig,
    setWeatherType,
    setRainIntensity,
    setFogAmount,
    setRefraction,
    reset,
  };
}
