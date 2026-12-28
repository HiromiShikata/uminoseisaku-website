import type { ReactNode } from "react";

type BlogSectionProps = {
  sectionTitle: string;
  children: ReactNode;
};

export const BlogSection = ({ sectionTitle, children }: BlogSectionProps) => {
  return (
    <section
      id="blog"
      style={{
        padding: "6rem 2rem",
        backgroundColor: "#f8f9fa",
      }}
    >
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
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
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          {children}
        </div>
      </div>
    </section>
  );
};
