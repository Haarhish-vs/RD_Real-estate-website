import { MapPin, Navigation } from "lucide-react";

import { momithaProject } from "@/features/projects/momitha-data";

export function ProjectLocation() {
  const { name, location, coordinates, mapEmbedUrl } = momithaProject;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${coordinates.latitude},${coordinates.longitude}`;

  return (
    <section aria-labelledby="location-title" className="cms-home-section location-section" id="location">
      <div className="cms-home-section-inner">
        <p className="eyebrow">PROJECT LOCATION</p>
        <h2 id="location-title">Find {name}</h2>
        <div className="location-layout">
          <div className="location-map">
            <iframe
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              src={mapEmbedUrl}
              title={`Satellite map showing the ${name} project location`}
            />
          </div>
          <div className="location-panel">
            <MapPin aria-hidden="true" className="location-pin" size={28} />
            <h3>{name}</h3>
            <p>{location}</p>
            <dl>
              <div>
                <dt>Latitude</dt>
                <dd>{coordinates.latitude.toFixed(6)}° N</dd>
              </div>
              <div>
                <dt>Longitude</dt>
                <dd>{coordinates.longitude.toFixed(6)}° E</dd>
              </div>
            </dl>
            <a className="button button-gold" href={directionsUrl} rel="noopener noreferrer" target="_blank">
              Get Directions <Navigation aria-hidden="true" size={15} />
              <span className="sr-only"> (opens Google Maps in a new tab)</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
