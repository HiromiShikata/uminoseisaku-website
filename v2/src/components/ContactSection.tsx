type ContactSectionProps = {
  sectionTitle: string;
  email: string;
  description: string;
  offices: { name: string; location: string }[];
  googleMapsEmbedUrl: string;
};

export const ContactSection = ({
  sectionTitle,
  email,
  description,
  offices,
  googleMapsEmbedUrl,
}: ContactSectionProps) => {
  return (
    <section
      id="contact"
      style={{
        padding: "6rem 2rem",
        backgroundColor: "#1a1a2e",
        color: "#fff",
      }}
    >
      <style>{`
        .contact-email-link {
          display: inline-block;
          padding: 0.9rem 2.5rem;
          background-color: #a0c4ff;
          color: #1a1a2e;
          text-decoration: none;
          border-radius: 8px;
          font-weight: 700;
          font-size: 1rem;
          margin-bottom: 3rem;
          transition: opacity 0.2s;
        }
        .contact-email-link:hover {
          opacity: 0.85;
        }
      `}</style>
      <div style={{ maxWidth: "800px", margin: "0 auto", textAlign: "center" }}>
        <h2
          style={{
            fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
            fontWeight: 700,
            marginBottom: "1.5rem",
            letterSpacing: "-0.01em",
          }}
        >
          {sectionTitle}
        </h2>
        <p
          style={{
            color: "rgba(255,255,255,0.7)",
            lineHeight: 1.7,
            marginBottom: "2rem",
            fontSize: "1rem",
          }}
        >
          {description}
        </p>
        <a href={`mailto:${email}`} className="contact-email-link">
          {email}
        </a>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "3rem",
            flexWrap: "wrap",
            marginTop: "1rem",
            marginBottom: "3rem",
          }}
        >
          {offices.map((office) => (
            <div key={office.name}>
              <div
                style={{
                  color: "#a0c4ff",
                  fontSize: "0.8rem",
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  marginBottom: "0.25rem",
                }}
              >
                {office.name}
              </div>
              <div
                style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.9rem" }}
              >
                {office.location}
              </div>
            </div>
          ))}
        </div>
        <iframe
          src={googleMapsEmbedUrl}
          title="Head office location map"
          width="100%"
          height="300"
          style={{ border: 0, borderRadius: "8px" }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </section>
  );
};
