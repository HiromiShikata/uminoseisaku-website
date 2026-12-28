import type { ReactNode } from "react";

type BlogPostCardProps = {
  date: string;
  title: string;
  children: ReactNode;
};

export const BlogPostCard = ({ date, title, children }: BlogPostCardProps) => {
  return (
    <article
      style={{
        padding: "2rem",
        backgroundColor: "#fff",
        borderRadius: "12px",
        boxShadow: "0 2px 20px rgba(0,0,0,0.06)",
        borderLeft: "4px solid #a0c4ff",
      }}
    >
      <time
        dateTime={date}
        style={{
          color: "#a0c4ff",
          fontSize: "0.85rem",
          letterSpacing: "0.05em",
          display: "block",
          marginBottom: "0.5rem",
        }}
      >
        {date}
      </time>
      <h3
        style={{
          fontSize: "1.3rem",
          fontWeight: 700,
          color: "#1a1a2e",
          marginBottom: "1rem",
        }}
      >
        {title}
      </h3>
      <div
        style={{
          color: "#555",
          lineHeight: 1.8,
          fontSize: "0.95rem",
        }}
      >
        {children}
      </div>
    </article>
  );
};
