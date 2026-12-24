import { ArrowLeft, ExternalLink } from '../components/icons';
import { BrandLogo } from '../components/BrandMark';
import { CountyLandmarkMedia } from '../components/art/CountyLandmarkMedia';
import { GAME_PHOTO_CREDITS, PICTURE_CREDITS } from '../shared/gamePhotos';
import { PLACE_PHOTOS_LIST } from '../shared/placePhotos';

interface PhotoCreditsViewProps {
  onExitHome: () => void;
  onOpenLegal: (doc: 'privacy' | 'terms') => void;
}

function CreditList({ photos }: { photos: typeof GAME_PHOTO_CREDITS }) {
  return (
    <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {photos.map(({ src, alt, credit }) => (
        <li key={src} className="rounded-xl bg-panel p-3 flex items-center gap-4">
          <img src={src} alt={alt} loading="lazy" className="w-20 h-20 shrink-0 object-contain" />
          <div className="min-w-0 text-sm space-y-0.5">
            <a
              href={credit.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold hover:underline break-words"
            >
              {credit.title}
            </a>
            <p className="text-muted">{credit.creator}</p>
            {credit.licenceUrl ? (
              <a
                href={credit.licenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent font-semibold hover:underline"
              >
                {credit.licence}
              </a>
            ) : (
              <p className="font-semibold">{credit.licence}</p>
            )}
            {credit.changes && <p className="text-muted">{credit.changes}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PhotoCreditsView({ onExitHome, onOpenLegal }: PhotoCreditsViewProps) {
  return (
    <div className="min-h-screen bg-ground text-fg flex flex-col">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4 px-6 py-5 border-b border-fg/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitHome}
            className="min-h-[42px] px-3.5 rounded-xl bg-panel text-xs font-medium text-muted hover:text-fg flex items-center gap-1.5 whitespace-nowrap"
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
            className="px-3 py-2 rounded-lg font-semibold text-muted hover:text-fg whitespace-nowrap"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="px-3 py-2 rounded-lg font-semibold text-muted hover:text-fg whitespace-nowrap"
          >
            Terms of Use
          </button>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-6 py-10 space-y-8 flex-1">
        <section className="space-y-2.5 max-w-3xl">
          <h1 className="text-3xl sm:text-4xl font-display">Photo Credits</h1>
          <p className="text-sm text-muted leading-relaxed">
            The pictures in this game are real photographs, shared by their owners under open licences.
            Thank you to everyone listed here.
          </p>
        </section>

        <h2 className="text-2xl font-display">Places in Kenya</h2>
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PLACE_PHOTOS_LIST.map((photo) => (
            <article
              key={photo.id}
              className="rounded-2xl bg-panel p-4 flex flex-col gap-3"
            >
              <CountyLandmarkMedia
                landmarkId={photo.id}
                alt={photo.alt}
                showCaption={false}
                className="w-full"
              />

              <div className="space-y-1.5 flex-1">
                <h2 className="text-base font-display text-fg">
                  {photo.placeName}
                </h2>
                <p className="text-xs text-muted">
                  Creator: <span className="text-fg font-medium">{photo.creator}</span>
                </p>
              </div>

              <div className="pt-2 border-t border-fg/10 flex items-center justify-between gap-3 text-xs">
                <a
                  href={photo.licenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline font-semibold inline-flex items-center gap-1"
                >
                  {photo.licence}
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={photo.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted hover:text-fg hover:underline inline-flex items-center gap-1"
                >
                  Wikimedia source
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </section>

        <section className="space-y-4">
          <div className="space-y-1 max-w-3xl">
            <h2 className="text-2xl font-display">Rounds and player animals</h2>
            <p className="text-sm text-muted leading-relaxed">
              We removed the background from each of these photos. Pictures based on a CC BY-SA photo
              are shared under that same licence.
            </p>
          </div>
          <CreditList photos={GAME_PHOTO_CREDITS} />
        </section>

        <section className="space-y-4">
          <div className="space-y-1 max-w-3xl">
            <h2 className="text-2xl font-display">Guess the Reference photos</h2>
            <p className="text-sm text-muted leading-relaxed">
              The photo hints in the cartoon and advert questions. Each one was cropped to fit.
            </p>
          </div>
          <CreditList photos={PICTURE_CREDITS} />
        </section>
      </main>
    </div>
  );
}
