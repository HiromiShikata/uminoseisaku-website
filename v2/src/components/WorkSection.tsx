type WorkLogo = {
  src: string;
  alt: string;
};

type WorkSectionProps = {
  sectionTitle: string;
  subtitle: string;
  logos: WorkLogo[];
};

export const WorkSection = ({
  sectionTitle,
  subtitle,
  logos,
}: WorkSectionProps) => {
  return (
    <section
      id="work"
      style={{
        padding: "6rem 2rem",
        backgroundColor: "#fff",
      }}
    >
      <style>{`
        .work-logo-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
          gap: 2.5rem;
          align-items: center;
          justify-items: center;
        }
        .work-logo-img {
          max-width: 90px;
          max-height: 48px;
          width: auto;
          height: auto;
          object-fit: contain;
          filter: grayscale(100%);
          opacity: 0.55;
          transition: filter 0.2s, opacity 0.2s;
        }
        .work-logo-img:hover {
          filter: grayscale(0%);
          opacity: 1;
        }
      `}</style>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <h2
          style={{
            textAlign: "center",
            fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
            fontWeight: 700,
            color: "#1a1a2e",
            marginBottom: "1rem",
            letterSpacing: "-0.01em",
          }}
        >
          {sectionTitle}
        </h2>
        <p
          style={{
            textAlign: "center",
            color: "#555",
            fontSize: "1rem",
            lineHeight: 1.7,
            marginBottom: "4rem",
          }}
        >
          {subtitle}
        </p>
        <div className="work-logo-grid">
          {logos.map((logo) => (
            <img
              key={logo.src}
              src={logo.src}
              alt={logo.alt}
              className="work-logo-img"
              loading="lazy"
            />
          ))}
        </div>
      </div>
    </section>
  );
};
