import React, { useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Trash2, X } from 'lucide-react';
import type { PhotoMemory } from '../config/birthdayConfig';

interface CustomizeModalProps {
  open: boolean;
  initialTab?: 'photos' | 'letter';
  focusPhotoId?: string | null;
  photos: PhotoMemory[];
  letterParagraphs: string[];
  onClose: () => void;
  onUpdatePhoto: (
    photoId: string,
    patch: { dataUrl?: string; title?: string; caption?: string; dateLabel?: string; aspectHint?: 'portrait' | 'landscape' },
  ) => void;
  onClearPhoto: (photoId: string) => void;
  onUpdateLetter: (paragraphs: string[]) => void;
  onResetAllCustomizations: () => void;
}

function resizeImageFile(file: File, maxDim = 960): Promise<{ dataUrl: string; aspectHint: 'portrait' | 'landscape' }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({ dataUrl, aspectHint: h > w ? 'portrait' : 'landscape' });
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const CustomizeModal: React.FC<CustomizeModalProps> = ({
  open,
  initialTab = 'photos',
  focusPhotoId,
  photos,
  letterParagraphs,
  onClose,
  onUpdatePhoto,
  onClearPhoto,
  onUpdateLetter,
  onResetAllCustomizations,
}) => {
  const [tab, setTab] = useState<'photos' | 'letter'>(initialTab);
  const [letterDraft, setLetterDraft] = useState(letterParagraphs.join('\n\n'));
  const [savedNotice, setSavedNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeUploadIdRef = useRef<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setLetterDraft(letterParagraphs.join('\n\n'));
      setSavedNotice('');
      setErrorMsg('');
    }
  }, [open, initialTab, letterParagraphs]);

  if (!open) return null;

  const triggerUpload = (photoId: string) => {
    activeUploadIdRef.current = photoId;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = activeUploadIdRef.current;
    e.target.value = '';
    if (!file || !targetId) return;
    setErrorMsg('');
    try {
      const { dataUrl, aspectHint } = await resizeImageFile(file);
      onUpdatePhoto(targetId, {
        dataUrl,
        aspectHint,
        dateLabel: file.name.replace(/\.[^.]+$/, ''),
      });
      setSavedNotice('Photo updated in the 3D gallery and Memory Universe.');
      window.setTimeout(() => setSavedNotice(''), 3200);
    } catch {
      setErrorMsg('Could not read that image file. Try a standard JPG, PNG, or WebP photo.');
    }
  };

  const handleSaveLetter = () => {
    const blocks = letterDraft
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (blocks.length === 0) {
      setErrorMsg('Please write at least one paragraph for the letter.');
      return;
    }
    onUpdateLetter(blocks);
    setErrorMsg('');
    setSavedNotice('Secret letter saved.');
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140B08]/92 p-3 sm:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Memories and Letter"
      onClick={onClose}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div
        className="relative w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#2E1C12] border border-[#D6A84B]/34 rounded-xl overflow-hidden shadow-2xl animate-gentle-scale"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#D6A84B]/18 shrink-0">
          <div>
            <h2 className="font-display text-2xl text-[#FFF1D6] font-medium">
              Personalize Your Surprise
            </h2>
            <p className="text-xs text-[#CEBC9E] mt-0.5">
              Preview replacements live in the 3D gallery and Memory Universe, or customize captions and the secret letter.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization panel"
            className="inline-flex items-center justify-center w-9 h-9 text-[#FFF1D6]/80 hover:text-[#FFF1D6] border border-[#D6A84B]/18 rounded-md hover:bg-[#593820]/50 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3 border-b border-[#D6A84B]/14 bg-[#26160E] shrink-0">
          <div className="inline-flex items-center gap-1 p-1 bg-[#21130E] rounded-lg border border-[#D6A84B]/14">
            <button
              type="button"
              onClick={() => setTab('photos')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'photos'
                  ? 'bg-[#D6A84B] text-[#21130E]'
                  : 'text-[#CEBC9E] hover:text-[#FFF1D6]'
              }`}
            >
              {photos.length} Photos
            </button>
            <button
              type="button"
              onClick={() => setTab('letter')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'letter'
                  ? 'bg-[#D6A84B] text-[#21130E]'
                  : 'text-[#CEBC9E] hover:text-[#FFF1D6]'
              }`}
            >
              Secret Letter
            </button>
          </div>
          <button
            type="button"
            onClick={onResetAllCustomizations}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#CEBC9E] hover:text-[#FFF1D6] border border-[#D6A84B]/20 rounded-md hover:bg-[#593820]/50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>

        {(savedNotice || errorMsg) && (
          <div
            className={`px-6 py-2 text-xs shrink-0 ${
              errorMsg ? 'bg-[#4E2312] text-[#FFF1D6]' : 'bg-[#3D2812] text-[#F4D58A]'
            }`}
          >
            {errorMsg || savedNotice}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto luxury-scroll p-5 sm:p-6">
          {tab === 'photos' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {photos.map((photo) => {
                const isDataUrl = photo.src.startsWith('data:');
                const isFocused = focusPhotoId === photo.id;
                return (
                  <div
                    key={photo.id}
                    className={`flex gap-3.5 p-3.5 rounded-lg bg-[#24140D] border transition-colors ${
                      isFocused ? 'border-[#D6A84B]' : 'border-[#D6A84B]/18'
                    }`}
                  >
                    <div className="w-20 aspect-[3/4] shrink-0 rounded-sm overflow-hidden bg-[#382317] border border-[#D6A84B]/38 flex items-center justify-center">
                      {photo.src ? (
                        <img
                          src={photo.src}
                          alt={photo.caption}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <span className="font-display text-xl text-[#F4D58A] tabular-nums">
                          {String(photo.slot).padStart(2, '0')}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#F4D58A] tabular-nums">
                          Frame {String(photo.slot).padStart(2, '0')}
                        </span>
                        <select
                          aria-label={`Orientation for frame ${photo.slot}`}
                          value={photo.aspectHint}
                          onChange={(e) =>
                            onUpdatePhoto(photo.id, {
                              aspectHint: e.target.value as 'portrait' | 'landscape',
                            })
                          }
                          className="bg-[#382317] text-[11px] text-[#FFF1D6] border border-[#D6A84B]/25 rounded px-1.5 py-0.5 focus:outline-none focus:border-[#D6A84B]"
                        >
                          <option value="landscape">Landscape</option>
                          <option value="portrait">Portrait</option>
                        </select>
                      </div>

                      <input
                        type="text"
                        value={photo.caption}
                        aria-label={`Caption for frame ${photo.slot}`}
                        onChange={(e) => onUpdatePhoto(photo.id, { caption: e.target.value })}
                        placeholder="Add a short memory caption..."
                        className="w-full px-2.5 py-1.5 text-xs bg-[#21130E] text-[#FFF1D6] border border-[#D6A84B]/20 rounded focus:outline-none focus:border-[#D6A84B]"
                      />

                      <div className="flex items-center gap-2 mt-auto">
                        <button
                          type="button"
                          onClick={() => triggerUpload(photo.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium bg-[#D6A84B] text-[#21130E] rounded hover:bg-[#F4D58A] transition-colors cursor-pointer"
                        >
                          <ImagePlus className="w-3 h-3" />
                          <span>{photo.src ? 'Replace' : 'Upload Photo'}</span>
                        </button>
                        {isDataUrl && (
                          <button
                            type="button"
                            onClick={() => onClearPhoto(photo.id)}
                            aria-label={`Remove uploaded photo ${photo.slot}`}
                            className="inline-flex items-center justify-center p-1.5 text-[#F4D58A] border border-[#B87525]/45 rounded hover:bg-[#593820]/70 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-[#CEBC9E]">
                Separate paragraphs with a blank line. Changes apply immediately to the secret letter
                scene and are stored locally in your browser.
              </p>
              <textarea
                rows={12}
                value={letterDraft}
                onChange={(e) => setLetterDraft(e.target.value)}
                aria-label="Edit secret letter text"
                className="w-full p-4 rounded-lg bg-[#21130E] border border-[#D6A84B]/28 text-[#FFF1D6] font-display italic text-xl leading-relaxed focus:outline-none focus:border-[#D6A84B] luxury-scroll"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveLetter}
                  className="px-6 py-2.5 text-xs font-semibold bg-[#D6A84B] text-[#21130E] rounded-md hover:bg-[#F4D58A] transition-colors cursor-pointer"
                >
                  Save Letter
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
