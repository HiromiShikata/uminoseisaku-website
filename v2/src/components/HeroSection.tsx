import { useEffect, useState } from "react";

type HeroSlide = {
  imagePath: string;
  title: string;
  description: string;
};

type HeroSectionProps = {
  subtitle: string;
  slides: HeroSlide[];
};

export const HeroSection = ({ subtitle, slides }: HeroSectionProps) => {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setActiveSlideIndex((current) => (current + 1) % slides.length);
    }, 5000);
    return () => clearInterval(intervalId);
  }, [slides.length]);

  const activeSlide = slides[activeSlideIndex];

  return (
    <>
      <style>{`
        .hero-section {
          position: relative;
          min-height: 100vh;
          overflow: hidden;
        }
        .hero-slide {
          position: absolute;
          inset: 0;
          opacity: 0;
          transition: opacity 0.8s ease-in-out;
        }
        .hero-slide--active {
          opacity: 1;
        }
        .hero-slide__image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .hero-slide__overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
        }
        .hero-content {
          position: relative;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          padding: 2rem;
          text-align: center;
        }
        .hero-content__subtitle {
          color: #a0c4ff;
          font-size: 0.9rem;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          margin-bottom: 1rem;
        }
        .hero-content__title {
          color: #fff;
          font-size: clamp(2.5rem, 6vw, 5rem);
          font-weight: 800;
          line-height: 1.1;
          margin-bottom: 1.5rem;
          letter-spacing: -0.02em;
        }
        .hero-content__description {
          color: rgba(255, 255, 255, 0.7);
          font-size: 1.1rem;
          line-height: 1.8;
          max-width: 600px;
          margin: 0 auto 2rem;
        }
        .hero-indicators {
          display: flex;
          gap: 0.5rem;
        }
        .hero-indicator {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.7);
          background: transparent;
          cursor: pointer;
          padding: 0;
          transition: background 0.3s;
        }
        .hero-indicator--active {
          background: #fff;
        }
      `}</style>
      <section id="home" className="hero-section">
        {slides.map((slide, index) => (
          <div
            key={slide.imagePath}
            className={`hero-slide${index === activeSlideIndex ? " hero-slide--active" : ""}`}
          >
            <img src={slide.imagePath} alt="" className="hero-slide__image" />
            <div className="hero-slide__overlay" />
          </div>
        ))}
        <div className="hero-content">
          <p className="hero-content__subtitle">{subtitle}</p>
          <h1 className="hero-content__title">{activeSlide.title}</h1>
          <p className="hero-content__description">{activeSlide.description}</p>
          <div
            className="hero-indicators"
            role="tablist"
            aria-label="Slide indicators"
          >
            {slides.map((slide, index) => (
              <button
                key={slide.imagePath}
                role="tab"
                aria-selected={index === activeSlideIndex}
                aria-label={`Slide ${index + 1}`}
                className={`hero-indicator${index === activeSlideIndex ? " hero-indicator--active" : ""}`}
                onClick={() => setActiveSlideIndex(index)}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
