import { ArrowLeft, Camera, ExternalLink } from 'lucide-react';
import { BrandLogo } from '../components/BrandMark';
import { CountyLandmarkMedia } from '../components/art/CountyLandmarkMedia';
import { PLACE_PHOTOS_LIST } from '../shared/placePhotos';

interface PhotoCreditsViewProps {
  onExitHome: () => void;
  onOpenLegal: (doc: 'privacy' | 'terms') => void;
}

export function PhotoCreditsView({ onExitHome, onOpenLegal }: PhotoCreditsViewProps) {
  return (
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex flex-col">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4 px-6 py-5 border-b border-[#f6f2ea]/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitHome}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/10 text-xs font-medium text-[#a89f91] hover:text-[#f6f2ea] flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </button>
          <BrandLogo size="sm" />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="px-3 py-2 rounded-lg font-semibold text-[#a89f91] hover:text-[#f6f2ea] whitespace-nowrap"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="px-3 py-2 rounded-lg font-semibold text-[#a89f91] hover:text-[#f6f2ea] whitespace-nowrap"
          >
            Terms of Use
          </button>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-6 py-10 space-y-8 flex-1">
        <section className="space-y-2.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#e09f3e]">
            <Camera className="w-4 h-4" />
            <span>Wikimedia Commons · Open Attribution</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display">Photo Credits</h1>
          <p className="text-sm text-[#a89f91] leading-relaxed">
            The Know Your Counties round shows real Kenyan and East African place photographs alongside our
            original East African illustrations. All photos are shared under their Creative Commons
            licences, with full attribution and source links listed below.
          </p>
        </section>

        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PLACE_PHOTOS_LIST.map((photo) => (
            <article
              key={photo.id}
              className="rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 p-4 flex flex-col gap-3"
            >
              <CountyLandmarkMedia
                landmarkId={photo.id}
                alt={photo.alt}
                showCaption={false}
                className="w-full"
              />

              <div className="space-y-1.5 flex-1">
                <h2 className="text-base font-bold font-display text-[#f6f2ea]">
                  {photo.placeName}
                </h2>
                <p className="text-xs text-[#a89f91]">
                  Creator: <span className="text-[#f6f2ea] font-medium">{photo.creator}</span>
                </p>
              </div>

              <div className="pt-2 border-t border-[#f6f2ea]/10 flex items-center justify-between gap-3 text-xs">
                <a
                  href={photo.licenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#e09f3e] hover:underline font-semibold inline-flex items-center gap-1"
                >
                  {photo.licence}
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={photo.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#a89f91] hover:text-[#f6f2ea] hover:underline inline-flex items-center gap-1"
                >
                  Wikimedia source
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
