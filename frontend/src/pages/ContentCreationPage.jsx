import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { X, Music, LayoutGrid, Plus, Upload, Image as ImageIcon, Video, AtSign, Edit3, Search, Send } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import { useAuth } from '../contexts/AuthContext';
import { useTikTok } from '../contexts/TikTokContext';
import MusicSelector from '../components/MusicSelector';
import UserMentionInput from '../components/UserMentionInput';
import { fileToBase64 } from '../services/mockData';
import pollService from '../services/pollService';
import InlineCrop from '../components/InlineCrop';
import VideoEditor from '../components/VideoEditor';
import config from '../config/config';

// Layout Icon Components - Estilo minimalista con fondo transparente difuminado
const LayoutIcon = ({ type }) => {
  const baseStyle = "w-6 h-6 border-2 border-white rounded-md flex items-center justify-center bg-black/20 backdrop-blur-sm";
  
  switch (type) {
    case 'off':
      return (
        <div className={baseStyle}>
          {/* Sin cuadrado interior - solo el contenedor */}
        </div>
      );
    case 'vertical': // Lado a lado
      return (
        <div className={baseStyle}>
          <div className="w-full h-full flex">
            <div className="w-1/2"></div>
            <div className="w-px bg-white"></div>
            <div className="w-1/2"></div>
          </div>
        </div>
      );
    case 'horizontal': // Arriba y abajo
      return (
        <div className={baseStyle}>
          <div className="w-full h-full flex flex-col">
            <div className="h-1/2"></div>
            <div className="h-px bg-white w-full"></div>
            <div className="h-1/2"></div>
          </div>
        </div>
      );
    case 'triptych-vertical': // 3 lado a lado
      return (
        <div className={baseStyle}>
          <div className="w-full h-full flex">
            <div className="w-1/3"></div>
            <div className="w-px bg-white"></div>
            <div className="w-1/3"></div>
            <div className="w-px bg-white"></div>
            <div className="w-1/3"></div>
          </div>
        </div>
      );
    case 'triptych-horizontal': // 3 arriba y abajo
      return (
        <div className={baseStyle}>
          <div className="w-full h-full flex flex-col">
            <div className="h-1/3"></div>
            <div className="h-px bg-white w-full"></div>
            <div className="h-1/3"></div>
            <div className="h-px bg-white w-full"></div>
            <div className="h-1/3"></div>
          </div>
        </div>
      );
    case 'grid-2x2': // 2x2 grid
      return (
        <div className={baseStyle}>
          <div className="w-full h-full flex flex-col">
            <div className="h-1/2 flex">
              <div className="w-1/2"></div>
              <div className="w-px bg-white"></div>
              <div className="w-1/2"></div>
            </div>
            <div className="h-px bg-white w-full"></div>
            <div className="h-1/2 flex">
              <div className="w-1/2"></div>
              <div className="w-px bg-white"></div>
              <div className="w-1/2"></div>
            </div>
          </div>
        </div>
      );
    case 'grid-3x2': // 3x2 grid
      return (
        <div className={baseStyle}>
          <div className="w-full h-full flex flex-col">
            <div className="h-1/2 flex">
              <div className="w-1/3"></div>
              <div className="w-px bg-white"></div>
              <div className="w-1/3"></div>
              <div className="w-px bg-white"></div>
              <div className="w-1/3"></div>
            </div>
            <div className="h-px bg-white w-full"></div>
            <div className="h-1/2 flex">
              <div className="w-1/3"></div>
              <div className="w-px bg-white"></div>
              <div className="w-1/3"></div>
              <div className="w-px bg-white"></div>
              <div className="w-1/3"></div>
            </div>
          </div>
        </div>
      );
    case 'horizontal-3x2': // 2x3 grid
      return (
        <div className={baseStyle}>
          <div className="w-full h-full flex flex-col">
            <div className="h-1/3 flex">
              <div className="w-1/2"></div>
              <div className="w-px bg-white"></div>
              <div className="w-1/2"></div>
            </div>
            <div className="h-px bg-white w-full"></div>
            <div className="h-1/3 flex">
              <div className="w-1/2"></div>
              <div className="w-px bg-white"></div>
              <div className="w-1/2"></div>
            </div>
            <div className="h-px bg-white w-full"></div>
            <div className="h-1/3 flex">
              <div className="w-1/2"></div>
              <div className="w-px bg-white"></div>
              <div className="w-1/2"></div>
            </div>
          </div>
        </div>
      );
    default:
      return <div className="w-6 h-6 border-2 border-white rounded-md"></div>;
  }
};

