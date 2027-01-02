export type AuthorBylineProps = {
  name: string;
  title: string;
  href?: string;
};

export function AuthorByline({ name, title, href }: AuthorBylineProps) {
  return (
    <p className="article-byline">
      {href ? <a href={href}>{name}</a> : <span>{name}</span>}
      <span className="article-byline-title">{title}</span>
    </p>
  );
}
