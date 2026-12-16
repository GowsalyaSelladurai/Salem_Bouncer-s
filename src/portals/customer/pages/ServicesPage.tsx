
"use client";

import Link from "next/link";
import { useState } from "react";
import { SERVICES, PACKAGES } from "@/data/mock";
import Tabs from "@/components/shared/Tabs";

const serviceImages = [
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1400&q=85",
  "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
];

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="sv-arrow">
      <path
        d="M4 12h15m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Services() {
  const [i, setI] = useState(0);
  const s = SERVICES[i];

  if (!s) {
    return (
      <section className="sv-page">
        <div className="sv-empty">Services are currently unavailable.</div>
      </section>
    );
  }

  return (
    <section className="sv-page" id="services">
      <div className="sv-background" />
      <div className="sv-container">

        {/* Heading */}
        <header className="sv-heading">
          <div className="sv-eyebrow">
            <span />
            SALEM BOUNCERS
            <span />
          </div>

          <h1>
            PROTECTION FOR
            <br />
            <strong>EVERY OCCASION.</strong>
          </h1>

          <p>
            From exclusive private gatherings to large-scale events,
            we bring professionalism, discipline and confidence
            to every assignment.
          </p>
        </header>

        {/* Service selection tabs */}
        <div className="sv-section-label">
          <div>
            <span className="sv-small-label">OUR EXPERTISE</span>
            <h2>Explore Our Services</h2>
          </div>
          <span className="sv-count">
            {String(SERVICES.length).padStart(2, "0")} SERVICES
          </span>
        </div>

        <div className="sv-tabs">
          <Tabs
            tabs={SERVICES.map((x) => `${x.icon} ${x.name}`)}
            active={i}
            onChange={setI}
          />
        </div>

        {/* Interactive service cards */}
        <div className="sv-grid">
          {SERVICES.map((service, index) => (
            <button
              type="button"
              key={service.name}
              onClick={() => setI(index)}
              className={`sv-card ${
                i === index ? "sv-card-active" : ""
              } ${index === 0 ? "sv-card-featured" : ""}`}
              style={{
                backgroundImage: `linear-gradient(180deg, rgba(0,0,0,.05) 0%, rgba(0,0,0,.35) 40%, rgba(0,0,0,.96) 100%), url("${serviceImages[index % serviceImages.length]}")`,
              }}
            >
              <span className="sv-card-number">
                {String(index + 1).padStart(2, "0")} /{" "}
                {String(SERVICES.length).padStart(2, "0")}
              </span>

              <span className="sv-card-content">
                <span className="sv-card-icon">{service.icon}</span>

                <span className="sv-card-title">
                  {service.name}
                </span>

                <span className="sv-card-description">
                  {service.text}
                </span>

                <span className="sv-card-link">
                  {i === index ? "SELECTED SERVICE" : "EXPLORE SERVICE"}
                  <ArrowIcon />
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* Selected service details */}
        <div className="sv-detail">
          <div className="sv-detail-heading">
            <div>
              <span className="sv-small-label">
                SELECTED SERVICE
              </span>

              <h2>{s.icon} {s.name}</h2>

              <p>
                {s.text} Choose the arrangement that best
                suits your requirements.
              </p>
            </div>

            <div className="sv-detail-number">
              {String(i + 1).padStart(2, "0")}
              <span> / {String(SERVICES.length).padStart(2, "0")}</span>
            </div>
          </div>

          <div className="sv-options">

            {/* Consultancy */}
            <div className="sv-option">
              <div className="sv-option-icon">♛</div>

              <span className="sv-option-label">
                SERVICE MODEL 01
              </span>

              <h3>Consultancy</h3>

              <p>
                Staff are arranged through us and a configured
                percentage of their earnings goes to the owner.
                Final process to be confirmed by the client.
              </p>

              <div className="sv-option-bottom">
                <span>FLEXIBLE ARRANGEMENT</span>
                <span className="sv-option-symbol">↗</span>
              </div>
            </div>

            {/* Packages */}
            <div className="sv-option sv-package-option">
              <div className="sv-option-icon">✦</div>

              <span className="sv-option-label">
                SERVICE MODEL 02
              </span>

              <h3>Packages</h3>

              <p>
                Choose a package based on the type of work
                or service required.
              </p>

              <div className="sv-packages">
                {PACKAGES.map((p) => (
                  <div className="sv-package" key={p.name}>
                    <div>
                      <strong>{p.name}</strong>
                      <span>{p.detail}</span>
                    </div>

                    <strong className="sv-price">
                      {p.price}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="sv-option-bottom">
                <span>CHOOSE YOUR PACKAGE</span>
                <span className="sv-option-symbol">↗</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="sv-actions">
            <Link href="/customer/team" className="sv-outline-btn">
              VIEW OUR STAFF <ArrowIcon />
            </Link>

            <Link href="/customer/booking" className="sv-gold-btn">
              ENQUIRE NOW <ArrowIcon />
            </Link>
          </div>
        </div>

        {/* Bottom banner */}
        <div className="sv-footer">
          <div>
            <span>ONE TEAM. ONE STANDARD.</span>
            <h2>
              YOUR SECURITY.
              <strong> OUR RESPONSIBILITY.</strong>
            </h2>
          </div>

          <Link href="/customer/booking" className="sv-footer-btn">
            BOOK SECURITY <ArrowIcon />
          </Link>
        </div>
      </div>

      <style jsx global>{`
        .sv-page,
        .sv-page * {
          box-sizing: border-box;
        }

        .sv-page {
          position: relative;
          isolation: isolate;
          width: 100%;
          min-height: 100vh;
          overflow: hidden;
          padding: 85px 5% 70px;
          color: #f8f6ef;
          background: #090909;
        }

        .sv-background {
          position: absolute;
          z-index: -1;
          inset: 0;
          pointer-events: none;
          background:
            radial-gradient(
              ellipse at 0% 30%,
              rgba(184, 134, 11, .15),
              transparent 35%
            ),
            radial-gradient(
              ellipse at 100% 70%,
              rgba(230, 179, 37, .09),
              transparent 35%
            ),
            linear-gradient(135deg, #111, #050505 65%, #171107);
        }

        .sv-container {
          width: 100%;
          max-width: 1450px;
          margin: auto;
        }

        .sv-heading {
          max-width: 950px;
          margin: 0 auto 65px;
          text-align: center;
        }

        .sv-eyebrow {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          margin-bottom: 25px;
          color: #e6b325;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 5px;
        }

        .sv-eyebrow span {
          width: 45px;
          height: 1px;
          background: #e6b325;
        }

        .sv-heading h1 {
          margin: 0;
          color: #f8f6ef;
          font-size: clamp(38px, 6vw, 76px);
          font-weight: 950;
          line-height: 1.05;
          letter-spacing: -2px;
        }

        .sv-heading h1 strong {
          color: #e6b325;
          text-shadow: 0 0 30px rgba(230, 179, 37, .2);
        }

        .sv-heading p {
          max-width: 720px;
          margin: 22px auto 0;
          color: #bdb8ad;
          font-size: 15px;
          line-height: 1.8;
        }

        .sv-section-label {
          display: flex;
          justify-content: space-between;
          align-items: end;
          gap: 15px;
          margin-bottom: 22px;
        }

        .sv-small-label {
          color: #d7a927;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 3px;
        }

        .sv-section-label h2 {
          margin: 7px 0 0;
          color: #fff;
          font-size: 27px;
          font-weight: 850;
        }

        .sv-count {
          color: #d6a52a;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .sv-tabs {
          margin-bottom: 25px;
        }

        .sv-tabs > * {
          max-width: 100%;
        }

        .sv-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .sv-card {
          position: relative;
          display: flex;
          min-height: 255px;
          overflow: hidden;
          flex-direction: column;
          justify-content: space-between;
          padding: 20px;
          border: 1px solid rgba(230, 179, 37, .4);
          border-radius: 7px;
          color: #fff;
          background-color: #181818;
          background-position: center;
          background-size: cover;
          text-align: left;
          cursor: pointer;
          transition:
            transform .4s ease,
            border-color .4s ease,
            box-shadow .4s ease;
        }

        .sv-card::before {
          position: absolute;
          inset: 0;
          border: 1px solid transparent;
          content: "";
          pointer-events: none;
          transition: border-color .35s ease;
        }

        .sv-card:hover,
        .sv-card-active {
          transform: translateY(-5px);
          border-color: #e6b325;
          box-shadow: 0 8px 30px rgba(230, 179, 37, .15);
        }

        .sv-card-active::before {
          border-color: rgba(230, 179, 37, .6);
        }

        .sv-card-featured {
          min-height: 300px;
          grid-row: span 1;
        }

        .sv-card-number {
          color: #f1c34a;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .sv-card-content {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }

        .sv-card-icon {
          margin-bottom: 9px;
          color: #e6b325;
          font-size: 28px;
        }

        .sv-card-title {
          color: #fff;
          font-size: 19px;
          font-weight: 900;
          line-height: 1.2;
          text-transform: uppercase;
        }

        .sv-card-description {
          max-width: 350px;
          margin-top: 8px;
          color: #e3dfd6;
          font-size: 12px;
          line-height: 1.6;
        }

        .sv-card-link {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 17px;
          color: #f1c34a;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .sv-arrow {
          width: 19px;
          height: 19px;
          flex-shrink: 0;
        }

        .sv-detail {
          margin-top: 65px;
          padding: 35px;
          border: 1px solid rgba(230, 179, 37, .45);
          border-radius: 9px;
          background: linear-gradient(
            135deg,
            rgba(32, 27, 16, .9),
            rgba(12, 12, 12, .96)
          );
          box-shadow: 0 0 35px rgba(230, 179, 37, .06);
        }

        .sv-detail-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding-bottom: 25px;
          border-bottom: 1px solid rgba(230, 179, 37, .2);
        }

        .sv-detail-heading h2 {
          margin: 9px 0;
          color: #f2c344;
          font-size: clamp(25px, 4vw, 36px);
          font-weight: 900;
        }

        .sv-detail-heading p {
          max-width: 650px;
          margin: 0;
          color: #bcb7ad;
          font-size: 14px;
          line-height: 1.7;
        }

        .sv-detail-number {
          color: #e6b325;
          font-size: 55px;
          font-weight: 950;
        }

        .sv-detail-number span {
          color: #777;
          font-size: 17px;
        }

        .sv-options {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
          margin-top: 25px;
        }

        .sv-option {
          position: relative;
          padding: 26px;
          border: 1px solid rgba(230, 179, 37, .24);
          border-radius: 7px;
          background: rgba(255, 255, 255, .025);
          transition:
            border-color .3s ease,
            transform .3s ease,
            background .3s ease;
        }

        .sv-option:hover {
          transform: translateY(-4px);
          border-color: #d7a927;
          background: rgba(230, 179, 37, .04);
        }

        .sv-option-icon {
          display: grid;
          width: 46px;
          height: 46px;
          place-items: center;
          margin-bottom: 18px;
          border: 1px solid #d7a927;
          border-radius: 5px;
          color: #e6b325;
          font-size: 25px;
        }

        .sv-option-label {
          color: #d7a927;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .sv-option h3 {
          margin: 8px 0;
          color: #fff;
          font-size: 25px;
          font-weight: 850;
        }

        .sv-option > p {
          min-height: 65px;
          margin: 0;
          color: #aaa69d;
          font-size: 13px;
          line-height: 1.7;
        }

        .sv-option-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 22px;
          padding-top: 14px;
          border-top: 1px solid rgba(230, 179, 37, .2);
          color: #d7a927;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .sv-option-symbol {
          font-size: 22px;
        }

        .sv-packages {
          margin-top: 17px;
        }

        .sv-package {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 13px 0;
          border-top: 1px solid rgba(255, 255, 255, .1);
        }

        .sv-package > div {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .sv-package > div strong {
          color: #f4f0e5;
          font-size: 13px;
        }

        .sv-package > div span {
          color: #9f9a90;
          font-size: 11px;
        }

        .sv-package .sv-price {
          flex-shrink: 0;
          color: #e6b325;
          font-size: 15px;
        }

        .sv-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          margin-top: 30px;
        }

        .sv-outline-btn,
        .sv-gold-btn {
          display: inline-flex;
          min-height: 49px;
          align-items: center;
          justify-content: center;
          gap: 14px;
          padding: 0 23px;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 1.5px;
          text-decoration: none;
          transition: all .3s ease;
        }

        .sv-outline-btn {
          border: 1px solid #d7a927;
          color: #e6b325;
        }

        .sv-outline-btn:hover {
          color: #111;
          background: #e6b325;
        }

        .sv-gold-btn {
          color: #111;
          background: linear-gradient(110deg, #b8860b, #f5ca45);
        }

        .sv-gold-btn:hover {
          transform: translateY(-3px);
          box-shadow: 0 5px 20px rgba(230, 179, 37, .2);
        }

        .sv-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
          margin-top: 65px;
          padding: 28px;
          border-top: 1px solid rgba(230, 179, 37, .45);
          border-bottom: 1px solid rgba(230, 179, 37, .25);
          background: rgba(230, 179, 37, .035);
        }

        .sv-footer > div > span {
          color: #e6b325;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 3px;
        }

        .sv-footer h2 {
          margin: 8px 0 0;
          color: #f8f6ef;
          font-size: clamp(19px, 3vw, 30px);
          font-weight: 950;
        }

        .sv-footer h2 strong {
          color: #e6b325;
        }

        .sv-footer-btn {
          display: inline-flex;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          gap: 12px;
          min-height: 50px;
          padding: 0 23px;
          color: #111;
          background: linear-gradient(110deg, #b8860b, #f5ca45);
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 1px;
          text-decoration: none;
          transition: transform .3s ease;
        }

        .sv-footer-btn:hover {
          transform: translateY(-3px);
        }

        .sv-empty {
          padding: 100px 20px;
          color: #e6b325;
          text-align: center;
        }

        @media (max-width: 900px) {
          .sv-page {
            padding-right: 4%;
            padding-left: 4%;
          }

          .sv-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .sv-card-featured {
            min-height: 270px;
          }
        }

        @media (max-width: 600px) {
          .sv-page {
            padding: 65px 16px 45px;
          }

          .sv-heading {
            margin-bottom: 45px;
          }

          .sv-heading h1 {
            font-size: clamp(34px, 9vw, 48px);
          }

          .sv-heading p {
            font-size: 13px;
          }

          .sv-section-label h2 {
            font-size: 21px;
          }

          .sv-grid {
            grid-template-columns: 1fr;
          }

          .sv-card,
          .sv-card-featured {
            min-height: 220px;
          }

          .sv-detail {
            margin-top: 40px;
            padding: 20px;
          }

          .sv-options {
            grid-template-columns: 1fr;
          }

          .sv-detail-number {
            font-size: 36px;
          }

          .sv-actions {
            flex-direction: column;
          }

          .sv-actions a {
            width: 100%;
          }

          .sv-footer {
            align-items: flex-start;
            flex-direction: column;
            padding: 22px 16px;
          }

          .sv-footer-btn {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .sv-page *,
          .sv-page *::before,
          .sv-page *::after {
            transition-duration: .01ms !important;
            animation-duration: .01ms !important;
          }
        }
      `}</style>
    </section>
  );
}
