type PricingPlan = {
  name: string;
  price: string;
  description: string;
  features: string[];
  highlighted: boolean;
};

type PricingSectionProps = {
  sectionTitle: string;
  plans: PricingPlan[];
};

export const PricingSection = ({
  sectionTitle,
  plans,
}: PricingSectionProps) => {
  return (
    <section
      id="pricing"
      style={{
        padding: "6rem 2rem",
        backgroundColor: "#fff",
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
            gap: "2rem",
          }}
        >
          {plans.map((plan) => (
            <div
              key={plan.name}
              style={{
                padding: "2.5rem",
                backgroundColor: plan.highlighted ? "#1a1a2e" : "#f8f9fa",
                borderRadius: "16px",
                color: plan.highlighted ? "#fff" : "#1a1a2e",
                boxShadow: plan.highlighted
                  ? "0 8px 40px rgba(26,26,46,0.25)"
                  : "0 2px 20px rgba(0,0,0,0.06)",
                transform: plan.highlighted ? "scale(1.02)" : "none",
              }}
            >
              <h3
                style={{
                  fontSize: "1.2rem",
                  fontWeight: 700,
                  marginBottom: "0.5rem",
                }}
              >
                {plan.name}
              </h3>
              <div
                style={{
                  fontSize: "1.8rem",
                  fontWeight: 800,
                  marginBottom: "1rem",
                  color: plan.highlighted ? "#a0c4ff" : "#1a1a2e",
                }}
              >
                {plan.price}
              </div>
              <p
                style={{
                  fontSize: "0.9rem",
                  lineHeight: 1.7,
                  opacity: 0.8,
                  marginBottom: "1.5rem",
                }}
              >
                {plan.description}
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    style={{
                      padding: "0.4rem 0",
                      fontSize: "0.9rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      opacity: 0.85,
                    }}
                  >
                    <span style={{ color: "#a0c4ff" }}>✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
