export type PressContactProps = {
  heading: string;
  organization: string;
  email: string;
};

export function PressContact({
  heading,
  organization,
  email,
}: PressContactProps) {
  return (
    <section className="press-contact">
      <h2>{heading}</h2>
      <p>{organization}</p>
      <p>
        <a href={`mailto:${email}`}>{email}</a>
      </p>
    </section>
  );
}
