import { Link } from "react-router-dom";
import { APPROVED_TESTIMONIALS, EXPLORE_SCENARIOS } from "../data/testimonials";
import { PRODUCTS } from "../lib/products";
import "./TestimonialsOrExplore.css";

export default function TestimonialsOrExplore() {
  if (APPROVED_TESTIMONIALS.length > 0) {
    return (
      <div className="grid grid-3">
        {APPROVED_TESTIMONIALS.filter((t) => t.approved).map((t) => (
          <div className="card testimonial-card" key={`${t.customerName}-${t.organizationName}`}>
            <p className="testimonial-quote">&ldquo;{t.quote}&rdquo;</p>
            <div className="testimonial-attribution">
              <strong>{t.customerName}</strong>
              <span className="text-muted">{t.organizationName}, {t.city}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-2">
        {EXPLORE_SCENARIOS.map((scenario) => (
          <Link to={scenario.demoLink} className="card card-hover explore-scenario-card" key={scenario.title}>
            <img
              src={scenario.screen.src}
              width={scenario.screen.width}
              height={scenario.screen.height}
              alt={scenario.screen.alt}
              className="explore-scenario-screen"
              loading="lazy"
              decoding="async"
            />
            <div className="explore-scenario-body">
              <span className={`explore-scenario-product tone-${scenario.product}`}>{PRODUCTS[scenario.product].name}</span>
              <h3 className="h4">{scenario.title}</h3>
              <p className="text-muted">{scenario.description}</p>
              <span className="explore-scenario-link">Explore This Walkthrough &rarr;</span>
            </div>
          </Link>
        ))}
      </div>
      <p className="text-muted explore-scenario-note">
        The pictures are real product screens, shown with demo data. No customer data is shown.
      </p>
    </>
  );
}
