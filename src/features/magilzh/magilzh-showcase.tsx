import { HouseSlider } from "@/features/magilzh/house-slider";
import { getPublicMagilzhContent } from "@/lib/magilzh/houses";

import "./magilzh.css";

export async function MagilzhShowcase() {
  const { section, houses } = await getPublicMagilzhContent();
  return (
    <section aria-labelledby="magilzh-title" className="cms-home-section" id="magilzh">
      <div className="cms-home-section-inner">
        <p className="eyebrow">OUR HOUSES</p>
        <h2 id="magilzh-title">{section.title}</h2>
        {section.intro ? <p className="magilzh-text">{section.intro}</p> : null}
        {houses.length ? null : <p className="magilzh-text">Houses coming soon.</p>}
        <div className="magilzh-grid">
          {houses.map((house) => (
            <article className="magilzh-card" key={house.id}>
              <HouseSlider images={house.images} name={house.name} />
              <h3>{house.name}</h3>
              {house.description ? <p className="magilzh-text">{house.description}</p> : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
