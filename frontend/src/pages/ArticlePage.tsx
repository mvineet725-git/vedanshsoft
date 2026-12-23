import { Link, Navigate, useParams } from "react-router-dom";
import Layout from "../components/Layout";
import Seo from "../components/Seo";
import { ARTICLES } from "../data/articles/content";
import { EDUCATION, SOCIETY, demoCtaLabel } from "../lib/products";
import { articleMeta } from "../lib/pageMeta";
import { COMPANY_NAME } from "../lib/constants";
import "./ArticlePage.css";

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const article = ARTICLES.find((a) => a.slug === slug);

  if (!article) {
    return <Navigate to="/articles" replace />;
  }

  const related = ARTICLES.filter((a) => article.relatedSlugs.includes(a.slug));
  // Point readers to the product the article is about; implementation guides get both.
  const product =
    article.category === "Society Management" ? SOCIETY : article.category === "Education Management" ? EDUCATION : undefined;

  return (
    <Layout>
      <Seo
        {...articleMeta(article)}
        canonicalPath={`/articles/${article.slug}`}
      />
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.title,
          description: article.metaDescription,
          datePublished: article.publishedDate,
          author: { "@type": "Organization", name: COMPANY_NAME },
        })}
      </script>

      <section className="article-hero">
        <div className="container">
          <Link to="/articles" className="btn btn-ghost btn-sm" style={{ marginBottom: "var(--space-4)", paddingInline: 0 }}>
            &larr; Back to Articles
          </Link>
          <span className="eyebrow">{article.category}</span>
          <h1 style={{ marginTop: "var(--space-3)" }}>{article.title}</h1>
          <div className="article-meta" style={{ marginTop: "var(--space-4)" }}>
            <span>{new Date(article.publishedDate).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}</span>
            <span>&middot;</span>
            <span>{article.readingTimeMinutes} min read</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="article-body">
            {article.sections.map((section) => (
              <div className="article-section" key={section.heading}>
                <h2>{section.heading}</h2>
                {section.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {section.list && (
                  <ul>
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

            <div className="article-cta-box">
              <h2 className="h4">Have a specific question about your organization?</h2>
              <p className="text-muted" style={{ marginTop: "var(--space-2)", marginBottom: "var(--space-5)" }}>
                {product
                  ? `See how ${product.name} handles this, or reach out directly — we're happy to discuss your specific situation.`
                  : "Explore our products or reach out directly — we're happy to discuss your specific situation."}
              </p>
              <div style={{ display: "flex", justifyContent: "center", gap: "var(--space-3)", flexWrap: "wrap" }}>
                <Link to={product ? product.path : "/solutions"} className="btn btn-secondary">
                  {product ? `Explore ${product.name}` : "Explore Our Products"}
                </Link>
                <Link to={product ? product.demoEnquiryPath : "/contact"} className="btn btn-primary">
                  {product ? demoCtaLabel(product) : "Contact Us"}
                </Link>
              </div>
            </div>

            {related.length > 0 && (
              <div className="article-related">
                <h2 style={{ fontSize: "var(--fs-lg)" }}>Related Articles</h2>
                <div className="article-related-list">
                  {related.map((r) => (
                    <Link to={`/articles/${r.slug}`} key={r.slug}>{r.title} &rarr;</Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}
