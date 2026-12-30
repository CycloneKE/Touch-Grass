/**
 * The home page picture: a question on the TV, the same question on one phone and the points on
 * another. These are screenshots of a real game, so take new ones when those screens change a lot.
 * Players must not meet a question outside a game: take the one shown here out of its deck.
 */
export function HeroScreens({ className = '' }: { className?: string }) {
  return (
    <div className={`relative aspect-[16/12.2] ${className}`}>
      <div className="device-tv absolute inset-x-0 top-0">
        <img
          src="/game/hero/tv.webp"
          alt="A TV showing the question: Otieno and Atieno are Luo names. When was the child born?"
          width={1440}
          height={810}
          fetchPriority="high"
          className="block w-full h-auto rounded-xl"
        />
      </div>
      <Phone
        src="/game/hero/phone-question.webp"
        alt="A phone showing the same question with four answers to tap"
        className="left-[3%] -rotate-6"
      />
      <Phone
        src="/game/hero/phone-score.webp"
        alt="Another phone showing a right answer worth 169 points"
        className="right-[1%] rotate-6"
      />
    </div>
  );
}

function Phone({ src, alt, className }: { src: string; alt: string; className: string }) {
  return (
    <div className={`device-phone absolute bottom-0 w-[19.5%] ${className}`}>
      <img src={src} alt={alt} width={390} height={844} className="block w-full h-auto rounded-[inherit]" />
    </div>
  );
}
