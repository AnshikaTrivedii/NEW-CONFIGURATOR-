import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { DisplayConfig, Product, CabinetGrid } from '../types';

interface DisplayPreviewProps {
  config: DisplayConfig;
  displayDimensions: {
    width: number;
    height: number;
    actualRatio: number;
  };
  selectedProduct?: Product;
  cabinetGrid: CabinetGrid;
}

export const DisplayPreview: React.FC<DisplayPreviewProps> = ({
  config,
  displayDimensions,
  selectedProduct,
  cabinetGrid
}) => {
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [backgroundVideo, setBackgroundVideo] = useState<string | null>(null);
  const [backgroundType, setBackgroundType] = useState<'image' | 'video' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [mediaAspectRatio, setMediaAspectRatio] = useState<number | null>(null);

  // Format the configured dimensions for display using the actual config (same as displayed measurements)
  const formatConfiguredDimensions = () => {
    if (!config.width || !config.height || !config.unit) {
      return null;
    }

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

    // Use the same toDisplayUnit logic that's used for measurements
    const METERS_TO_FEET = 3.2808399;
    
    // Convert mm to display unit
    const toDisplayUnit = (mm: number, unit: 'm' | 'ft' | 'mm'): string => {
      if (unit === 'mm') {
        return mm.toFixed(0);
      }
      const meters = mm / 1000;
      if (unit === 'ft') {
        return (meters * METERS_TO_FEET).toFixed(2);
      }
      return meters.toFixed(2);
    };

    return {
      width: toDisplayUnit(config.width, config.unit),
      height: toDisplayUnit(config.height, config.unit),
      unit: unitLabels[config.unit],
      unitName: unitFullNames[config.unit]
    };
  };

  const configuredDimensions = formatConfiguredDimensions();

  // Helper to get aspect ratio from image
  const getImageAspectRatio = (src: string, cb: (ratio: number) => void) => {
    const img = new window.Image();
    img.onload = function () {
      if (img.naturalWidth && img.naturalHeight) {
        cb(img.naturalWidth / img.naturalHeight);
      }
    };
    img.src = src;
  };

  // Helper to get aspect ratio from video
  const getVideoAspectRatio = (src: string, cb: (ratio: number) => void) => {
    const video = document.createElement('video');
    video.onloadedmetadata = function () {
      if (video.videoWidth && video.videoHeight) {
        cb(video.videoWidth / video.videoHeight);
      }
    };
    video.src = src;
  };

  // When background image or video changes, detect aspect ratio
  useEffect(() => {
    if (backgroundType === 'image' && backgroundImage) {
      getImageAspectRatio(backgroundImage, setMediaAspectRatio);
    } else if (backgroundType === 'video' && backgroundVideo) {
      getVideoAspectRatio(backgroundVideo, setMediaAspectRatio);
    } else {
      setMediaAspectRatio(null);
    }
  }, [backgroundType, backgroundImage, backgroundVideo]);

  // Calculate responsive preview size based on screen size
  const getResponsivePreviewSize = () => {
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    
    // Base dimensions from displayDimensions
    const baseWidth = displayDimensions.width;
    const baseHeight = displayDimensions.height;
    const aspectRatio = baseWidth / baseHeight;
    
    // Responsive max sizes with better mobile handling
    let maxWidth, maxHeight;
    
    if (screenWidth < 640) { // Mobile
      maxWidth = Math.min(screenWidth - 60, 250); // 60px padding, max 250px
      maxHeight = Math.min(screenHeight * 0.35, 180); // 35% of screen height, max 180px
    } else if (screenWidth < 768) { // Small tablet
      maxWidth = Math.min(screenWidth - 80, 350);
      maxHeight = Math.min(screenHeight * 0.45, 250);
    } else if (screenWidth < 1024) { // Tablet
      maxWidth = Math.min(screenWidth - 100, 450);
      maxHeight = Math.min(screenHeight * 0.55, 350);
    } else { // Desktop
      maxWidth = Math.min(screenWidth - 140, 550);
      maxHeight = Math.min(screenHeight * 0.65, 450);
    }
    
    // Calculate scaled dimensions maintaining aspect ratio
    let scaledWidth, scaledHeight;
    
    if (aspectRatio > 1) { // Landscape
      scaledWidth = Math.min(maxWidth, maxHeight * aspectRatio);
      scaledHeight = scaledWidth / aspectRatio;
      // Ensure height doesn't exceed maxHeight
      if (scaledHeight > maxHeight) {
        scaledHeight = maxHeight;
        scaledWidth = scaledHeight * aspectRatio;
      }
    } else { // Portrait
      scaledHeight = Math.min(maxHeight, maxWidth / aspectRatio);
      scaledWidth = scaledHeight * aspectRatio;
      // Ensure width doesn't exceed maxWidth
      if (scaledWidth > maxWidth) {
        scaledWidth = maxWidth;
        scaledHeight = scaledWidth / aspectRatio;
      }
    }
    
    return { width: scaledWidth, height: scaledHeight };
  };

  const { width: previewWidth, height: previewHeight } = getResponsivePreviewSize();

  // Calculate preview area size based on media aspect ratio
  let mediaWidth = previewWidth;
  let mediaHeight = previewHeight;

  // Detect if product is digital standee
  const isDigitalStandee = selectedProduct && selectedProduct.category?.toLowerCase().includes('digital standee');

  // If digital standee, use cabinet size for preview area
  if (isDigitalStandee && selectedProduct?.cabinetDimensions) {
    const { width: cabW, height: cabH } = selectedProduct.cabinetDimensions;
    const cabRatio = cabW / cabH;
    // Scale to fit preview size
    if (cabW >= cabH) {
      mediaWidth = previewWidth;
      mediaHeight = previewWidth / cabRatio;
    } else {
      mediaHeight = previewHeight;
      mediaWidth = previewHeight * cabRatio;
    }
  }

  if (mediaAspectRatio) {
    const containerRatio = mediaWidth / mediaHeight;
    if (containerRatio > mediaAspectRatio) {
      // Container is wider than media, fit by height
      mediaWidth = mediaHeight * mediaAspectRatio;
    } else {
      // Container is taller than media, fit by width
      mediaHeight = mediaWidth / mediaAspectRatio;
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (file.type.startsWith('image/')) {
          setBackgroundImage(event.target?.result as string);
          setBackgroundVideo(null);
          setBackgroundType('image');
        } else if (file.type.startsWith('video/')) {
          setBackgroundVideo(event.target?.result as string);
          setBackgroundImage(null);
          setBackgroundType('video');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (file.type.startsWith('image/')) {
          setBackgroundImage(event.target?.result as string);
          setBackgroundVideo(null);
          setBackgroundType('image');
        } else if (file.type.startsWith('video/')) {
          setBackgroundVideo(event.target?.result as string);
          setBackgroundImage(null);
          setBackgroundType('video');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const removeBackground = (e: React.MouseEvent) => {
    e.stopPropagation();
    setBackgroundImage(null);
    setBackgroundVideo(null);
    setBackgroundType(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };



  const renderCabinetGrid = () => {
    const cabinets = [];
    const cabinetWidth = previewWidth / cabinetGrid.columns;
    const cabinetHeight = previewHeight / cabinetGrid.rows;

    for (let row = 0; row < cabinetGrid.rows; row++) {
      for (let col = 0; col < cabinetGrid.columns; col++) {
        cabinets.push(
          <div
            key={`${row}-${col}`}
            className="absolute border border-gray-400 bg-transparent flex items-center justify-center"
            style={{
              left: `${col * cabinetWidth}px`,
              top: `${row * cabinetHeight}px`,
              width: `${cabinetWidth}px`,
              height: `${cabinetHeight}px`
            }}
          >
            {/* Cabinet content */}
            <div className="w-full h-full flex items-center justify-center">
              <img 
                src="https://orion-led.com/wp-content/uploads/2025/06/logo-white-1.png" 
                alt="Orion LED Logo" 
                className="w-full h-full object-contain p-1 sm:p-2"
                onError={(e) => {
                  // Fallback to a simple text display if image fails
                  e.currentTarget.style.display = 'none';
                  const parent = e.currentTarget.parentElement;
                  if (parent && !parent.querySelector('.fallback-text')) {
                    const fallback = document.createElement('div');
                    fallback.className = 'fallback-text w-full h-full flex items-center justify-center bg-gray-200 text-gray-600 text-xs text-center p-2';
                    fallback.textContent = 'LED Cabinet';
                    parent.appendChild(fallback);
                  }
                }}
              />
            </div>
            
            {/* Cabinet border indicators */}
            <div className="absolute inset-0 border border-white opacity-50"></div>
          </div>
        );
      }
    }
    return cabinets;
  };

  // Helper to determine if product should use module grid
  const useModuleGrid = selectedProduct && (
    selectedProduct.category?.toLowerCase().includes('digital standee') ||
    selectedProduct.category?.toLowerCase().includes('jumbo')
  );

  // Calculate grid for modules if needed
  const moduleGrid = useModuleGrid && selectedProduct ? (
    selectedProduct.category?.toLowerCase().includes('digital standee')
      ? { columns: 7, rows: 5, width: selectedProduct.moduleDimensions.width, height: selectedProduct.moduleDimensions.height }
      : selectedProduct.moduleGrid
        ? { 
            columns: selectedProduct.moduleGrid.columns, 
            rows: selectedProduct.moduleGrid.rows, 
            width: selectedProduct.moduleDimensions.width, 
            height: selectedProduct.moduleDimensions.height 
          }
        : {
            columns: Math.round(previewWidth / selectedProduct.moduleDimensions.width),
            rows: Math.round(previewHeight / selectedProduct.moduleDimensions.height),
            width: selectedProduct.moduleDimensions.width,
            height: selectedProduct.moduleDimensions.height,
          }
  ) : null;

  const renderModuleGrid = () => {
    if (!moduleGrid) return null;
    const modules = [];
    const moduleWidth = previewWidth / moduleGrid.columns;
    const moduleHeight = previewHeight / moduleGrid.rows;
    for (let row = 0; row < moduleGrid.rows; row++) {
      for (let col = 0; col < moduleGrid.columns; col++) {
        modules.push(
          <div
            key={`module-${row}-${col}`}
            className="absolute border border-blue-400 bg-transparent flex items-center justify-center"
            style={{
              left: `${col * moduleWidth}px`,
              top: `${row * moduleHeight}px`,
              width: `${moduleWidth}px`,
              height: `${moduleHeight}px`
            }}
          >
            <div className="w-full h-full flex items-center justify-center">
              <img 
                src="https://orion-led.com/wp-content/uploads/2025/06/logo-white-1.png" 
                alt="Orion LED Logo" 
                className="w-full h-full object-contain p-1 sm:p-2"
                onError={(e) => {
                  // Fallback to a simple text display if image fails
                  e.currentTarget.style.display = 'none';
                  const parent = e.currentTarget.parentElement;
                  if (parent && !parent.querySelector('.fallback-text')) {
                    const fallback = document.createElement('div');
                    fallback.className = 'fallback-text w-full h-full flex items-center justify-center bg-gray-200 text-gray-600 text-xs text-center p-2';
                    fallback.textContent = 'LED Cabinet';
                    parent.appendChild(fallback);
                  }
                }}
              />
            </div>
            <div className="absolute inset-0 border border-white opacity-50"></div>
          </div>
        );
      }
    }
    return modules;
  };

  // Convert mm to display unit with 2 decimal places
  const toDisplayUnit = (mm: number): string => {
    const meters = mm / 1000;
    if (config.unit === 'ft') {
      return (meters * 3.2808399).toFixed(2);
    }
    return meters.toFixed(2);
  };

  // Helper to get measurement values for preview labels
  let previewWidthMM = config.width;
  let previewHeightMM = config.height;
  if (isDigitalStandee && selectedProduct?.cabinetDimensions) {
    previewWidthMM = selectedProduct.cabinetDimensions.width;
    previewHeightMM = selectedProduct.cabinetDimensions.height;
  }

  return (
    <div className="flex flex-col items-center space-y-2 sm:space-y-4 lg:space-y-6 py-2 sm:py-4 lg:py-8 overflow-hidden">
      {/* Configured Dimensions Display */}
      {configuredDimensions && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full mb-2 sm:mb-4"
        >
          <div className="relative backdrop-blur-sm bg-gradient-to-r from-orion-50/90 to-orion-100/90 border border-orion-200/60 rounded-xl p-3 sm:p-4 shadow-lg"
               style={{
                 boxShadow: '0 4px 16px rgba(14, 165, 233, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
               }}>
            <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent rounded-xl"></div>
            <div className="relative z-10">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="flex items-center justify-center gap-2 sm:gap-3 mb-2"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-orion-gradient flex items-center justify-center shadow-md"
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </motion.div>
                <motion.h3
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-xs sm:text-sm font-semibold text-orion-900"
                >
                  Configured Screen Dimensions
                </motion.h3>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="flex items-center justify-center gap-3 sm:gap-4 text-center"
              >
                <div className="flex items-baseline gap-1">
                  <motion.span
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6, type: "spring" }}
                    className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900"
                  >
                    {configuredDimensions.width}
                  </motion.span>
                  <span className="text-xs sm:text-sm text-gray-600 font-medium">×</span>
                  <motion.span
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.7, type: "spring" }}
                    className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900"
                  >
                    {configuredDimensions.height}
                  </motion.span>
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="text-sm sm:text-base text-orion-600 font-semibold ml-1"
                  >
                    {configuredDimensions.unit}
                  </motion.span>
                </div>
              </motion.div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9 }}
                className="text-xs text-gray-600 text-center mt-1 sm:mt-2"
              >
                ({configuredDimensions.unitName})
              </motion.p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Top measurement */}
      <div className="flex items-center space-x-1 sm:space-x-2">
        <div className="h-px bg-gray-300 w-2 sm:w-4 lg:w-8"></div>
        <span className="text-xs sm:text-sm text-gray-600 font-medium">{toDisplayUnit(previewWidthMM)} {config.unit}</span>
        <div className="h-px bg-gray-300 w-2 sm:w-4 lg:w-8"></div>
      </div>

      {/* Display preview container */}
      <div className="relative flex items-center justify-center w-full">
        {/* Left measurement */}
        <div className="flex flex-col items-center mr-1 sm:mr-2 lg:mr-4 flex-shrink-0">
          <div className="w-px bg-gray-300 h-2 sm:h-4 lg:h-8"></div>
          <span className="text-xs sm:text-sm text-gray-600 font-medium transform -rotate-90 whitespace-nowrap">
            {toDisplayUnit(previewHeightMM)} {config.unit}
          </span>
          <div className="w-px bg-gray-300 h-2 sm:h-4 lg:h-8"></div>
        </div>

        {/* Display screen with cabinet grid or media */}
        <div 
          className={`relative border-2 ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-dashed border-gray-400'} shadow-xl overflow-hidden transition-all duration-300 ease-in-out flex items-center justify-center bg-transparent flex-shrink-0`}
          style={{
            width: `${previewWidth}px`,
            height: `${previewHeight}px`,
            cursor: 'pointer',
            position: 'relative',
            backgroundColor: '#000',
            maxWidth: '100%',
            maxHeight: '100%',
            minWidth: '100px',
            minHeight: '60px',
          }}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* Render image or video centered and fit to its aspect ratio */}
          {backgroundType === 'image' && backgroundImage && mediaAspectRatio && (
            <img
              src={backgroundImage}
              alt="Background"
              style={{
                width: `${mediaWidth}px`,
                height: `${mediaHeight}px`,
                objectFit: 'contain',
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                background: 'transparent',
              }}
              draggable={false}
            />
          )}
          {backgroundType === 'video' && backgroundVideo && mediaAspectRatio && (
            <video
              src={backgroundVideo}
              style={{
                width: `${mediaWidth}px`,
                height: `${mediaHeight}px`,
                objectFit: 'contain',
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                background: 'transparent',
              }}
              autoPlay
              loop
              muted
            />
          )}
          {/* Background upload interface */}
          {!backgroundImage && !backgroundVideo && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-1 sm:p-2 lg:p-4 text-center">
              <svg className="w-6 h-6 sm:w-8 sm:h-8 lg:w-12 lg:h-12 text-gray-400 mb-1 sm:mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-xs sm:text-sm text-gray-600">Click to upload background image or video</p>
              <p className="text-xs text-gray-500 mt-1">or drag and drop</p>
            </div>
          )}
          {/* Remove background button */}
          {(backgroundImage || backgroundVideo) && (
            <button
              onClick={removeBackground}
              className="absolute top-1 sm:top-2 right-1 sm:right-2 bg-black bg-opacity-50 hover:bg-opacity-70 text-white rounded-full p-1 sm:p-1.5 transition-all duration-200"
              title="Remove background"
            >
              <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          {/* Hidden file input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept="image/*,video/*"
          />
          {/* Cabinet grid, overlays, and corners only if no background */}
          {!(backgroundImage || backgroundVideo) && (useModuleGrid ? renderModuleGrid() : renderCabinetGrid())}
          {!(backgroundImage || backgroundVideo) && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="bg-black bg-opacity-60 text-white p-1 sm:p-2 lg:p-4 rounded-lg backdrop-blur-sm text-center">
                <h3 className="text-xs sm:text-sm lg:text-lg font-bold mb-1">
                  {useModuleGrid
                    ? `${moduleGrid?.columns ?? 0} × ${moduleGrid?.rows ?? 0} Module Grid`
                    : `${cabinetGrid.columns} × ${cabinetGrid.rows} Grid`}
                </h3>
                <p className="text-xs sm:text-sm">
                  {useModuleGrid ? `${(moduleGrid?.columns ?? 0) * (moduleGrid?.rows ?? 0)} Modules Total` : `${cabinetGrid.columns * cabinetGrid.rows} Cabinets Total`}
                </p>
                {selectedProduct && (
                  <p className="text-xs mt-1 opacity-90">                                   
                    {useModuleGrid
                      ? `${selectedProduct.moduleDimensions.width}×${selectedProduct.moduleDimensions.height}mm each`
                      : `${selectedProduct.cabinetDimensions.width}×${selectedProduct.cabinetDimensions.height}mm each`}
                  </p>
                )}
              </div>
            </div>
          )}
          {!(backgroundImage || backgroundVideo) && (
            <>
              <div className="absolute top-1 left-1 w-1 h-1 sm:w-2 sm:h-2 lg:w-3 lg:h-3 border-t-2 border-l-2 border-white opacity-60"></div>
              <div className="absolute top-1 right-1 w-1 h-1 sm:w-2 sm:h-2 lg:w-3 lg:h-3 border-t-2 border-r-2 border-white opacity-60"></div>
              <div className="absolute bottom-1 left-1 w-1 h-1 sm:w-2 sm:h-2 lg:w-3 lg:h-3 border-b-2 border-l-2 border-white opacity-60"></div>
              <div className="absolute bottom-1 right-1 w-1 h-1 sm:w-2 sm:h-2 lg:w-3 lg:h-3 border-b-2 border-r-2 border-white opacity-60"></div>
            </>
          )}
        </div>

        {/* Right measurement */}
        <div className="flex flex-col items-center ml-1 sm:ml-2 lg:ml-4 flex-shrink-0">
          <div className="w-px bg-gray-300 h-2 sm:h-4 lg:h-8"></div>
          <span className="text-xs sm:text-sm text-gray-600 font-medium transform -rotate-90 whitespace-nowrap">
            {toDisplayUnit(previewHeightMM)} {config.unit}
          </span>
          <div className="w-px bg-gray-300 h-2 sm:h-4 lg:h-8"></div>
        </div>
      </div>

      {/* Bottom measurement */}
      <div className="flex items-center space-x-1 sm:space-x-2">
        <div className="h-px bg-gray-300 w-2 sm:w-4 lg:w-8"></div>
        <span className="text-xs sm:text-sm text-gray-600 font-medium">{toDisplayUnit(previewWidthMM)} {config.unit}</span>
        <div className="h-px bg-gray-300 w-2 sm:w-4 lg:w-8"></div>
      </div>
    </div>
  );
};