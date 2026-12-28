type AboutFeature = {
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
};

type AboutSectionProps = {
  sectionTitle: string;
  features: AboutFeature[];
};

export const AboutSection = ({ sectionTitle, features }: AboutSectionProps) => {
  return (
    <section
      id="about"
      style={{
        padding: "6rem 2rem",
        backgroundColor: "#f8f9fa",
      }}
    >
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <h2
          style={{
            textAlign: "center",
            fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
            fontWeight: 700,
            color: "#1a1a2e",
            marginBottom: "4rem",
            letterSpacing: "-0.01em",
          }}
        >
          {sectionTitle}
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "2.5rem",
          }}
        >
          {features.map((feature) => (
            <div
              key={feature.title}
              style={{
                backgroundColor: "#fff",
                borderRadius: "12px",
                boxShadow: "0 2px 20px rgba(0,0,0,0.06)",
                borderTop: "3px solid #a0c4ff",
                overflow: "hidden",
              }}
            >
              <img
                src={feature.imageSrc}
                alt={feature.imageAlt}
                style={{
                  width: "100%",
                  height: "200px",
                  objectFit: "cover",
                  display: "block",
                }}
              />
              <div style={{ padding: "2rem" }}>
                <h3
                  style={{
                    fontSize: "1.3rem",
                    fontWeight: 700,
                    color: "#1a1a2e",
                    marginBottom: "1rem",
                  }}
                >
                  {feature.title}
                </h3>
                <p
                  style={{
                    color: "#555",
                    lineHeight: 1.7,
                    fontSize: "0.95rem",
                  }}
                >
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
