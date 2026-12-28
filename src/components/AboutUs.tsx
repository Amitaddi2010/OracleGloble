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
            Oracle Globe began with a simple question: when six traditions look at the
            same birth date, what do they agree on?
          </p>
          <p className="about-bio">
            It is a calm place to look at your birth sky and take one kind thought into
            your day. It does not predict events or try to frighten you.
          </p>

          <dl className="about-pillars">
            <div className="about-pillar-row">
              <dt>01</dt>
              <dd>
                <strong>Honest sources</strong>: we show where the meanings come from, and we say so
                when we found no old source.
              </dd>
            </div>
            <div className="about-pillar-row">
              <dt>02</dt>
              <dd>
                <strong>Nothing hidden</strong>: you can open any score to see how it was worked out.
              </dd>
            </div>
            <div className="about-pillar-row">
              <dt>03</dt>
              <dd>
                <strong>Your choice</strong>: use it as a guest and your details stay on your device.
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
            Amit designed and built the whole app, from the turning globe and the kundli to
            the daily reading.
          </p>
          <p className="about-bio">
            It is made to work well on phones, with a keyboard, and for people who prefer
            less motion. It has no adverts and no trackers.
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
