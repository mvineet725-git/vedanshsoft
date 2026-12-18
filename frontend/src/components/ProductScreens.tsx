import Icon from "./Icon";
import { PRODUCT_SCREENS } from "../data/productScreens";
import { PRODUCTS, type ProductKey } from "../lib/products";
import { track } from "../lib/analytics";
import "./ProductScreens.css";

/** Real product screens (demo data) and links to the walkthrough videos. */
export default function ProductScreens({ product }: { product: ProductKey }) {
  const brand = PRODUCTS[product];
  const content = PRODUCT_SCREENS[product];
  const folder = `/screens/${brand.name.toLowerCase()}`;

  return (
    <section className="section product-screens" id="screens">
      <div className="container">
        <div className="section-head product-screens-head">
          <span className="eyebrow">Product Screens</span>
          <h2>See {brand.name} in Action</h2>
          <p className="text-muted">
            Real screens from {brand.name}, shown with {content.demoData}. No customer data is shown. Select a
            screen to see it full size.
          </p>
        </div>

        <div className="product-screens-grid">
          {content.screens.map((screen) => (
            <figure className="product-screen" key={screen.file}>
              <a
                href={`${folder}/${screen.file}.webp`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${screen.title}: open full size (opens in a new tab)`}
                onClick={() => track("product_screen_open", { product, screen: screen.file })}
              >
                <img
                  src={`${folder}/${screen.file}-thumb.webp`}
                  width={content.thumbSize.width}
                  height={content.thumbSize.height}
                  loading="lazy"
                  decoding="async"
                  alt={`${screen.title} screen in ${brand.name}, with demo data`}
                />
              </a>
              <figcaption>
                <strong>{screen.title}</strong>
                <span className="text-muted">{screen.caption}</span>
              </figcaption>
            </figure>
          ))}
        </div>

        {content.videos.length > 0 && (
          <div className="product-screens-videos">
            <p className="product-screens-videos-title">
              <Icon name="youtube" size={20} /> Watch {brand.name} on YouTube
            </p>
            <ul>
              {content.videos.map((video) => (
                <li key={video.url}>
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    lang={video.lang}
                    className="btn btn-secondary btn-sm"
                    onClick={() => track("demo_video_click", { product, video: video.url })}
                  >
                    {video.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
