import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Monitor, Eye, MapPin, Grid, Package, Check } from 'lucide-react';
import { Product } from '../types';
import { products } from '../data/products';
import { getPixelPitchesForViewingDistanceRange } from '../utils/viewingDistanceRanges';
import { getViewingDistanceOptionsByUnit } from '../utils/viewingDistanceRanges';
import { useConfiguration } from '../context/ConfigurationContext';

interface ConfigurationData {
  width?: number;
  height?: number;
  screenUnit?: 'ft' | 'm' | 'mm';
  viewingDistance?: string;
  viewingDistanceUnit?: 'meters' | 'feet';
  environment?: 'indoor' | 'outdoor';
  pixelPitch?: number;
  selectedProduct?: Product;
}

interface ConfigurationWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (product: Product, config: ConfigurationData) => void;
}

const ConfigurationWizard: React.FC<ConfigurationWizardProps> = ({ isOpen, onClose, onComplete }) => {
  const { setScreenConfig } = useConfiguration();
  const [currentStep, setCurrentStep] = useState(1);
  const [configData, setConfigData] = useState<ConfigurationData>({
    screenUnit: 'ft' // Default unit is feet
  });
  const [widthFocused, setWidthFocused] = useState(false);
  const [heightFocused, setHeightFocused] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setConfigData({ screenUnit: 'ft' });
      setWidthFocused(false);
      setHeightFocused(false);
    }
  }, [isOpen]);

  // Save screen configuration to global state when Step 1 values change
  useEffect(() => {
    if (configData.width && configData.height && configData.screenUnit) {
      setScreenConfig({
        width: configData.width,
        height: configData.height,
        unit: configData.screenUnit
      });
    }
  }, [configData.width, configData.height, configData.screenUnit, setScreenConfig]);

  // Unit conversion functions (convert to mm as base unit)
  const convertToMM = (value: number, fromUnit: 'ft' | 'm' | 'mm'): number => {
    switch (fromUnit) {
      case 'ft':
        return value * 304.8; // 1 ft = 304.8 mm
      case 'm':
        return value * 1000; // 1 m = 1000 mm
      case 'mm':
        return value;
      default:
        return value;
    }
  };

  const convertFromMM = (value: number, toUnit: 'ft' | 'm' | 'mm'): number => {
    switch (toUnit) {
      case 'ft':
        return value / 304.8;
      case 'm':
        return value / 1000;
      case 'mm':
        return value;
      default:
        return value;
    }
  };

  // Handle unit change with value conversion
  const handleUnitChange = (newUnit: 'ft' | 'm' | 'mm') => {
    const currentUnit = configData.screenUnit || 'ft';
    if (newUnit === currentUnit) return;

    let newWidth = configData.width;
    let newHeight = configData.height;

    // Convert existing values from current unit to mm, then to new unit
    if (configData.width !== undefined && configData.width !== null) {
      const widthInMM = convertToMM(configData.width, currentUnit);
      newWidth = parseFloat(convertFromMM(widthInMM, newUnit).toFixed(2));
    } else {
      newWidth = undefined;
    }

    if (configData.height !== undefined && configData.height !== null) {
      const heightInMM = convertToMM(configData.height, currentUnit);
      newHeight = parseFloat(convertFromMM(heightInMM, newUnit).toFixed(2));
    } else {
      newHeight = undefined;
    }

    setConfigData(prev => ({
      ...prev,
      screenUnit: newUnit,
      width: newWidth,
      height: newHeight
    }));
  };

  const updateConfigData = (key: keyof ConfigurationData, value: any) => {
    setConfigData(prev => ({ ...prev, [key]: value }));
  };

  const nextStep = () => {
    if (validateCurrentStep()) {
      setCurrentStep(prev => Math.min(prev + 1, 5));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const validateCurrentStep = (): boolean => {
    switch (currentStep) {
      case 1:
        return !!(configData.width && configData.height);
      case 2:
        return !!configData.viewingDistance;
      case 3:
        return !!configData.environment;
      case 4:
        return !!configData.pixelPitch;
      case 5:
        return !!configData.selectedProduct;
      default:
        return false;
    }
  };

  const getAvailablePixelPitches = () => {
    if (!configData.viewingDistance || !configData.viewingDistanceUnit) return [];
    
    const pitches = getPixelPitchesForViewingDistanceRange(
      configData.viewingDistance,
      configData.viewingDistanceUnit
    );
    
    const uniquePitches = [...new Set(pitches)];
    return uniquePitches.sort((a, b) => a - b);
  };

  const getFilteredProducts = () => {
    let filtered = products;

    // Filter by environment
    if (configData.environment) {
      filtered = filtered.filter(p => 
        p.environment.toLowerCase() === configData.environment?.toLowerCase()
      );
    }

    // Filter by pixel pitch
    if (configData.pixelPitch) {
      filtered = filtered.filter(p => 
        Math.abs(p.pixelPitch - configData.pixelPitch!) < 0.1
      );
    }

    return filtered;
  };

  const handleComplete = () => {
    if (configData.selectedProduct) {
      onComplete(configData.selectedProduct, configData);
      onClose();
    }
  };

  if (!isOpen) return null;

  const steps = [
    { number: 1, title: 'Screen Size', icon: Monitor },
    { number: 2, title: 'Viewing Distance', icon: Eye },
    { number: 3, title: 'Environment', icon: MapPin },
    { number: 4, title: 'Pixel Pitch', icon: Grid },
    { number: 5, title: 'Product', icon: Package },
  ];

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        const currentUnit = configData.screenUnit || 'ft';
        
        const unitLabels = {
          ft: 'ft',
          m: 'm',
          mm: 'mm'
        };
        const unitFullNames = {
          ft: 'Feet',
          m: 'Meters',
          mm: 'Millimeters'
        };
        const placeholders = {
          ft: { width: 'e.g., 6', height: 'e.g., 3.5' },
          m: { width: 'e.g., 1.8', height: 'e.g., 1' },
          mm: { width: 'e.g., 1800', height: 'e.g., 1000' }
        };

        const units: ('ft' | 'm' | 'mm')[] = ['ft', 'm', 'mm'];

        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="relative"
          >
            {/* Glass-style container with backdrop blur */}
            <div className="relative backdrop-blur-xl bg-white/70 border border-white/20 rounded-3xl p-8 shadow-2xl"
                 style={{
                   boxShadow: '0 8px 32px 0 rgba(14, 165, 233, 0.15), inset 0 1px 0 0 rgba(255, 255, 255, 0.5)',
                   background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0.6) 100%)'
                 }}>
              
              {/* Header with animated icon */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="text-center mb-8"
              >
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  className="w-24 h-24 mx-auto mb-6 rounded-full bg-orion-gradient flex items-center justify-center shadow-2xl relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent"></div>
                  <Monitor className="w-12 h-12 text-white relative z-10" />
                </motion.div>
                <motion.h2
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent mb-2"
                >
                  Configure Your Screen
                </motion.h2>
                <motion.p
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-gray-600 text-lg"
                >
                  Enter the desired width and height of your display
                </motion.p>
              </motion.div>

              {/* Animated Unit Toggle */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mb-8"
              >
                <label className="block text-sm font-semibold text-gray-700 mb-3 text-center">Unit Selection</label>
                <div className="flex items-center justify-center gap-2 bg-gray-100/50 backdrop-blur-sm rounded-2xl p-1.5 border border-white/30">
                  {units.map((unit) => (
                    <motion.button
                      key={unit}
                      onClick={() => handleUnitChange(unit)}
                      className={`relative px-6 py-3 rounded-xl font-semibold text-sm transition-all ${
                        currentUnit === unit
                          ? 'text-white'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {currentUnit === unit && (
                        <motion.div
                          layoutId="activeUnit"
                          className="absolute inset-0 bg-orion-gradient rounded-xl shadow-lg"
                          initial={false}
                          transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        />
                      )}
                      <span className="relative z-10">{unitFullNames[unit]}</span>
                    </motion.button>
                  ))}
                </div>
              </motion.div>

              {/* Input Fields with Floating Labels and Glowing Borders */}
              <div className="grid grid-cols-2 gap-6 mb-6">
                {/* Width Input */}
                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="relative"
                >
                  <div className="relative">
                    <motion.label
                      animate={{
                        y: (widthFocused || configData.width) ? -12 : 16,
                        scale: (widthFocused || configData.width) ? 0.75 : 1,
                        opacity: (widthFocused || configData.width) ? 1 : 0,
                      }}
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      className={`absolute left-4 pointer-events-none font-medium z-10 px-2 rounded transition-colors ${
                        (widthFocused || configData.width) ? 'bg-white/90 backdrop-blur-sm text-orion-600' : 'bg-transparent text-gray-600'
                      }`}
                      style={{ originX: 0, originY: 0, top: 0 }}
                    >
                      Width ({unitLabels[currentUnit]})
                    </motion.label>
                    <input
                      type="number"
                      step={currentUnit === 'mm' ? '1' : '0.01'}
                      value={configData.width || ''}
                      onChange={(e) => updateConfigData('width', e.target.value ? parseFloat(e.target.value) : undefined)}
                      onFocus={() => setWidthFocused(true)}
                      onBlur={() => setWidthFocused(false)}
                      className="w-full px-4 pt-6 pb-3 border-2 border-gray-300/50 rounded-xl bg-white/50 backdrop-blur-sm text-lg transition-all duration-300 focus:outline-none relative z-0"
                      placeholder={!widthFocused && !configData.width ? placeholders[currentUnit].width : ''}
                      style={{
                        boxShadow: widthFocused 
                          ? '0 0 0 3px rgba(14, 165, 233, 0.2), 0 0 20px rgba(14, 165, 233, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
                          : '0 2px 8px rgba(0, 0, 0, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
                      }}
                    />
                    {widthFocused && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute inset-0 rounded-xl border-2 border-orion-500 pointer-events-none"
                        style={{
                          boxShadow: '0 0 20px rgba(14, 165, 233, 0.5), 0 0 40px rgba(14, 165, 233, 0.2)'
                        }}
                      />
                    )}
                  </div>
                </motion.div>

                {/* Height Input */}
                <motion.div
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.7 }}
                  className="relative"
                >
                  <div className="relative">
                    <motion.label
                      animate={{
                        y: (heightFocused || configData.height) ? -12 : 16,
                        scale: (heightFocused || configData.height) ? 0.75 : 1,
                        opacity: (heightFocused || configData.height) ? 1 : 0,
                      }}
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      className={`absolute left-4 pointer-events-none font-medium z-10 px-2 rounded transition-colors ${
                        (heightFocused || configData.height) ? 'bg-white/90 backdrop-blur-sm text-orion-600' : 'bg-transparent text-gray-600'
                      }`}
                      style={{ originX: 0, originY: 0, top: 0 }}
                    >
                      Height ({unitLabels[currentUnit]})
                    </motion.label>
                    <input
                      type="number"
                      step={currentUnit === 'mm' ? '1' : '0.01'}
                      value={configData.height || ''}
                      onChange={(e) => updateConfigData('height', e.target.value ? parseFloat(e.target.value) : undefined)}
                      onFocus={() => setHeightFocused(true)}
                      onBlur={() => setHeightFocused(false)}
                      className="w-full px-4 pt-6 pb-3 border-2 border-gray-300/50 rounded-xl bg-white/50 backdrop-blur-sm text-lg transition-all duration-300 focus:outline-none relative z-0"
                      placeholder={!heightFocused && !configData.height ? placeholders[currentUnit].height : ''}
                      style={{
                        boxShadow: heightFocused 
                          ? '0 0 0 3px rgba(14, 165, 233, 0.2), 0 0 20px rgba(14, 165, 233, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
                          : '0 2px 8px rgba(0, 0, 0, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
                      }}
                    />
                    {heightFocused && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute inset-0 rounded-xl border-2 border-orion-500 pointer-events-none"
                        style={{
                          boxShadow: '0 0 20px rgba(14, 165, 233, 0.5), 0 0 40px rgba(14, 165, 233, 0.2)'
                        }}
                      />
                    )}
                  </div>
                </motion.div>
              </div>

              {/* Tip Box with Glass Effect */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="relative backdrop-blur-sm bg-gradient-to-r from-orion-50/80 to-orion-100/80 border border-orion-200/50 rounded-2xl p-5 overflow-hidden"
                style={{
                  boxShadow: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.5), 0 4px 12px rgba(14, 165, 233, 0.1)'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent"></div>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1 }}
                  className="text-sm text-orion-900 relative z-10 font-medium"
                >
                  <motion.span
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                    className="inline-block mr-2"
                  >
                    💡
                  </motion.span>
                  <strong>Tip:</strong> Enter dimensions in {unitFullNames[currentUnit].toLowerCase()}. These will help us find the perfect product for your needs.
                </motion.p>
              </motion.div>
            </div>
          </motion.div>
        );

      case 2:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-orion-gradient flex items-center justify-center shadow-lg">
                <Eye className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Choose Your Viewing Distance</h2>
              <p className="text-gray-600 text-lg">Select how far viewers will be from the screen</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-center gap-4 mb-6">
                <button
                  onClick={() => updateConfigData('viewingDistanceUnit', 'meters')}
                  className={`px-6 py-3 rounded-xl font-medium transition-all ${
                    configData.viewingDistanceUnit === 'meters'
                      ? 'bg-orion-gradient text-white shadow-lg scale-105'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Meters
                </button>
                <button
                  onClick={() => updateConfigData('viewingDistanceUnit', 'feet')}
                  className={`px-6 py-3 rounded-xl font-medium transition-all ${
                    configData.viewingDistanceUnit === 'feet'
                      ? 'bg-orion-gradient text-white shadow-lg scale-105'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Feet
                </button>
              </div>

              <select
                value={configData.viewingDistance || ''}
                onChange={(e) => updateConfigData('viewingDistance', e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-orion-500 focus:border-orion-500 transition-all text-lg hover:border-orion-300"
              >
                <option value="">Select viewing distance...</option>
                {configData.viewingDistanceUnit && 
                  getViewingDistanceOptionsByUnit(configData.viewingDistanceUnit).map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))
                }
              </select>
            </div>

            <div className="bg-orion-50 border border-orion-200 rounded-xl p-4">
              <p className="text-sm text-orion-800">
                💡 <strong>Tip:</strong> The viewing distance determines the optimal pixel pitch for a clear viewing experience.
              </p>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-orion-gradient flex items-center justify-center shadow-lg">
                <MapPin className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Choose Your Environment</h2>
              <p className="text-gray-600 text-lg">Where will this display be installed?</p>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <button
                onClick={() => updateConfigData('environment', 'indoor')}
                className={`p-8 border-2 rounded-xl transition-all hover:scale-105 ${
                  configData.environment === 'indoor'
                    ? 'border-orion-600 bg-orion-50 shadow-lg scale-105'
                    : 'border-gray-200 hover:border-orion-300 hover:bg-orion-50/30'
                }`}
              >
                <div className="text-center">
                  <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center transition-all ${
                    configData.environment === 'indoor' ? 'bg-orion-gradient text-white shadow-lg' : 'bg-gray-200 text-gray-600'
                  }`}>
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Indoor</h3>
                  <p className="text-sm text-gray-600">Malls, offices, retail stores</p>
                </div>
              </button>

              <button
                onClick={() => updateConfigData('environment', 'outdoor')}
                className={`p-8 border-2 rounded-xl transition-all hover:scale-105 ${
                  configData.environment === 'outdoor'
                    ? 'border-orion-600 bg-orion-50 shadow-lg scale-105'
                    : 'border-gray-200 hover:border-orion-300 hover:bg-orion-50/30'
                }`}
              >
                <div className="text-center">
                  <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center transition-all ${
                    configData.environment === 'outdoor' ? 'bg-orion-gradient text-white shadow-lg' : 'bg-gray-200 text-gray-600'
                  }`}>
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Outdoor</h3>
                  <p className="text-sm text-gray-600">Billboards, stadiums, building facades</p>
                </div>
              </button>
            </div>
          </div>
        );

      case 4:
        const availablePitches = getAvailablePixelPitches();
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-orion-gradient flex items-center justify-center shadow-lg">
                <Grid className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Select Pixel Pitch</h2>
              <p className="text-gray-600 text-lg">Choose based on your viewing distance</p>
            </div>

            {availablePitches.length === 0 ? (
              <div className="text-center py-12 bg-orion-warning/10 border border-orion-warning rounded-xl">
                <p className="text-orion-warning font-medium">
                  No matching pixel pitches found for your viewing distance. Please go back and adjust.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {availablePitches.map(pitch => (
                  <button
                    key={pitch}
                    onClick={() => updateConfigData('pixelPitch', pitch)}
                    className={`p-6 border-2 rounded-xl transition-all text-left hover:scale-105 ${
                      configData.pixelPitch === pitch
                        ? 'border-orion-600 bg-orion-50 shadow-lg scale-105'
                        : 'border-gray-200 hover:border-orion-300 hover:bg-orion-50/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-2xl font-bold text-gray-900">P{pitch}</h3>
                        <p className="text-sm text-gray-600">{pitch}mm pixel pitch</p>
                      </div>
                      {configData.pixelPitch === pitch && (
                        <Check className="w-8 h-8 text-orion-600" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="bg-orion-50 border border-orion-200 rounded-xl p-4">
              <p className="text-sm text-orion-800">
                💡 <strong>Tip:</strong> Lower pixel pitch = higher resolution and closer viewing distance required.
              </p>
            </div>
          </div>
        );

      case 5:
        const filteredProducts = getFilteredProducts();
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-orion-gradient flex items-center justify-center shadow-lg">
                <Package className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Choose Your Product</h2>
              <p className="text-gray-600 text-lg">Select from products matching your requirements</p>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="text-center py-12 bg-orion-error/10 border border-orion-error rounded-xl">
                <p className="text-orion-error font-medium">
                  No products found matching your criteria. Please go back and adjust your selections.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto custom-scrollbar">
                {filteredProducts.map(product => (
                  <button
                    key={product.id}
                    onClick={() => updateConfigData('selectedProduct', product)}
                    className={`p-4 border-2 rounded-xl transition-all text-left hover:scale-105 ${
                      configData.selectedProduct?.id === product.id
                        ? 'border-orion-600 bg-orion-50 shadow-lg scale-105'
                        : 'border-gray-200 hover:border-orion-300 hover:bg-orion-50/30'
                    }`}
                  >
                    {/* Product Image */}
                    <div className="w-full h-32 mb-3 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                      <img 
                        src={product.image} 
                        alt={product.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = '/placeholder-product.png'; // Fallback image
                        }}
                      />
                    </div>
                    
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{product.name}</h3>
                        <p className="text-sm text-gray-600 mb-2">{product.category}</p>
                      </div>
                      {configData.selectedProduct?.id === product.id && (
                        <div className="flex-shrink-0 ml-2">
                          <Check className="w-8 h-8 text-orion-600 bg-white rounded-full p-1 shadow-md" />
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-500">Resolution:</span>
                        <p className="font-medium">{product.resolution.width} × {product.resolution.height}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">Brightness:</span>
                        <p className="font-medium">{product.brightness} nits</p>
                      </div>
                      <div>
                        <span className="text-gray-500">Pixel Pitch:</span>
                        <p className="font-medium">P{product.pixelPitch} mm</p>
                      </div>
                      <div>
                        <span className="text-gray-500">Refresh:</span>
                        <p className="font-medium">{product.refreshRate} Hz</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 p-6 bg-orion-gradient">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-white">Configuration Wizard</h1>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-xl p-2 transition-all"
            >
              <X size={24} />
            </button>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-between">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.number;
              const isCompleted = currentStep > step.number;
              const isAccessible = currentStep >= step.number;

              return (
                <React.Fragment key={step.number}>
                  <div className="flex items-center">
                    <div
                      className={`flex flex-col items-center transition-all ${
                        isAccessible ? 'opacity-100' : 'opacity-50'
                      }`}
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                          isCompleted
                            ? 'bg-white text-orion-600'
                            : isActive
                            ? 'bg-white text-orion-600 ring-4 ring-white/50 scale-110'
                            : 'bg-white/30 text-white'
                        }`}
                      >
                        <Icon size={20} />
                      </div>
                      <p className={`text-xs mt-2 font-medium ${isActive || isCompleted ? 'text-white' : 'text-white/70'}`}>
                        {step.title}
                      </p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`flex-1 h-1 mx-2 rounded-full transition-all ${
                        currentStep > step.number ? 'bg-white' : 'bg-white/30'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8">
          {renderStepContent()}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-6 bg-gray-50 flex items-center justify-between">
          <button
            onClick={prevStep}
            disabled={currentStep === 1}
            className={`px-6 py-3 rounded-xl font-medium transition-all flex items-center gap-2 ${
              currentStep === 1
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300 hover:scale-105'
            }`}
          >
            <ChevronLeft size={20} />
            Previous
          </button>

          <div className="text-sm text-gray-600 font-medium">
            Step {currentStep} of {steps.length}
          </div>

          {currentStep < 5 ? (
            <button
              onClick={nextStep}
              disabled={!validateCurrentStep()}
              className={`px-6 py-3 rounded-xl font-medium transition-all flex items-center gap-2 ${
                validateCurrentStep()
                  ? 'bg-orion-gradient text-white hover:scale-105 shadow-lg'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Next
              <ChevronRight size={20} />
            </button>
          ) : (
            <button
              onClick={handleComplete}
              disabled={!validateCurrentStep()}
              className={`px-6 py-3 rounded-xl font-medium transition-all flex items-center gap-2 ${
                validateCurrentStep()
                  ? 'bg-orion-success text-white hover:bg-orion-success/90 shadow-lg hover:scale-105'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Complete
              <Check size={20} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConfigurationWizard;

