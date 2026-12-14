import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import Seo from "../components/Seo";
import ProductCard from "../components/ProductCard";
import { EDUCATION, SOCIETY } from "../lib/products";
import "./SolutionPage.css";

export default function SolutionsOverviewPage() {
  return (
    <Layout>
      <Seo
        title="Our Products: SocietySphere & EducationSphere | Vedansh Software Services"
        description="Compare Vedansh Software Services' two products: SocietySphere, society management software for housing societies, and EducationSphere, education management software for schools and coaching institutes."
        canonicalPath="/solutions"
      />

      <section className="section" style={{ paddingTop: "var(--space-9)" }}>
        <div className="container">
          <div className="section-head" style={{ margin: "0 auto var(--space-7)", textAlign: "center", maxWidth: "720px" }}>
            <span className="eyebrow">Our Products</span>
            <h1>Two Focused Products, Built for Real Operations</h1>
            <p className="text-muted" style={{ marginTop: "var(--space-4)" }}>
              We build practical software for two specific audiences: SocietySphere for residential housing
              societies and EducationSphere for educational institutions. Explore each product below.
            </p>
          </div>
          <div className="grid grid-2">
            <ProductCard
              product="society"
              audience="Housing societies, co-operative housing societies, apartment associations, and residential communities."
              bullets={[
                "Manage residents, flats, and owner records",
                "Maintenance billing and payment tracking",
                "Complaints, notices, and society administration",
                "Role-based access and administrative dashboards",
              ]}
              page="solutions_overview"
            />
            <ProductCard
              product="education"
              audience="Coaching centres, tuition classes, schools, colleges, and training institutes."
              bullets={[
                "Manage students, admissions, and fees",
                "Attendance, batches, and academic administration",
                "Staff and timetable management",
                "Parent/student communication and reporting",
              ]}
              page="solutions_overview"
            />
          </div>

          <div className="solutions-explore-cta">
            <p className="text-muted">Want to see it in action first?</p>
            <div className="solutions-explore-links">
              <Link to={SOCIETY.demoPath} className="btn btn-ghost btn-sm">Explore the {SOCIETY.name} Demo &rarr;</Link>
              <Link to={EDUCATION.demoPath} className="btn btn-ghost btn-sm">Explore the {EDUCATION.name} Demo &rarr;</Link>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
