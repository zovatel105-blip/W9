import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, Music, Type, Smile, Scissors, Plus, Repeat } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import config from '../config/config';

const VideoEditor = ({ videoData, onSave, onCancel }) => {
  const { toast } = useToast();
  const videoRef = useRef(null);
  const timelineRef = useRef(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [thumbnails, setThumbnails] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  
  // Edit state
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(null);
  const [activeTab, setActiveTab] = useState('trim'); // trim, audio, text, stickers, filters, speed
  const [textOverlays, setTextOverlays] = useState([]);
  const [stickerOverlays, setStickerOverlays] = useState([]);
  const [filters, setFilters] = useState({
    brightness: 0,
    contrast: 1,
    saturation: 1,
    grayscale: false,
    blur: 0
  });
  const [speed, setSpeed] = useState(1.0);
  
  // Text editor state
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [currentText, setCurrentText] = useState({
    text: '',
    x: 50,
    y: 50,
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: 'bold'
  });
  
  useEffect(() => {
    if (videoRef.current) {
      const video = videoRef.current;
      
      video.addEventListener('loadedmetadata', () => {
        setDuration(video.duration);
        setTrimEnd(video.duration);
        generateThumbnails();
      });
      
      video.addEventListener('timeupdate', () => {
        setCurrentTime(video.currentTime);
      });
    }
  }, []);
  
  const generateThumbnails = async () => {
    try {
      setLoading(true);
      
      const response = await fetch(`${config.API_BASE_URL}/video/generate-thumbnails`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          video: videoData.url,
          count: 10
        })
      });
      
      if (!response.ok) throw new Error('Failed to generate thumbnails');
      
      const data = await response.json();
      setThumbnails(data.thumbnails);
      
    } catch (error) {
      console.error('Error generating thumbnails:', error);
      toast({
        title: "Error",
        description: "No se pudieron generar las miniaturas del video",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };
  
  const seekToPosition = (position) => {
    if (videoRef.current) {
      videoRef.current.currentTime = position;
      setCurrentTime(position);
    }
  };
  
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  const handleTimelineClick = (e) => {
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newTime = percentage * duration;
    seekToPosition(newTime);
  };
  
  const handleTrimStart = () => {
    setTrimStart(currentTime);
    toast({
      title: "Inicio marcado",
      description: `Inicio del video: ${formatTime(currentTime)}`,
    });
  };
  
  const handleTrimEnd = () => {
    setTrimEnd(currentTime);
    toast({
      title: "Fin marcado",
      description: `Fin del video: ${formatTime(currentTime)}`,
    });
  };
  
  const addTextOverlay = () => {
    if (currentText.text.trim()) {
      setTextOverlays([...textOverlays, { ...currentText, id: Date.now() }]);
      setCurrentText({
        text: '',
        x: 50,
        y: 50,
        fontSize: 32,
        color: '#FFFFFF',
        fontWeight: 'bold'
      });
      setShowTextEditor(false);
      toast({
        title: "Texto añadido",
        description: "El texto se ha añadido al video",
      });
    }
  };
  
  const removeTextOverlay = (id) => {
    setTextOverlays(textOverlays.filter(t => t.id !== id));
  };
  
  const applyFilter = (filterName, value) => {
    setFilters({
      ...filters,
      [filterName]: value
    });
  };
  
  const handleSaveVideo = async () => {
    try {
      setProcessing(true);
      
      const edits = {
        trim: {
          start: trimStart,
          end: trimEnd
        },
        textOverlays,
        stickerOverlays,
        filters,
        speed
      };
      
      toast({
        title: "Procesando video",
        description: "Esto puede tomar unos minutos...",
      });
      
      const response = await fetch(`${config.API_BASE_URL}/video/edit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          video: videoData.url,
          edits
        })
      });
      
      if (!response.ok) throw new Error('Failed to process video');
      
      const result = await response.json();
      
      toast({
        title: "✅ Video procesado",
        description: "El video se ha editado correctamente",
      });
      
      // Return edited video
      onSave({
        type: 'video',
        url: result.video,
        thumbnail: result.thumbnail,
        file: videoData.file,
        name: videoData.name,
        size: videoData.size
      });
      
    } catch (error) {
      console.error('Error processing video:', error);
      toast({
        title: "Error",
        description: "No se pudo procesar el video. Intenta de nuevo.",
        variant: "destructive"
      });
    } finally {
      setProcessing(false);
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-black/80">
        <button
          onClick={onCancel}
          className="text-white p-2 hover:bg-white/10 rounded-full transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        
        <h2 className="text-white font-semibold text-lg">Editar video</h2>
        
        <button
          onClick={handleSaveVideo}
          disabled={processing}
          className="bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-600 transition-colors"
        >
          {processing ? 'Procesando...' : 'Guardar'}
        </button>
      </div>
      
      {/* Video Preview */}
      <div className="flex-1 relative bg-black flex items-center justify-center">
        <video
          ref={videoRef}
          src={videoData.url}
          className="max-w-full max-h-full"
          playsInline
          onClick={togglePlayPause}
        />
        
        {/* Play/Pause Overlay */}
        {!isPlaying && (
          <button
            onClick={togglePlayPause}
            className="absolute inset-0 flex items-center justify-center"
          >
            <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center">
              <Play className="w-8 h-8 text-black ml-1" />
            </div>
          </button>
        )}
        
        {/* Text Overlays Preview */}
        {textOverlays.map((text) => (
          <div
            key={text.id}
            className="absolute text-white font-bold pointer-events-none"
            style={{
              left: `${text.x}%`,
              top: `${text.y}%`,
              fontSize: `${text.fontSize}px`,
              color: text.color,
              textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
              transform: 'translate(-50%, -50%)'
            }}
          >
            {text.text}
          </div>
        ))}
      </div>
      
      {/* Time Controls */}
      <div className="px-4 py-2 bg-black">
        <div className="flex items-center justify-between text-white text-sm mb-2">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
      
      {/* Timeline */}
      <div className="px-4 pb-2 bg-black">
        <div
          ref={timelineRef}
          onClick={handleTimelineClick}
          className="relative h-16 bg-gray-800 rounded-lg overflow-hidden cursor-pointer"
        >
          {/* Thumbnails */}
          <div className="flex h-full">
            {thumbnails.map((thumb, idx) => (
              <img
                key={idx}
                src={thumb.data}
                alt={`Frame ${idx}`}
                className="h-full object-cover flex-1"
              />
            ))}
          </div>
          
          {/* Trim Markers */}
          {trimStart > 0 && (
            <div
              className="absolute top-0 bottom-0 bg-black/60"
              style={{
                left: 0,
                width: `${(trimStart / duration) * 100}%`
              }}
            />
          )}
          
          {trimEnd < duration && (
            <div
              className="absolute top-0 bottom-0 bg-black/60"
              style={{
                right: 0,
                width: `${((duration - trimEnd) / duration) * 100}%`
              }}
            />
          )}
          
          {/* Current Position Indicator */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white"
            style={{
              left: `${(currentTime / duration) * 100}%`
            }}
          >
            <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-white rounded-full" />
          </div>
        </div>
        
        <p className="text-gray-400 text-xs text-center mt-2">
          Toca una pista para acortarla. Junta o separa los dedos para reducir o ampliar.
        </p>
      </div>
      
      {/* Bottom Controls */}
      <div className="bg-black border-t border-gray-800">
        <div className="flex items-center justify-around py-3">
          <button
            onClick={() => setActiveTab('trim')}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
              activeTab === 'trim' ? 'bg-white/10 text-white' : 'text-gray-400'
            }`}
          >
            <Scissors className="w-6 h-6" />
            <span className="text-xs">Editar</span>
          </button>
          
          <button
            onClick={() => setActiveTab('clips')}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
              activeTab === 'clips' ? 'bg-white/10 text-white' : 'text-gray-400'
            }`}
          >
            <Plus className="w-6 h-6" />
            <span className="text-xs">Añadir clips</span>
          </button>
          
          <button
            onClick={() => setActiveTab('audio')}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
              activeTab === 'audio' ? 'bg-white/10 text-white' : 'text-gray-400'
            }`}
          >
            <Music className="w-6 h-6" />
            <span className="text-xs">Añadir audio</span>
          </button>
          
          <button
            onClick={() => {
              setActiveTab('text');
              setShowTextEditor(true);
            }}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
              activeTab === 'text' ? 'bg-white/10 text-white' : 'text-gray-400'
            }`}
          >
            <Type className="w-6 h-6" />
            <span className="text-xs">Añadir texto</span>
          </button>
          
          <button
            onClick={() => setActiveTab('text-style')}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
              activeTab === 'text-style' ? 'bg-white/10 text-white' : 'text-gray-400'
            }`}
          >
            <span className="text-2xl font-bold">Aa</span>
            <span className="text-xs">Texto</span>
          </button>
          
          <button
            onClick={() => setActiveTab('stickers')}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
              activeTab === 'stickers' ? 'bg-white/10 text-white' : 'text-gray-400'
            }`}
          >
            <Smile className="w-6 h-6" />
            <span className="text-xs">Stickers</span>
          </button>
          
          <button
            onClick={() => setActiveTab('subtitles')}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
              activeTab === 'subtitles' ? 'bg-white/10 text-white' : 'text-gray-400'
            }`}
          >
            <span className="text-2xl">CC</span>
            <span className="text-xs">Subtítulos</span>
          </button>
        </div>
        
        {/* Tab Content */}
        <div className="px-4 pb-4">
          {activeTab === 'trim' && (
            <div className="space-y-3">
              <h3 className="text-white font-semibold mb-2">Recortar video</h3>
              <div className="flex gap-2">
                <button
                  onClick={handleTrimStart}
                  className="flex-1 bg-blue-500 text-white py-2 rounded-lg font-medium hover:bg-blue-600 transition-colors"
                >
                  Marcar inicio
                </button>
                <button
                  onClick={handleTrimEnd}
                  className="flex-1 bg-blue-500 text-white py-2 rounded-lg font-medium hover:bg-blue-600 transition-colors"
                >
                  Marcar fin
                </button>
              </div>
              <div className="text-gray-400 text-sm text-center">
                Inicio: {formatTime(trimStart)} | Fin: {formatTime(trimEnd || duration)}
              </div>
            </div>
          )}
          
          {activeTab === 'text' && showTextEditor && (
            <div className="space-y-3">
              <h3 className="text-white font-semibold mb-2">Añadir texto</h3>
              <input
                type="text"
                value={currentText.text}
                onChange={(e) => setCurrentText({...currentText, text: e.target.value})}
                placeholder="Escribe tu texto..."
                className="w-full bg-gray-800 text-white px-4 py-3 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
              />
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 text-sm mb-1 block">Tamaño</label>
                  <input
                    type="range"
                    min="16"
                    max="72"
                    value={currentText.fontSize}
                    onChange={(e) => setCurrentText({...currentText, fontSize: parseInt(e.target.value)})}
                    className="w-full"
                  />
                  <span className="text-white text-xs">{currentText.fontSize}px</span>
                </div>
                
                <div>
                  <label className="text-gray-400 text-sm mb-1 block">Color</label>
                  <input
                    type="color"
                    value={currentText.color}
                    onChange={(e) => setCurrentText({...currentText, color: e.target.value})}
                    className="w-full h-10 rounded cursor-pointer"
                  />
                </div>
              </div>
              
              <button
                onClick={addTextOverlay}
                className="w-full bg-blue-500 text-white py-3 rounded-lg font-medium hover:bg-blue-600 transition-colors"
              >
                Añadir texto
              </button>
              
              {/* Text overlays list */}
              {textOverlays.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="text-gray-400 text-sm">Textos añadidos:</h4>
                  {textOverlays.map((text) => (
                    <div key={text.id} className="flex items-center justify-between bg-gray-800 p-2 rounded">
                      <span className="text-white text-sm">{text.text}</span>
                      <button
                        onClick={() => removeTextOverlay(text.id)}
                        className="text-red-500 hover:text-red-400"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          
          {activeTab === 'filters' && (
            <div className="space-y-3">
              <h3 className="text-white font-semibold mb-2">Filtros</h3>
              
              <div>
                <label className="text-gray-400 text-sm mb-1 block">Brillo</label>
                <input
                  type="range"
                  min="-0.5"
                  max="0.5"
                  step="0.1"
                  value={filters.brightness}
                  onChange={(e) => applyFilter('brightness', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="text-gray-400 text-sm mb-1 block">Contraste</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={filters.contrast}
                  onChange={(e) => applyFilter('contrast', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="text-gray-400 text-sm mb-1 block">Saturación</label>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={filters.saturation}
                  onChange={(e) => applyFilter('saturation', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              
              <button
                onClick={() => applyFilter('grayscale', !filters.grayscale)}
                className={`w-full py-2 rounded-lg font-medium transition-colors ${
                  filters.grayscale 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-gray-800 text-gray-400'
                }`}
              >
                Blanco y Negro
              </button>
            </div>
          )}
          
          {activeTab === 'speed' && (
            <div className="space-y-3">
              <h3 className="text-white font-semibold mb-2">Velocidad</h3>
              <div className="flex justify-around">
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speedOption) => (
                  <button
                    key={speedOption}
                    onClick={() => setSpeed(speedOption)}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      speed === speedOption
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-800 text-gray-400'
                    }`}
                  >
                    {speedOption}x
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoEditor;
