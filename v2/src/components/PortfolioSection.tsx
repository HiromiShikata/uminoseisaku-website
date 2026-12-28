type PortfolioItem = {
  title: string;
  techStack: string;
  description: string;
};

type PortfolioSectionProps = {
  sectionTitle: string;
  subtitle: string;
  items: PortfolioItem[];
};

export const PortfolioSection = ({
  sectionTitle,
  subtitle,
  items,
}: PortfolioSectionProps) => {
  return (
    <section
      id="portfolio"
      style={{
        padding: "6rem 2rem",
        backgroundColor: "#f8f9fa",
      }}
    >
      <style>{`
        .portfolio-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 2rem;
        }
        .portfolio-card {
          background: #fff;
          border-radius: 12px;
          box-shadow: 0 2px 20px rgba(0,0,0,0.06);
          border-top: 3px solid #a0c4ff;
          padding: 2rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .portfolio-title {
          font-size: 1.1rem;
          font-weight: 700;
          color: #1a1a2e;
          margin: 0;
        }
        .portfolio-tech-stack {
          font-size: 0.8rem;
          color: #4a6fa5;
          font-family: monospace;
          margin: 0;
          line-height: 1.5;
        }
        .portfolio-description {
          font-size: 0.95rem;
          color: #555;
          line-height: 1.7;
          margin: 0;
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
        <div className="portfolio-grid">
          {items.map((item) => (
            <div key={item.title} className="portfolio-card">
              <h3 className="portfolio-title">{item.title}</h3>
              <p className="portfolio-tech-stack">{item.techStack}</p>
              <p className="portfolio-description">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
