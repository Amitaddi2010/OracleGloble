import React from 'react';
import amitPortraitUrl from '../assets/amit-portrait.webp';
import prachiPortraitUrl from '../assets/prachi-portrait.webp';
import { OracleLogo } from './OracleLogo';

export const AboutUs: React.FC = () => {
  return (
    <section className="editorial-section about-section" aria-labelledby="about-heading">
      <div className="section-head">
        <h2 id="about-heading" className="whisper-heading">
          About Us
        </h2>
        <p className="section-note">
          Independent creative direction, transparent provenance, and calm digital craft.
        </p>
      </div>

      {/* Row 1: Founder — Image left / Copy right */}
      <div className="about-grid">
        <figure className="about-portrait-frame">
          <img
            src={prachiPortraitUrl}
            alt="Portrait of Prachi Singh Shekhawat"
            className="about-portrait-img"
            width={864}
            height={1152}
            loading="lazy"
          />
          <figcaption className="about-caption">
            Prachi Singh Shekhawat — Oracle Globe
          </figcaption>
        </figure>

        <div className="about-copy">
          <div className="micro-label">Founder &amp; Creator</div>
          <h3 className="about-name">Prachi Singh Shekhawat</h3>
          <p className="about-bio">
            Oracle Globe began with a simple curiosity: when six distinct calendars and
            symbolic traditions look at the same birth date, where do their stories quietly
            echo one another — and where do they diverge?
          </p>
          <p className="about-bio">
            Designed as a serene, monochrome gallery floating on molten light, this project
            keeps every calculation inspectable, flags modern inventions and missing sources
            openly, and holds strict guardrails so it stays what it is meant to be: thoughtful
            fantasy entertainment and a moment of daily stillness.
          </p>

          <dl className="about-pillars">
            <div className="about-pillar-row">
              <dt>01</dt>
              <dd>
                <strong>Honest provenance</strong> — Primary citations are shown plainly;
                modern inventions and unverified entries are never disguised.
              </dd>
            </div>
            <div className="about-pillar-row">
              <dt>02</dt>
              <dd>
                <strong>Readable math</strong> — Every score opens into its exact weighted
                sum so agreement never hides behind mystique.
              </dd>
            </div>
            <div className="about-pillar-row">
              <dt>03</dt>
              <dd>
                <strong>Your choice</strong> — Use it as a guest and your details stay on your device.
                Create an account only if you want them saved online.
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Row 2: Designer & Developer — Asymmetric Copy left / Image right */}
      <div className="about-grid about-grid-reverse">
        <div className="about-copy">
          <div className="micro-label">Designed &amp; Developed by</div>
          <h3 className="about-name">Amit Raj Saraswat</h3>
          <p className="about-bio">
            Crafted end-to-end as a responsive, accessible web instrument — uniting the
            real-time Three.js armillary sphere, liquid iridescent shader backdrop, 2D
            planisphere fallback, weighted consensus engine, and editorial typography.
          </p>
          <p className="about-bio">
            Engineered to run smoothly at 60 fps down to 400 px mobile screens with zero
            external data tracking and full keyboard and reduced-motion support.
          </p>
          <div className="about-signature">
            <OracleLogo size={26} />
            <span className="about-signature-text">Oracle Globe Studio</span>
          </div>
        </div>

        <figure className="about-portrait-frame">
          <img
            src={amitPortraitUrl}
            alt="Portrait of Amit Raj Saraswat, designer and developer of Oracle Globe"
            className="about-portrait-img"
            width={864}
            height={1152}
            loading="lazy"
          />
          <figcaption className="about-caption">
            Amit Raj Saraswat — Design &amp; Development
          </figcaption>
        </figure>
      </div>
    </section>
  );
};
