type SupportPlan = {
  title: string;
  description: string;
  steps: string[];
  notes: string | null;
};

type SupportSectionProps = {
  sectionTitle: string;
  plans: SupportPlan[];
};

export const SupportSection = ({
  sectionTitle,
  plans,
}: SupportSectionProps) => {
  return (
    <section
      id="support"
      style={{
        padding: "6rem 2rem",
        backgroundColor: "#f8f9fa",
      }}
    >
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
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
            display: "flex",
            flexDirection: "column",
            gap: "3rem",
          }}
        >
          {plans.map((plan) => (
            <div
              key={plan.title}
              style={{
                padding: "2.5rem",
                backgroundColor: "#fff",
                borderRadius: "12px",
                boxShadow: "0 2px 20px rgba(0,0,0,0.06)",
                borderTop: "3px solid #a0c4ff",
              }}
            >
              <h3
                style={{
                  fontSize: "1.4rem",
                  fontWeight: 700,
                  color: "#1a1a2e",
                  marginBottom: "1rem",
                }}
              >
                {plan.title}
              </h3>
              <p
                style={{
                  color: "#555",
                  lineHeight: 1.7,
                  fontSize: "0.95rem",
                  marginBottom: "1.5rem",
                }}
              >
                {plan.description}
              </p>
              <ol
                style={{
                  paddingLeft: "1.5rem",
                  color: "#555",
                  lineHeight: 2,
                  fontSize: "0.95rem",
                  marginBottom: plan.notes ? "1rem" : "2rem",
                }}
              >
                {plan.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              {plan.notes && (
                <p
                  style={{
                    color: "#777",
                    fontSize: "0.85rem",
                    lineHeight: 1.6,
                    marginBottom: "2rem",
                    fontStyle: "italic",
                  }}
                >
                  {plan.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
