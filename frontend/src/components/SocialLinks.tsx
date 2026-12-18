import Icon from "./Icon";
import { SOCIETYSPHERE_SOCIAL_LINKS } from "../lib/constants";
import { track } from "../lib/analytics";
import "./SocialLinks.css";

/** "Follow SocietySphere": links to SocietySphere's official social accounts. */
export default function SocialLinks({ variant, page }: { variant: "footer" | "contact"; page: string }) {
  return (
    <div className={`social-links social-links-${variant}`}>
      <p className="social-links-heading">Follow SocietySphere</p>
      <ul>
        {SOCIETYSPHERE_SOCIAL_LINKS.map((link) => (
          <li key={link.network}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer me"
              aria-label={`SocietySphere on ${link.label} (opens in a new tab)`}
              className={`social-link social-${link.network}`}
              onClick={() => track("social_click", { product: "society", network: link.network, page })}
            >
              <Icon name={link.network} size={20} />
              {variant === "contact" && <span>{link.label}</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
