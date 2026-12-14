import { Link } from "react-router-dom";
import Icon from "./Icon";
import ProductLogo from "./ProductLogo";
import { PRODUCTS, type ProductKey } from "../lib/products";
import { SOCIETY_SAMPLE_METRICS, EDUCATION_SAMPLE_METRICS } from "../data/siteContent";
import { track } from "../lib/analytics";
import "./ProductCard.css";

interface ProductCardProps {
  product: ProductKey;
  audience: string;
  bullets: string[];
  page: string;
}

/** Homepage / overview card introducing one product with its own visual identity. */
export default function ProductCard({ product, audience, bullets, page }: ProductCardProps) {
  const brand = PRODUCTS[product];
  const metrics = (product === "society" ? SOCIETY_SAMPLE_METRICS : EDUCATION_SAMPLE_METRICS).slice(0, 3);

  return (
    <article className={`product-card product-card-${product}`}>
      <div className="product-card-band">
        <ProductLogo product={product} variant="light" size={48} />
        <span className="product-card-category">{brand.category}</span>
        <div className="product-card-preview" aria-label={`${brand.name} sample dashboard (illustrative data)`}>
          {metrics.map((m) => (
            <div key={m.label} className="product-card-metric">
              <strong>{m.value}</strong>
              <span>{m.label}</span>
            </div>
          ))}
          <span className="product-card-sample">Sample data</span>
        </div>
      </div>
      <div className="product-card-body">
        <p className="product-card-tagline">{brand.tagline}</p>
        <p className="text-muted product-card-audience">
          <strong>For:</strong> {audience}
        </p>
        <ul className="product-card-bullets">
          {bullets.map((bullet) => (
            <li key={bullet}>
              <Icon name="check" size={18} />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
        <div className="product-card-ctas">
          <Link to={brand.path} className="btn btn-primary">
            Explore {brand.name}
          </Link>
          <Link
            to={brand.demoEnquiryPath}
            className="btn btn-secondary"
            onClick={() => track("demo_cta_click", { product, page })}
          >
            Request a Demo
          </Link>
        </div>
      </div>
    </article>
  );
}
