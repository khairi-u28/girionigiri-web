/* eslint-disable @next/next/no-img-element -- small SVG files, nothing for next/image to optimise */

interface HeroProps {
  title: string;
  text: string;
  pose: "membawa" | "istirahat" | "kaget";
  hurried?: boolean;
}

export function Hero({ title, text, pose, hurried = false }: HeroProps) {
  return (
    <section className="hero">
      <div className="wrap">
        <div className="bubble">
          <h1>{title}</h1>
          <p>{text}</p>
        </div>
        <div className="runner">
          <img src={`/brand/mepep-${pose}.svg`} alt="" width={1370} height={1030} />
        </div>
        {hurried && (
          <span className="sfx" aria-hidden="true">
            ギリギリ
          </span>
        )}
      </div>
    </section>
  );
}
