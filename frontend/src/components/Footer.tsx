import { Link } from "react-router-dom";
import Logo from "./Logo";
import SocialLinks from "./SocialLinks";
import {
  COMPANY_NAME,
  COMPANY_ADDRESS_FULL,
  COMPANY_ADDRESS_MAPS_QUERY,
  COMPANY_EMAIL,
  COMPANY_PHONE_DISPLAY,
  COMPANY_PHONE_TEL,
} from "../lib/constants";
import "./Footer.css";
import { EDUCATION, SOCIETY } from "../lib/products";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo variant="light" />
          <p className="footer-tagline">
            Makers of SocietySphere and EducationSphere: practical society management and education management software for Indian communities and institutions.
          </p>
          <SocialLinks variant="footer" page="footer" />
        </div>

        <div className="footer-col">
          <h2 className="footer-heading">Products</h2>
          <ul>
            <li><Link to={SOCIETY.path}>{SOCIETY.name} — Society Management</Link></li>
            <li><Link to={EDUCATION.path}>{EDUCATION.name} — Education Management</Link></li>
            <li><Link to="/solutions">Compare Both Products</Link></li>
            <li><Link to="/solutions/cooperative-housing-society-software">Cooperative Society Software</Link></li>
            <li><Link to="/solutions/school-management-software">School Management Software</Link></li>
            <li><Link to="/solutions/coaching-institute-management-software">Coaching Institute Software</Link></li>
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="footer-heading">Company</h2>
          <ul>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/industries">Industries We Serve</Link></li>
            <li><Link to="/pricing">Pricing</Link></li>
            <li><Link to="/how-we-work">How We Work</Link></li>
            <li><Link to="/resources">Resources</Link></li>
            <li><Link to="/articles">Articles</Link></li>
            <li><Link to="/faq">FAQs</Link></li>
            <li><Link to="/contact">Contact Us</Link></li>
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="footer-heading">Contact</h2>
          <ul>
            <li><a href={`tel:${COMPANY_PHONE_TEL}`}>{COMPANY_PHONE_DISPLAY}</a></li>
            <li><a href={`mailto:${COMPANY_EMAIL}`}>{COMPANY_EMAIL}</a></li>
            <li>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${COMPANY_ADDRESS_MAPS_QUERY}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {COMPANY_ADDRESS_FULL}
              </a>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="footer-heading">Legal</h2>
          <ul>
            <li><Link to="/privacy-policy">Privacy Policy</Link></li>
            <li><Link to="/terms-of-use">Terms of Use</Link></li>
          </ul>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>&copy; {year} {COMPANY_NAME}. All rights reserved.</p>
      </div>
    </footer>
  );
}