const LAYOUT_OPTIONS = [
  { id: 'off', name: 'Pantalla Completa', description: 'Múltiples imágenes en pantalla completa (mínimo 2)' },
  { id: 'vertical', name: 'Lado a lado', description: 'Pantalla dividida en 2 partes lado a lado' },
  { id: 'horizontal', name: 'Arriba y abajo', description: 'Pantalla dividida en 2 partes arriba y abajo' },
  { id: 'triptych-vertical', name: 'Triptych lado a lado', description: 'Pantalla dividida en 3 partes lado a lado' },
  { id: 'triptych-horizontal', name: 'Triptych arriba y abajo', description: 'Pantalla dividida en 3 partes arriba y abajo' },
  { id: 'grid-2x2', name: 'Grid 2x2', description: 'Pantalla dividida en 4 partes (cuadrícula de 2x2)' },
  { id: 'grid-3x2', name: 'Grid 3x2', description: 'Pantalla dividida en 6 partes (cuadrícula de 3x2)' },
  { id: 'horizontal-3x2', name: 'Grid 2x3', description: 'Pantalla dividida en 6 partes (cuadrícula de 2x3)' }
];

const LayoutPreview = ({ layout, options = [], title, selectedMusic, onImageUpload, onImageRemove, onOptionTextChange, onMentionSelect, onCropFromPreview, cropActiveSlot, onInlineCropSave, onInlineCropCancel, mentionInputValues, onMentionInputChange, fullscreen = false }) => {
  const getLayoutStyle = () => {
    switch (layout.id) {
      case 'off':
        // Carousel layout - Full screen height slots, vertically scrollable
        return 'grid-cols-1 gap-0'; // No gap for fullscreen effect
      case 'vertical': // "Lado a lado" - 2 elementos horizontalmente
        return 'grid-cols-2 grid-rows-1';
      case 'horizontal': // "Arriba y abajo" - 2 elementos verticalmente
        return 'grid-cols-1 grid-rows-2';
      case 'triptych-vertical': // "Lado a lado" - 3 elementos horizontalmente
        return 'grid-cols-3 grid-rows-1';
      case 'triptych-horizontal': // "Arriba y abajo" - 3 elementos verticalmente
        return 'grid-cols-1 grid-rows-3';
      case 'grid-2x2':
        return 'grid-cols-2 grid-rows-2';
      case 'grid-3x2': // 3 columnas x 2 filas
        return 'grid-cols-3 grid-rows-2';
      case 'horizontal-3x2': // 2 columnas x 3 filas
        return 'grid-cols-2 grid-rows-3';
      default:
        return 'grid-cols-1 grid-rows-1';
    }
  };

  const getSlotsCount = () => {
    switch (layout.id) {
      case 'off': 
        // For carousel layout, show current options + 1 slot for adding more (max 6 total)
        const filledSlotsCount = options.filter(opt => opt && opt.media).length;
        const totalSlots = Math.max(2, filledSlotsCount + 1);
        return Math.min(totalSlots, 6); // Limit to maximum 6 slots
      case 'vertical': return 2;
      case 'horizontal': return 2;
      case 'triptych-vertical': return 3;
      case 'triptych-horizontal': return 3;
      case 'grid-2x2': return 4;
      case 'grid-3x2': return 6;
      case 'horizontal-3x2': return 6;
      default: return 1;
    }
  };

  const slots = Array.from({ length: getSlotsCount() }, (_, index) => index);

  // If fullscreen mode, show only first option that has content
  if (fullscreen) {
    const filledOptions = options.filter(opt => opt && opt.media);
    const previewOption = filledOptions[0] || { text: '', media: null, mentionedUsers: [] };
    const previewIndex = options.findIndex(opt => opt === previewOption);
    
    if (!previewOption.media) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-black">
          <div className="text-center text-white">
            <h3 className="text-2xl font-bold mb-2">Agrega imágenes para preview</h3>
            <p className="text-gray-400">Sube imágenes a las opciones para ver el preview fullscreen</p>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-full relative">
        {/* Single option fullscreen preview */}
        <div className="w-full h-full relative bg-black">
          {/* Letter identifier */}
          <div className="absolute top-6 left-6 w-8 h-8 bg-gray-900 rounded-full flex items-center justify-center text-white font-bold text-lg z-20">
            {String.fromCharCode(65 + previewIndex)}
          </div>

          {/* Background Image - True Fullscreen */}
          <img 
            src={previewOption.media.url} 
            alt={`Opción ${previewIndex + 1}`}
            className="w-full h-full object-cover"
          />
          
          {/* No overlay - clean image only */}
        </div>
      </div>
    );
  }

  // Normal grid mode
  return (
    <div className="w-full h-full">
      {layout.id === 'off' ? (
        /* Carousel layout - Horizontal scroll */
        <div className="w-full h-full overflow-x-auto overflow-y-hidden">
          <div className="flex h-full" style={{ width: `${slots.length * 100}%` }}>
            {slots.map((slotIndex) => {
              const option = options[slotIndex] || { text: '', media: null, mentionedUsers: [] };
              return (
                <div
                  key={slotIndex}
                  className="relative bg-black overflow-hidden group flex-shrink-0 h-full"
                  style={{ width: `${100 / slots.length}%` }} // Each slot takes equal width
                >
                  {/* Letter identifier removed for cleaner UI */}
                  
                  
                  {/* Horizontal carousel content */}
                  <div 
                    className={`w-full h-full relative overflow-hidden ${
                      cropActiveSlot === slotIndex ? '' : 'cursor-pointer'
                    }`}
                    onClick={(e) => {
                      if (cropActiveSlot === slotIndex) {
                        e.preventDefault();
                        e.stopPropagation();
                        return;
                      }
                      
                      if (option.media && option.media.type === 'image') {
                        onCropFromPreview(slotIndex);
                      } else {
                        onImageUpload(slotIndex);
                      }
                    }}
                    style={{
                      pointerEvents: cropActiveSlot === slotIndex ? 'none' : 'auto'
                    }}
                  >
                    {option.media ? (
                      <>
                        {/* Background Media - Fullscreen style */}
                        {option.media.type === 'video' ? (
                          <div className="relative w-full h-full">
                            <img 
                              src={option.media.thumbnail || option.media.url} 
                              alt={`Video Opción ${slotIndex + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {/* Video play overlay */}
                            <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                              <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
                                <Video className="w-8 h-8 text-gray-900 ml-1" />
                              </div>
                            </div>
                            
                            {/* Edit Video Button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setVideoToEdit({
                                  ...option.media,
                                  slotIndex
                                });
                                setShowVideoEditor(true);
                              }}
                              className="absolute bottom-4 right-4 bg-blue-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:bg-blue-600 transition-colors shadow-lg z-30"
                            >
                              <Edit3 className="w-4 h-4" />
                              Editar video
                            </button>
                          </div>
                        ) : (
                          <InlineCrop
                            key={slotIndex}
                            isActive={cropActiveSlot === slotIndex}
                            imageSrc={option.media.url}
                            savedTransform={(() => {
                              const transform = option.media.transform || null;
                              return transform ? { transform } : null;
                            })()}
                            onSave={onInlineCropSave}
                            onCancel={onInlineCropCancel}
                            className="w-full h-full object-cover"
                          />
                        )}
                        
                        {/* Minimalist edit controls - top corner */}
                        <div className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                          <div className="flex gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const textInput = document.querySelector(`input[data-option-index="${slotIndex}"]`);
                                if (textInput) textInput.focus();
                              }}
                              className="w-8 h-8 bg-black/30 backdrop-blur-sm text-white rounded-full flex items-center justify-center hover:bg-black/50 transition-colors"
                              title="Editar descripción"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onImageRemove(slotIndex);
                              }}
                              className="w-8 h-8 bg-black/30 backdrop-blur-sm text-white rounded-full flex items-center justify-center hover:bg-black/50 transition-colors"
                              title="Cambiar imagen/video"
                            >
                              <Upload className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      /* Upload Area - Carousel style without + button */
                      <div className="w-full h-full flex items-center justify-center relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-800"></div>
                        
                        <div className="text-center z-10">
                          <Plus className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Option text input for horizontal carousel */}
                  <div className="absolute bottom-4 left-4 right-4 z-20">
                    <input
                      data-option-index={slotIndex}
                      type="text"
                      placeholder={`Descripción ${String.fromCharCode(65 + slotIndex)}...`}
                      value={option.text || ''}
                      onChange={(e) => onOptionTextChange(slotIndex, e.target.value)}
                      className="w-full bg-black/50 backdrop-blur-sm text-white px-3 py-2 rounded-lg border border-white/20 focus:border-white/50 focus:outline-none placeholder-gray-400 text-sm"
                    />
                    
                    {/* User mentions for this option */}
                    <div className="mt-2">
                      <UserMentionInput 
                        value={mentionInputValues[slotIndex] || ''}
                        onChange={(value) => onMentionInputChange(slotIndex, value)}
                        onMentionSelect={(user) => onMentionSelect(slotIndex, user)}
                        placeholder={`Mencionar usuarios...`}
                        size="sm"
                      />
                    </div>

                    {/* Display mentioned users */}
                    {option.mentionedUsers && option.mentionedUsers.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {option.mentionedUsers.slice(0, 2).map((user, idx) => (
                          <span key={user.id} className="inline-flex items-center gap-1 bg-blue-500/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs">
                            @{user.username}
                          </span>
                        ))}
                        {option.mentionedUsers.length > 2 && (
                          <span className="inline-flex items-center bg-gray-500/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs">
                            +{option.mentionedUsers.length - 2}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Regular grid layout */
        <div className={`grid w-full h-full ${getLayoutStyle()}`} style={{ gap: '1px' }}>
          {slots.map((slotIndex) => {
            const option = options[slotIndex] || { text: '', media: null, mentionedUsers: [] };
            return (
              <div
                key={slotIndex}
                className="relative bg-black overflow-hidden group w-full h-full min-h-0"
              >
                {/* Letter identifier removed for cleaner UI */}
                
                {/* Fullscreen indicator for 'off' layout */}
                {layout.id === 'off' && (
                  <div className="absolute top-2 right-2 bg-blue-600 text-white px-2 py-1 rounded-lg text-xs font-medium z-10 flex items-center gap-1">
                    <span>📱</span>
                    <span>Pantalla Completa</span>
                  </div>
                )}
                
                {/* Fullscreen Feed-style Preview */}
                <div 
                  className={`w-full h-full relative overflow-hidden ${
                    cropActiveSlot === slotIndex ? '' : 'cursor-pointer'
                  }`}
                  onClick={(e) => {
                    // FIXED: Don't intercept events when in crop mode
                    if (cropActiveSlot === slotIndex) {
                      e.preventDefault();
                      e.stopPropagation();
                      return;
                    }
                    
                    // If image exists, open crop directly. If not, upload new image.
                    if (option.media && option.media.type === 'image') {
                      onCropFromPreview(slotIndex);
                    } else {
                      onImageUpload(slotIndex);
                    }
                  }}
                  style={{
                    // FIXED: Disable pointer events on parent when crop is active
                    pointerEvents: cropActiveSlot === slotIndex ? 'none' : 'auto'
                  }}
                >
                  {option.media ? (
                    <>
                      {/* Background Media - Fullscreen style */}
                      {option.media.type === 'video' ? (
                        <div className="relative w-full h-full">
                          <img 
                            src={option.media.thumbnail || option.media.url} 
                            alt={`Video Opción ${slotIndex + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {/* Video play overlay */}
                          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                            <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
                              <Video className="w-8 h-8 text-gray-900 ml-1" />
                            </div>
                          </div>
                          
                          {/* Edit Video Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setVideoToEdit({
                                ...option.media,
                                slotIndex
                              });
                              setShowVideoEditor(true);
                            }}
                            className="absolute bottom-4 right-4 bg-blue-500 text-white px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 hover:bg-blue-600 transition-colors shadow-lg z-30"
                          >
                            <Edit3 className="w-3 h-3" />
                            Editar
                          </button>
                        </div>
                      ) : (
                        <InlineCrop
                          key={slotIndex} // ✅ FIXED: Use stable key to prevent re-mounts when media object changes
                          isActive={cropActiveSlot === slotIndex}
                          imageSrc={option.media.url}
                          savedTransform={(() => {
                            const transform = option.media.transform || null;
                            // ✅ FIX: InlineCrop expects { transform: {...} } structure, not raw transform
                            return transform ? { transform } : null;
                          })()}
                          onSave={onInlineCropSave}
                          onCancel={onInlineCropCancel}
                          className="w-full h-full object-cover"
                        />
                      )}
                      
                      {/* Clean Image Preview - NO decorative elements */}
                      <div className="absolute inset-0">
                        {/* Only show the image, no overlays or decorative elements */}
                      </div>

                      {/* Minimalist edit controls - top corner */}
                      <div className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                        <div className="flex gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const textInput = document.querySelector(`input[data-option-index="${slotIndex}"]`);
                              if (textInput) textInput.focus();
                            }}
                            className="w-8 h-8 bg-black/30 backdrop-blur-sm text-white rounded-full flex items-center justify-center hover:bg-black/50 transition-colors"
                            title="Editar descripción"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onImageRemove(slotIndex);
                            }}
                            className="w-8 h-8 bg-black/30 backdrop-blur-sm text-white rounded-full flex items-center justify-center hover:bg-black/50 transition-colors"
                            title="Cambiar imagen/video"
                          >
                            <Upload className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    /* Upload Area - Different style for 'off' layout */
                    <div className="w-full h-full flex items-center justify-center relative">
                      {layout.id === 'off' ? (
                        /* Fullscreen carousel-style slot */
                        <>
                          {/* Dark background for carousel */}
                          <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-800"></div>
                          
                          {/* Large + button for adding carousel item */}
                          <div className="text-center z-10">
                            <Plus className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
                            
                            {/* Title removed for cleaner UI */}
                            {/* Description removed for cleaner UI */}
                          </div>

                          {/* Carousel indicator removed */}
                        </>
                      ) : (
                        /* Grid layout style */
                        <>
                          <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-800"></div>
                          
                          <div className="text-center z-10 px-4">
                            <Plus className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 text-white" />
                            
                            {/* Title removed for cleaner UI */}
                          </div>
                        </>
                      )}

                      {/* Letter identifier removed for cleaner UI */}
                    </div>
                  )}
                </div>

                {/* Edit controls */}
                {option.media && (
                  <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                    <input
                      data-option-index={slotIndex}
                      type="text"
                      placeholder={`Descripción para ${String.fromCharCode(65 + slotIndex)}...`}
                      value={option.text || ''}
                      onChange={(e) => onOptionTextChange(slotIndex, e.target.value)}
                      className="w-full bg-black/50 backdrop-blur-sm text-white px-3 py-2 rounded-lg border border-white/20 focus:border-white/50 focus:outline-none placeholder-gray-400 text-sm mb-2"
                    />
                    
                    {/* User mentions for this option */}
                    <UserMentionInput 
                      value={mentionInputValues[slotIndex] || ''}
                      onChange={(value) => onMentionInputChange(slotIndex, value)}
                      onMentionSelect={(user) => onMentionSelect(slotIndex, user)}
                      placeholder={`Mencionar usuarios en ${String.fromCharCode(65 + slotIndex)}...`}
                      size="sm"
                    />

                    {/* Display mentioned users */}
                    {option.mentionedUsers && option.mentionedUsers.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {option.mentionedUsers.slice(0, 4).map((user, idx) => (
                          <span key={user.id} className="inline-flex items-center gap-1 bg-blue-500/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs">
                            @{user.username}
                          </span>
                        ))}
                        {option.mentionedUsers.length > 4 && (
                          <span className="inline-flex items-center bg-gray-500/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs">
                            +{option.mentionedUsers.length - 4} más
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const ContentCreationPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, user } = useAuth();
  const { enterTikTokMode, exitTikTokMode, hideRightNavigationBar, showRightNavigationBar } = useTikTok();
  const fileInputRef = useRef(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
      return;
    }
  }, [isAuthenticated, navigate]);

  // Enter TikTok mode when on create page (hides all navigation)
  useEffect(() => {
    enterTikTokMode();
    hideRightNavigationBar(); // Explicitly hide right navigation
    
    // Remove any body margins/padding that could cause white space
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.documentElement.style.margin = '0';
    document.documentElement.style.padding = '0';
    document.body.style.overflow = 'hidden';
    
    // Exit TikTok mode when leaving the page
    return () => {
      exitTikTokMode();
      showRightNavigationBar(); // Restore right navigation
      // Restore body styles
      document.body.style.overflow = 'auto';
    };
  }, [enterTikTokMode, exitTikTokMode, hideRightNavigationBar, showRightNavigationBar]);

  // States
  const [selectedLayout, setSelectedLayout] = useState(LAYOUT_OPTIONS[0]); // Off by default
  const [showLayoutMenu, setShowLayoutMenu] = useState(false);
  const [showMusicSelector, setShowMusicSelector] = useState(false);
  const [selectedMusic, setSelectedMusic] = useState(null);
  const [options, setOptions] = useState([]); // Changed from images to options
  // Title removed - now handled in publication page
  const [mentionInputValues, setMentionInputValues] = useState({}); // Track mention input text for each option
  const [isCreating, setIsCreating] = useState(false);
  const [currentSlotIndex, setCurrentSlotIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [previewMode, setPreviewMode] = useState(false); // New state for fullscreen preview
  const [cropActiveSlot, setCropActiveSlot] = useState(null); // Which slot is in crop mode
  const [showVideoEditor, setShowVideoEditor] = useState(false); // Video editor modal
  const [videoToEdit, setVideoToEdit] = useState(null); // Current video being edited

  // Initialize with pre-selected audio if provided
  useEffect(() => {
    const preSelectedAudio = location.state?.preSelectedAudio;
    if (preSelectedAudio) {
      setSelectedMusic(preSelectedAudio);
      toast({
        title: "🎵 Audio seleccionado",
        description: `${preSelectedAudio.title} - ${preSelectedAudio.artist}`,
      });
    }
  }, [location.state, toast]);

  const handleClose = () => {
    navigate('/feed');
  };

  const handleMusicSelect = (music) => {
    setSelectedMusic(music);
    setShowMusicSelector(false);
    toast({
      title: "🎵 Música agregada",
      description: `${music.title} - ${music.artist}`,
    });
  };

  const handleLayoutSelect = (layout) => {
    setSelectedLayout(layout);
    setShowLayoutMenu(false);
    
    // Initialize appropriate number of empty slots based on layout
    if (layout.id === 'off') {
      // For fullscreen layout, initialize with 2 empty slots minimum
      setOptions([
        { text: '', media: null, mentionedUsers: [] },
        { text: '', media: null, mentionedUsers: [] }
      ]);
    } else {
      // Clear options when changing layout to avoid confusion
      setOptions([]);
    }
    
    toast({
      title: "📐 Layout seleccionado",
      description: layout.description,
    });
  };

  const updateOption = (index, field, value) => {
    const newOptions = [...options];
    while (newOptions.length <= index) {
      newOptions.push({ text: '', media: null, mentionedUsers: [] });
    }
    newOptions[index] = { ...newOptions[index], [field]: value };
    setOptions(newOptions);
  };

  const handleOptionTextChange = (index, text) => {
    updateOption(index, 'text', text);
  };

  const handleMentionInputChange = (index, value) => {
    setMentionInputValues(prev => ({...prev, [index]: value}));
  };

  const handleMentionSelect = (index, user) => {
    const currentOption = options[index] || { text: '', media: null, mentionedUsers: [] };
    const currentMentioned = currentOption.mentionedUsers || [];
    const exists = currentMentioned.find(u => u.id === user.id);
    
    if (!exists) {
      updateOption(index, 'mentionedUsers', [...currentMentioned, user]);
      
      // Clear the mention input field after selecting a user
      setMentionInputValues(prev => ({...prev, [index]: ''}));
      
      toast({
        title: "Usuario mencionado",
        description: `@${user.username} será notificado en la opción ${String.fromCharCode(65 + index)}`,
      });
    }
  };

  // Handle crop from preview (inline crop mode)
  const handleCropFromPreview = (slotIndex) => {
    const option = options[slotIndex];
    if (!option?.media?.file || option.media.type !== 'image') {
      return;
    }
    
    // Activate inline crop for this slot
    setCropActiveSlot(slotIndex);
  };

  // Handle inline crop save - now saves transform data only
  const handleInlineCropSave = (transformResult) => {
    if (cropActiveSlot === null) return;
    
    // Update the option media with transform data (no actual cropping)
    const updatedMedia = {
      ...options[cropActiveSlot].media,
      transform: transformResult.transform // Save position and scale
    };
    
    updateOption(cropActiveSlot, 'media', updatedMedia);
    
    // ✅ Exit crop mode AFTER state update completes
    setTimeout(() => {
      setCropActiveSlot(null);
    }, 100);
  };

  // Add useEffect to properly verify state changes
  useEffect(() => {
    // Optional: Can be used for debugging if needed
  }, [options, cropActiveSlot]);

  // Handle inline crop cancel
  const handleInlineCropCancel = () => {
    setCropActiveSlot(null);
  };

  const getSlotsCount = () => {
    switch (selectedLayout.id) {
      case 'off': 
        // For carousel layout, show current options + 1 empty slot for adding more (max 6 total)
        const filledSlotsCount = options.filter(opt => opt && opt.media).length;
        const totalSlots = Math.max(2, filledSlotsCount + 1);
        return Math.min(totalSlots, 6); // Limit to maximum 6 slots
      case 'vertical': return 2;
      case 'horizontal': return 2;
      case 'triptych-vertical': return 3;
      case 'triptych-horizontal': return 3;
      case 'grid-2x2': return 4;
      case 'grid-3x2': return 6;
      case 'horizontal-3x2': return 6;
      default: return 1;
    }
  };

  const handleImageUpload = (slotIndex) => {
    setCurrentSlotIndex(slotIndex);
    fileInputRef.current?.click();
  };

  const handleAddSlot = () => {
    // Only add slot if we're in "off" layout and haven't reached max capacity
    if (selectedLayout.id === 'off' && options.filter(opt => opt && opt.media).length < 6) {
      const newOptions = [...options];
      // Add empty slot at the end
      newOptions.push({ text: '', media: null, mentionedUsers: [] });
      setOptions(newOptions);
      
      toast({
        title: "Slot añadido",
        description: `Slot ${String.fromCharCode(65 + newOptions.length - 1)} añadido al carrusel`,
      });
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    
    if (!isImage && !isVideo) {
      toast({
        title: "Error",
        description: "Solo se permiten archivos de imagen o video (JPG, PNG, GIF, WEBP, MP4, MOV, AVI)",
        variant: "destructive"
      });
      return;
    }

    // Check file size (max 50MB for videos, 10MB for images)
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024; // 50MB for video, 10MB for image
    if (file.size > maxSize) {
      toast({
        title: "Error",
        description: `El archivo es muy grande. Máximo ${isVideo ? '50MB' : '10MB'} permitido.`,
        variant: "destructive"
      });
      return;
    }

    // Process files directly without crop - crop will be available after upload
    if (isImage) {
      processImageFile(file);
    } else if (isVideo) {
      processVideoFile(file);
    }

    // Reset file input
    event.target.value = '';
  };

  // Handle crop save
  const handleCropSave = (cropResult) => {
    // This function is now replaced by handleInlineCropSave
    console.log('handleCropSave called but should use inline crop');
  };

  // Handle crop cancel
  const handleCropCancel = () => {
    // This function is now replaced by handleInlineCropCancel
    console.log('handleCropCancel called but should use inline crop');
  };

  // Process image file (after crop)
  const processImageFile = async (file, base64 = null) => {
    try {
      let mediaData;
      
      if (!base64) {
        base64 = await fileToBase64(file);
      }
      
      mediaData = {
        url: base64,
        type: 'image',
        file: file
      };

      updateOption(currentSlotIndex, 'media', mediaData);

      toast({
        title: "Imagen cargada",
        description: "La imagen se ha agregado exitosamente",
      });
    } catch (error) {
      console.error('Error processing image:', error);
      toast({
        title: "Error",
        description: error.message || "No se pudo cargar la imagen. Intenta con otra imagen.",
        variant: "destructive"
      });
    }
  };

  // Process video file
  const processVideoFile = async (file) => {
    try {
      console.log('🎥 Processing video with base64...');
      const base64 = await fileToBase64(file);
        
      // Create a video element to generate real thumbnail
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.playsInline = true;
      
      // Create object URL for the video file
      const videoURL = URL.createObjectURL(file);
      video.src = videoURL;
      
      // Wait for video to load metadata
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = reject;
      });
      
      // Seek to 0.1 seconds to get a frame (avoid black frames at start)
      video.currentTime = Math.min(0.1, video.duration / 10);
      
      // Wait for seeked event
      await new Promise((resolve) => {
        video.onseeked = resolve;
      });
      
      // Create canvas and draw video frame
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      // Draw the video frame
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Get thumbnail as data URL
      const thumbnail = canvas.toDataURL('image/jpeg', 0.8);
      
      // Clean up
      URL.revokeObjectURL(videoURL);
      
      const mediaData = {
        type: 'video',
        url: base64,
        thumbnail: thumbnail,
        file: file,
        name: file.name,
        size: file.size
      };
      
      updateOption(currentSlotIndex, 'media', mediaData);

      toast({
        title: "✅ Video agregado",
        description: `Video agregado a la opción ${String.fromCharCode(65 + currentSlotIndex)}`,
      });
    } catch (error) {
      console.error('❌ Video upload error:', error);
      toast({
        title: "Error",
        description: error.message || "No se pudo cargar el video. Intenta con otro video.",
        variant: "destructive"
      });
    }
  };

  const handleImageRemove = (slotIndex) => {
    updateOption(slotIndex, 'media', null);
  };

  // Video Editor Handlers
  const handleVideoEditorSave = (editedVideo) => {
    if (videoToEdit && videoToEdit.slotIndex !== undefined) {
      updateOption(videoToEdit.slotIndex, 'media', editedVideo);
      toast({
        title: "✅ Video editado",
        description: "El video se ha guardado con las ediciones aplicadas",
      });
    }
    setShowVideoEditor(false);
    setVideoToEdit(null);
  };

  const handleVideoEditorCancel = () => {
    setShowVideoEditor(false);
    setVideoToEdit(null);
  };

  const handleCreate = async () => {
    // Validate authentication
    if (!isAuthenticated) {
      toast({
        title: "Error de autenticación",
        description: "Necesitas iniciar sesión para crear contenido",
        variant: "destructive"
      });
      navigate('/');
      return;
    }

    const validOptions = options.filter(opt => opt && opt.media);
    if (validOptions.length === 0) {
      toast({
        title: "Error", 
        description: "Necesitas agregar al menos una imagen o video",
        variant: "destructive"
      });
      return;
    }

    // Specific validation for "off" layout (full screen images)
    if (selectedLayout.id === 'off') {
      if (validOptions.length < 2) {
        toast({
          title: "Error",
          description: "Requiere al menos 2 imágenes",
          variant: "destructive"
        });
        return;
      }
      
      // Validate that all options are images (not videos) for better fullscreen experience
      const hasVideos = validOptions.some(opt => opt.media.type.startsWith('video/'));
      if (hasVideos) {
        toast({
          title: "Recomendación",
          description: "Para mejor experiencia en pantalla completa, se recomienda usar solo imágenes",
          variant: "default"
        });
      }
    } else {
      // Validate minimum options for other layouts
      if (validOptions.length < 2) {
        toast({
          title: "Error",
          description: "Necesitas al menos 2 opciones para crear una votación",
          variant: "destructive"
        });
        return;
      }
    }

    // Prepare content data for publication page
    const allMentionedUsers = [];
    const processedOptions = validOptions.map((opt, index) => {
      // Collect mentioned users from this option
      if (opt.mentionedUsers) {
        allMentionedUsers.push(...opt.mentionedUsers.map(user => user.id));
      }
      
      return {
        text: opt.text.trim() || '', // Use provided text or empty string
        media_type: opt.media.type, // Use the actual media type (image or video)
        media_url: opt.media.url,
        thumbnail_url: opt.media.thumbnail || opt.media.url, // Use thumbnail for videos, original for images
        media_transform: opt.media.transform || null, // ✅ Include crop transform data
        mentioned_users: opt.mentionedUsers ? opt.mentionedUsers.map(user => user.id) : []
      };
    });

    const contentData = {
      options: processedOptions,
      music_id: selectedMusic?.id || null,
      music: selectedMusic,
      mentioned_users: [...new Set(allMentionedUsers)], // All mentioned users from all options (remove duplicates)
      layout: selectedLayout.id
    };

    // Navigate to publication page with content data
    navigate('/content-publish', { 
      state: { 
        contentData,
        returnTo: '/feed'
      } 
    });
  };

  // Show loading screen if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Verificando autenticación...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 relative h-screen w-screen overflow-hidden" style={{ margin: 0, padding: 0 }}>
      {/* Main Content Area - Preview ocupa TODA la pantalla */}
      <div className="w-full h-full min-h-screen">
        <LayoutPreview
          layout={selectedLayout}
          options={options}
          title="" 
          selectedMusic={selectedMusic}
          onImageUpload={handleImageUpload}
          onImageRemove={handleImageRemove}
          onOptionTextChange={handleOptionTextChange}
          onMentionSelect={handleMentionSelect}
          onMentionInputChange={handleMentionInputChange}
          mentionInputValues={mentionInputValues}
          onCropFromPreview={handleCropFromPreview}
          cropActiveSlot={cropActiveSlot}
          onInlineCropSave={handleInlineCropSave}
          onInlineCropCancel={handleInlineCropCancel}
          fullscreen={previewMode}
        />
      </div>

      {/* Header Controls - Floating on top - Hidden in preview mode */}
      {!previewMode && (
        <div className="absolute top-0 left-0 right-0 z-50">
          {/* Main Controls Row */}
          <div className="flex items-center justify-between px-3 sm:px-4 py-2 sm:py-3">
            {/* Close button - Left */}
            <button
              onClick={handleClose}
              className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center text-white bg-black/50 backdrop-blur-sm rounded-lg"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Add Sound button - Center (pill style) */}
            <button
              onClick={() => setShowMusicSelector(true)}
              className="flex items-center gap-2 px-3 sm:px-6 py-2 sm:py-3 bg-black/70 backdrop-blur-sm hover:bg-black/80 rounded-full text-white transition-colors"
            >
              <Music className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-xs sm:text-sm font-medium truncate max-w-24 sm:max-w-40">
                {selectedMusic ? `🎵 ${selectedMusic.title}` : 'Add sound'}
              </span>
            </button>

            {/* Preview button - Right */}
            <button
              onClick={() => setPreviewMode(true)}
              className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center text-white bg-black/50 backdrop-blur-sm rounded-lg hover:bg-black/60 transition-colors"
              title="Vista previa fullscreen"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Removed Title Input - now handled in publication page */}

        </div>
      )}

      {/* Exit preview button - Only visible in preview mode */}
      {previewMode && (
        <button
          onClick={() => setPreviewMode(false)}
          className="absolute top-4 right-4 z-50 w-10 h-10 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center text-white"
        >
          <X className="w-6 h-6" />
        </button>
      )}

      {/* Floating Right Sidebar - Overlay on top of content - Hidden in preview mode */}
      {!previewMode && (
        <div className="absolute top-16 sm:top-20 right-2 sm:right-4 z-40 flex flex-col gap-2 sm:gap-3">
          {/* Spacer for where music button was - to maintain layout positioning */}
          <div className="w-10 h-10 sm:w-12 sm:h-12"></div>

          {/* Layout Button */}
          <div className="relative">
            <button
              onClick={() => setShowLayoutMenu(!showLayoutMenu)}
              className="w-10 h-10 sm:w-12 sm:h-12 bg-black/70 backdrop-blur-sm hover:bg-black/80 rounded-full flex items-center justify-center text-white transition-all shadow-lg border border-white/10"
            >
              <div className="scale-75 sm:scale-90">
                <LayoutIcon type={selectedLayout.id} />
              </div>
            </button>

            {/* Layout Menu */}
            {showLayoutMenu && (
              <div className="absolute right-full top-0 mr-2 sm:mr-3 w-16 sm:w-20 bg-black/20 backdrop-blur-sm rounded-lg shadow-xl overflow-hidden z-50 border border-white/10">
                <div className="py-2">
                  {LAYOUT_OPTIONS.map((layout) => (
                    <button
                      key={layout.id}
                      onClick={() => handleLayoutSelect(layout)}
                      className={`w-full px-2 py-2 text-left hover:bg-white/10 transition-colors ${
                        selectedLayout.id === layout.id ? 'bg-white/20 text-white' : 'text-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-center">
                        <LayoutIcon type={layout.id} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Publish Button */}
          <button
            onClick={handleCreate}
            disabled={isCreating || options.filter(opt => opt && opt.media).length < 2}
            className="w-10 h-10 sm:w-12 sm:h-12 bg-red-500/90 backdrop-blur-sm hover:bg-red-600/90 disabled:bg-gray-500/70 rounded-full flex items-center justify-center text-white transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed border border-white/10"
            title={isCreating ? 'Continuando...' : 'Continuar a Publicación'}
          >
            {isCreating ? (
              <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>

          {/* Add Slot Button - Only for "off" layout and not at max capacity */}
          {selectedLayout.id === 'off' && options.filter(opt => opt && opt.media).length < 6 && (
            <button
              onClick={handleAddSlot}
              className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-500/90 backdrop-blur-sm hover:bg-blue-600/90 rounded-full flex items-center justify-center text-white transition-all shadow-lg border border-white/10"
              title="Añadir slot al carrusel"
            >
              <Plus className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.5} />
            </button>
          )}
        </div>
      )}

      {/* Music Selector Modal */}
      {showMusicSelector && (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Seleccionar Música</h3>
              <button
                onClick={() => setShowMusicSelector(false)}
                className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto flex-1">
              <MusicSelector
                onSelectMusic={handleMusicSelect}
                selectedMusic={selectedMusic}
                pollTitle=""
              />
            </div>
          </div>
        </div>
      )}

      {/* Video Editor Modal */}
      {showVideoEditor && videoToEdit && (
        <VideoEditor
          videoData={videoToEdit}
          onSave={handleVideoEditorSave}
          onCancel={handleVideoEditorCancel}
        />
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
};

export default ContentCreationPage;