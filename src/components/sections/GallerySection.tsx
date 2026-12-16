import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { GalleryImage } from '@/src/types/union';
import { sanitizeUrl } from '@/src/lib/validation';

export function GallerySection({ images }: { images: GalleryImage[] }) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + images.length) % images.length
        );
      }
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % images.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, images.length]);

  return (
    <section id="gallery" className="w-full px-4 py-16 sm:px-6 lg:px-8 xl:px-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="beam-divider beam-delay-3 mb-10 flex flex-col gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <p className="font-mono-tabular text-xs sm:text-sm font-medium tracking-wide text-[#51C4E5]">
            04 · Visual Archive
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Photo <span className="text-saath-gradient">Gallery</span>
          </h2>
        </div>

      </motion.div>

      {images.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-sm text-[#A9B1BC]">
          Upload event photos in Admin Dashboard → Gallery to showcase them here.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, idx) => {
            const safeImg = sanitizeUrl(img.imageUrl);
            return (
              <motion.button
                key={img.id}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(idx * 0.04, 0.2),
                  ease: [0.16, 1, 0.3, 1],
                }}
                onClick={() => setLightboxIdx(idx)}
                className="group relative w-full text-left overflow-hidden rounded-2xl border border-white/10 bg-[#0C1B36] hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#51C4E5] transition-colors duration-200 aspect-[4/3]"
              >
                {safeImg ? (
                  <img
                    src={safeImg}
                    alt={`${img.title} — ${img.category} | ZAAD Students Union`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center text-xs text-[#A9B1BC]">
                    Image Unavailable
                  </div>
                )}
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#071124]/90 via-[#071124]/35 to-transparent p-5 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-[#51C4E5]">{img.category}</p>
                      <h3 className="text-base font-bold text-white">{img.title}</h3>
                    </div>
                    <Maximize2 className="h-4 w-4 text-white shrink-0" />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Full-Screen Lightbox */}
      <AnimatePresence>
        {lightboxIdx !== null && images[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#071124]/95 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close preview"
              className="absolute top-5 right-5 rounded-full bg-white/10 p-2.5 text-white hover:bg-[#327DBB] transition"
            >
              <X className="h-5 w-5" />
            </button>

            {images.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + images.length) % images.length)
                }
                aria-label="Previous image"
                className="absolute left-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-[#327DBB] transition"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <motion.div
              key={images[lightboxIdx].id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="max-h-[85vh] max-w-4xl text-center"
            >
              <img
                src={sanitizeUrl(images[lightboxIdx].imageUrl)}
                alt={images[lightboxIdx].title}
                referrerPolicy="no-referrer"
                className="mx-auto max-h-[74vh] rounded-2xl object-contain shadow-2xl"
              />
              <p className="mt-3 text-base font-bold text-white">
                {images[lightboxIdx].title}
              </p>
              <p className="text-xs text-[#BDBDBD]">
                {images[lightboxIdx].category}
                {images[lightboxIdx].caption ? ` · ${images[lightboxIdx].caption}` : ''}
              </p>
            </motion.div>

            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % images.length)}
                aria-label="Next image"
                className="absolute right-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-[#327DBB] transition"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
