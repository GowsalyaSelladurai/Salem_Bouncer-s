//src\portals\customer\pages\GalleryPage.tsx
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Crown,
  Grid2X2,
  Image as ImageIcon,
  Layers3,
  Search,
  Shield,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";

import { DM_Sans, Space_Grotesk } from "next/font/google";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });

type GalleryImage = {
  id: number;
  title: string;
  category: string;
  url: string;
  date: string;
};

// Keep customer title handling identical to Admin Gallery:
// show only an intentionally entered title, never an uploaded file name.
const getPhotoTitle = (value: unknown, imageUrl?: string): string => {
  if (typeof value !== "string") return "";

  const title = value.trim();
  if (!title) return "";

  // Hide filename-like values even when the CDN URL has a different name.
  if (/\.(?:jpe?g|png|webp|gif|avif|heic|bmp|svg)$/i.test(title)) {
    return "";
  }

  const cleanUrl = (imageUrl || "").split("?")[0];
  const fileName = decodeURIComponent(cleanUrl.split("/").pop() || "");
  const fileNameWithoutExtension = fileName.replace(/\.[^.]+$/, "");

  const normalize = (text: string) =>
    text
      .trim()
      .toLowerCase()
      .replace(/\.[a-z0-9]{2,5}$/i, "")
      .replace(/[\s_-]+/g, "");

  // If the saved title is just the image file name, do not show it.
  return fileName && normalize(title) === normalize(fileNameWithoutExtension)
    ? ""
    : title;
};


const DEMO_IMAGES: GalleryImage[] = [
  // Keep these six sample images in sync with Admin Gallery's INITIAL_IMAGES.
  {
    id: -1,
    title: "Professional Security Team",
    category: "Team",
    url: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1200",
    date: "2026-12-01",
  },
  {
    id: -2,
    title: "Event Security Management",
    category: "Events",
    url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=1200",
    date: "2026-12-02",
  },
  {
    id: -3,
    title: "Security Professionals",
    category: "Security",
    url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200",
    date: "2026-12-03",
  },
  {
    id: -4,
    title: "Corporate Event",
    category: "Corporate",
    url: "https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200",
    date: "2026-12-04",
  },
  {
    id: -5,
    title: "Team Coordination",
    category: "Team",
    url: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=1200",
    date: "2026-12-05",
  },
  {
    id: -6,
    title: "Event Management",
    category: "Events",
    url: "https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=1200",
    date: "2026-12-06",
  },
];

function CountUp({ value }: { value: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let frame = 0;

    const animate = (now: number) => {
      const progress = Math.min((now - start) / 900, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      setCount(Math.round(value * eased));

      if (progress < 1) frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{String(count).padStart(2, "0")}</>;
}

export default function GalleryPage() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const [activeImage, setActiveImage] = useState<GalleryImage | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const [mousePosition, setMousePosition] = useState({ x: 50, y: 30 });
  const divisionTouchX = useRef<number | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);


  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast({ message, type });
      toastTimer.current = setTimeout(() => setToast(null), 3500);
    },
    []
  );

  const fetchImages = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch("/api/admin/gallery?view=customer", {
        cache: "no-store",
      });

      if (!response.ok) throw new Error("Unable to load gallery");

      const data = await response.json();
      const rawUploadedImages: GalleryImage[] = Array.isArray(data)
        ? data
        : data.images || [];
      const uploadedImages = rawUploadedImages.map((image) => ({
        ...image,
        title: getPhotoTitle(image.title, image.url),
      }));
      const customerCategories: { id: number; name: string }[] = Array.isArray(data.categories)
        ? data.categories
        : [];
      const categoryNames = customerCategories.map((item) => item.name);
      const deletedIds: number[] = Array.isArray(data.deletedStaticIds)
        ? data.deletedStaticIds.map(Number)
        : [];

      setCategories(categoryNames);
      setActiveCategory((current) =>
        current === "All" || categoryNames.includes(current) ? current : "All"
      );

      // Demo photos are shown only when their category still exists and is visible.
      const visibleDemoImages = DEMO_IMAGES.filter(
        (item) => categoryNames.includes(item.category) && !deletedIds.includes(Math.abs(item.id))
      );

      setImages([...uploadedImages, ...visibleDemoImages]);
    } catch (error) {
      console.error(error);
      showToast("Unable to load gallery images", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchImages();
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [fetchImages]);

  const categoryOptions = useMemo(() => ["All", ...categories], [categories]);

  const filteredImages = useMemo(() => {
    const term = search.toLowerCase().trim();

    return images.filter((image) => {
      const categoryMatch =
        activeCategory === "All" || image.category === activeCategory;

      const searchMatch =
        !term ||
        (image.title || "").toLowerCase().includes(term) ||
        image.category.toLowerCase().includes(term);

      return categoryMatch && searchMatch;
    });
  }, [images, activeCategory, search]);

  const uploadedCount = images.filter((item) => item.id > 0).length;
  const featuredImage = filteredImages[0];

  const categoryCount = (category: string) =>
    category === "All"
      ? images.length
      : images.filter((item) => item.category === category).length;

  const activeDivisionIndex = Math.max(0, categoryOptions.indexOf(activeCategory));

  const moveDivision = (direction: -1 | 1) => {
    const nextIndex =
      (activeDivisionIndex + direction + categoryOptions.length) % categoryOptions.length;
    setActiveCategory(categoryOptions[nextIndex]);
  };

  const pickDivision = (category: string) => {
    setActiveCategory(category);
  };

  const divisionIcons: Record<string, typeof Camera> = {
    All: Grid2X2,
    Events: Shield,
    Security: Shield,
    Team: Users,
    Corporate: Layers3,
    Others: Sparkles,
  };

  const divisionCover = (category: string) =>
    images.find((item) => item.category === category)?.url ||
    DEMO_IMAGES.find((item) => item.category === category)?.url ||
    DEMO_IMAGES[0].url;



  const moveViewer = useCallback(
    (direction: number) => {
      if (!activeImage || !filteredImages.length) return;

      const index = filteredImages.findIndex((item) => item.id === activeImage.id);
      if (index < 0) return;

      const next = (index + direction + filteredImages.length) % filteredImages.length;
      setActiveImage(filteredImages[next]);
    },
    [activeImage, filteredImages]
  );

  useEffect(() => {
    if (!activeImage) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveImage(null);
      if (event.key === "ArrowRight") moveViewer(1);
      if (event.key === "ArrowLeft") moveViewer(-1);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeImage, moveViewer]);



  return (
    <main
      className={`${dmSans.variable} ${spaceGrotesk.variable} gallery-page`}
      onMouseMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        setMousePosition({
          x: ((event.clientX - rect.left) / rect.width) * 100,
          y: ((event.clientY - rect.top) / rect.height) * 100,
        });
      }}
      style={{
        "--mouse-x": `${mousePosition.x}%`,
        "--mouse-y": `${mousePosition.y}%`,
      } as React.CSSProperties}
    >
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="cursor-glow" />

      <header className="gallery-header">
        <div className="brand-mark">
          <div className="brand-icon"><Shield size={23} /></div>
          <div>
            <span className="brand-name">SALEM BOUNCERS</span>
            <span className="brand-subtitle">CUSTOMER GALLERY</span>
          </div>
        </div>

        <div className="header-right">
          <div className="live-indicator"><span /> VIEW-ONLY GALLERY</div>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={15} /> VISUAL EXPERIENCE <span /></div>
          <h1>Moments that<br /><em>make an impact.</em></h1>
          <p>
            A collection of our finest events, professional security
            operations, dedicated people and unforgettable moments.
          </p>


          <div className="hero-actions">
            <div className="hero-note"><Zap size={16} /> Every moment tells a story</div>
          </div>

          <div className="hero-index"><b>01</b><span /> GALLERY / COLLECTION</div>
        </div>

        <div className="hero-visual">
          <div className="hero-image-frame">
            {featuredImage ? (
              <img src={featuredImage.url} alt={featuredImage.title || featuredImage.category} />
            ) : (
              <div className="hero-empty"><ImageIcon size={42} /> No images available</div>
            )}

            <div className="hero-shade" />
            <div className="hero-top">
              <span><Sparkles size={13} /> FEATURED COLLECTION</span>
              <b>01 / {String(filteredImages.length).padStart(2, "0")}</b>
            </div>

            {featuredImage && (
              <div className="hero-bottom">
                <div>
                  <small>{featuredImage.category}</small>
                  {featuredImage.title && <h3>{featuredImage.title}</h3>}
                </div>
                <button onClick={() => setActiveImage(featuredImage)}>
                  <ArrowUpRight size={22} />
                </button>
              </div>
            )}
          </div>

          <div className="floating-sticker">
            <div><Crown size={20} /></div>
            <section><b>PROFESSIONAL</b><span>IN EVERY FRAME</span></section>
          </div>
          <div className="visual-watermark">SB.</div>
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
        </div>
      </section>

      <section className="stats-section">
        {[
          { label: "TOTAL PHOTOS", value: images.length, icon: Grid2X2 },
          { label: "ADMIN-ADDED PHOTOS", value: uploadedCount, icon: CloudUpload },
          { label: "CATEGORIES", value: categoryOptions.length - 1, icon: Layers3 },
        ].map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div className="stat-card" key={stat.label} style={{ animationDelay: `${index * 100}ms` }}>
              <div className="stat-icon"><Icon size={21} /></div>
              <div><span>{stat.label}</span><strong><CountUp value={stat.value} /></strong></div>
              <ArrowUpRight className="stat-arrow" size={19} />
            </div>
          );
        })}

        <div className="stat-card stat-special">
          <div className="stat-icon dark"><Users size={21} /></div>
          <div><span>OUR COLLECTION</span><strong>SB 2026</strong></div>
          <Sparkles className="stat-arrow" size={19} />
        </div>
      </section>

      <section className="collection-section">
        <div className="section-heading">
          <div>
            <div className="section-eyebrow"><span /> CURATED MOMENTS</div>
            <h2>Explore the <em>gallery.</em></h2>
            <p>Discover the people, passion and professionalism behind every operation.</p>
          </div>
          <div className="collection-count">
            <strong>{String(filteredImages.length).padStart(2, "0")}</strong>
            <span>IMAGES FOUND</span>
          </div>
        </div>

        <section className="division-explorer" aria-label="Choose a gallery division">
          <div className="division-heading">
            <div>
              <div className="section-eyebrow"><span /> EXPLORE BY CATEGORY</div>
              <h3>Pick a <em>division.</em></h3>
              <p>Move through our collections and choose what you want to explore.</p>
            </div>
            <div className="division-counter">
              <strong>{String(activeDivisionIndex + 1).padStart(2, "0")}</strong>
              <span>/ {String(categoryOptions.length).padStart(2, "0")}</span>
            </div>
          </div>

          <div
            className="division-stage"
            onTouchStart={(event) => { divisionTouchX.current = event.touches[0]?.clientX ?? null; }}
            onTouchEnd={(event) => {
              if (divisionTouchX.current === null) return;
              const delta = event.changedTouches[0].clientX - divisionTouchX.current;
              if (Math.abs(delta) > 45) moveDivision(delta < 0 ? 1 : -1);
              divisionTouchX.current = null;
            }}
          >
            {categoryOptions.map((category, index) => {
              let offset = index - activeDivisionIndex;
              if (offset > categoryOptions.length / 2) offset -= categoryOptions.length;
              if (offset < -categoryOptions.length / 2) offset += categoryOptions.length;
              const visible = Math.abs(offset) <= 2;
              const Icon = divisionIcons[category] || Camera;
              const isActive = category === activeCategory;
              return (
                <button
                  key={category}
                  type="button"
                  className={`division-card ${isActive ? "active" : ""}`}
                  style={{
                    "--division-offset": offset,
                    "--division-scale": offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.84 : 0.68,
                    zIndex: 10 - Math.abs(offset),
                    opacity: visible ? 1 : 0,
                    visibility: visible ? "visible" : "hidden",
                    pointerEvents: visible ? "auto" : "none",
                  } as React.CSSProperties}
                  onClick={() => pickDivision(category)}
                  aria-pressed={isActive}
                  tabIndex={visible ? 0 : -1}
                >
                  <img src={divisionCover(category)} alt="" loading="lazy" />
                  <span className="division-card-shade" />
                  <span className="division-card-top"><Icon size={19} /><b>{String(index + 1).padStart(2, "0")}</b></span>
                  <span className="division-card-copy">
                    <small>SALEM BOUNCERS / COLLECTION</small>
                    <strong>{category === "All" ? "All moments" : category}</strong>
                    <em>{categoryCount(category)} {categoryCount(category) === 1 ? "photo" : "photos"}</em>
                  </span>
                  <span className="division-card-open"><ArrowUpRight size={19} /></span>
                </button>
              );
            })}
          </div>

          <div className="division-controls">
            <button type="button" className="division-arrow" onClick={() => moveDivision(-1)} aria-label="Previous division"><ChevronLeft size={20} /></button>
            <div className="division-dots">
              {categoryOptions.map((category, index) => (
                <button key={category} type="button" className={index === activeDivisionIndex ? "active" : ""} onClick={() => pickDivision(category)} aria-label={`Go to ${category}`} />
              ))}
            </div>
            <button type="button" className="division-arrow" onClick={() => moveDivision(1)} aria-label="Next division"><ChevronRight size={20} /></button>
          </div>

          <div className="division-picker">
            {categoryOptions.map((category) => {
              const Icon = divisionIcons[category] || Camera;
              return (
                <button key={category} type="button" className={`division-pill ${activeCategory === category ? "active" : ""}`} onClick={() => pickDivision(category)} aria-pressed={activeCategory === category}>
                  <span className="division-pill-icon"><Icon size={16} /></span>
                  <span className="division-pill-name">{category === "All" ? "All moments" : category}</span>
                  <span className="division-pill-count">{String(categoryCount(category)).padStart(2, "0")}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="gallery-toolbar">
          <div className="toolbar-label">SHOWING <strong>{activeCategory === "All" ? "ALL COLLECTIONS" : activeCategory.toUpperCase()}</strong></div>

          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search images..."
            />
            {search && <button onClick={() => setSearch("")}><X size={15} /></button>}
          </div>
        </div>

        {loading ? (
          <div className="masonry-grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className={`skeleton skeleton-${index % 3}`} />
            ))}
          </div>
        ) : filteredImages.length === 0 ? (
          <div className="empty-state">
            <div><ImageIcon size={35} /></div>
            <h3>No images found</h3>
            <p>Try another category or upload new photos to your gallery.</p>
            <button className="primary-button" onClick={() => {
              setSearch("");
              setActiveCategory("All");
            }}>
              Clear filters <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <div className="masonry-grid">
            {filteredImages.map((image, index) => (
              <article
                key={image.id}
                className={`gallery-card card-${index % 6}`}
                style={{ "--card-index": index } as React.CSSProperties}
                onPointerMove={(event) => {
                  if (event.pointerType === "touch") return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  const x = (event.clientX - rect.left) / rect.width;
                  const y = (event.clientY - rect.top) / rect.height;
                  event.currentTarget.style.setProperty("--rx", `${(0.5 - y) * 7}deg`);
                  event.currentTarget.style.setProperty("--ry", `${(x - 0.5) * 7}deg`);
                }}
                onPointerLeave={(event) => {
                  event.currentTarget.style.setProperty("--rx", "0deg");
                  event.currentTarget.style.setProperty("--ry", "0deg");
                }}
              >
                <button className="image-open" onClick={() => setActiveImage(image)}>
                  <img src={image.url} alt={image.title || image.category} loading="lazy" />
                  <div className="card-shade" />
                  <div className="card-top">
                    <span>{image.category}</span>
                    <b>{String(index + 1).padStart(2, "0")}</b>
                  </div>
                  <div className="card-bottom">
                    <i><ArrowUpRight size={19} /></i>
                  </div>
                </button>

                <div className="card-line" />
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="bottom-banner">
        <div className="banner-orb" />
        <div className="banner-content">
          <span>SALEM BOUNCERS COLLECTION</span>
          <h2>Moments worth<br /><em>remembering.</em></h2>
          <p>Explore our latest events, professional security operations and team moments.</p>
        </div>
        <Sparkles className="banner-sparkle" size={100} />
      </section>

      <footer className="gallery-footer">
        <div><Shield size={18} /> SALEM BOUNCERS</div>
        <span>PROFESSIONAL SECURITY · TRUST · COMMITMENT</span>
        <span>© 2026 SALEM BOUNCERS</span>
      </footer>



      {activeImage && (
        <div className="viewer-backdrop" onClick={() => setActiveImage(null)}>
          <div className="viewer-content" onClick={(event) => event.stopPropagation()}>
            <div className="viewer-topbar">
              <div>
                <span>{activeImage.category}</span>
                {activeImage.title && <h3>{activeImage.title}</h3>}
              </div>
              <button className="viewer-close" onClick={() => setActiveImage(null)}><X size={23} /></button>
            </div>

            <div className="viewer-image-wrap">
              <button className="viewer-arrow viewer-prev" onClick={() => moveViewer(-1)}><ChevronLeft size={27} /></button>
              <img src={activeImage.url} alt={activeImage.title || activeImage.category} />
              <button className="viewer-arrow viewer-next" onClick={() => moveViewer(1)}><ChevronRight size={27} /></button>
            </div>

            <div className="viewer-footer">
              <span>{filteredImages.findIndex((item) => item.id === activeImage.id) + 1} / {filteredImages.length}</span>
              <span>SALEM BOUNCERS GALLERY</span>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span>{toast.type === "success" ? <Check size={17} /> : <X size={17} />}</span>
          {toast.message}
        </div>
      )}

      <style jsx global>{`
        :root {
          --yellow: #f5cc28;
          --yellow-soft: #fff2b0;
          --ink: #292b2c;
          --muted: #777a7b;
          --paper: #f1f1ed;
          --white: #fff;
        }

        * { box-sizing: border-box; }
        body { margin: 0; background: var(--paper); }
        button, input, select { font: inherit; }
        button { cursor: pointer; }
        button:disabled { cursor: not-allowed; opacity: .6; }

        .gallery-page {
          min-height: 100vh;
          position: relative;
          isolation: isolate;
          overflow: hidden;
          padding: 0 5.5%;
          color: var(--ink);
          background:
            radial-gradient(circle at 80% 8%, rgba(245,204,40,.15), transparent 25%),
            radial-gradient(circle at 8% 55%, rgba(255,255,255,.8), transparent 30%),
            #f1f1ed;
          font-family: var(--font-dm), sans-serif;
        }

        .cursor-glow {
          position: absolute;
          z-index: -1;
          pointer-events: none;
          inset: 0;
          opacity: .65;
          background: radial-gradient(450px circle at var(--mouse-x) var(--mouse-y), rgba(245,204,40,.12), transparent 70%);
        }

        .ambient {
          position: absolute;
          z-index: -2;
          border-radius: 50%;
          pointer-events: none;
          filter: blur(3px);
          animation: ambientFloat 12s ease-in-out infinite alternate;
        }

        .ambient-one {
          width: 350px;
          height: 350px;
          top: 350px;
          right: -200px;
          background: rgba(245,204,40,.12);
        }

        .ambient-two {
          width: 280px;
          height: 280px;
          top: 1250px;
          left: -180px;
          background: rgba(180,180,170,.17);
          animation-delay: -5s;
        }

        .gallery-header {
          min-height: 88px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          position: relative;
          z-index: 2;
        }

        .brand-mark { display: flex; align-items: center; gap: 12px; }
        .brand-icon {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          background: var(--yellow);
          color: #252525;
          box-shadow: 0 8px 22px rgba(245,204,40,.28);
          animation: iconFloat 4s ease-in-out infinite;
        }

        .brand-name, .brand-subtitle { display: block; }
        .brand-name {
          font-family: var(--font-space), sans-serif;
          font-size: 14px;
          font-weight: 800;
          letter-spacing: 1.3px;
        }
        .brand-subtitle {
          margin-top: 4px;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
          color: #92938d;
        }

        .header-right { display: flex; align-items: center; gap: 25px; }
        .live-indicator {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #777a75;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.4px;
        }
        .live-indicator span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #8eb66c;
          box-shadow: 0 0 0 5px rgba(142,182,108,.15);
          animation: pulse 2s infinite;
        }

        .header-upload, .primary-button, .banner-content + button {
          min-height: 45px;
          padding: 0 17px;
          border: 0;
          border-radius: 12px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          color: #242424;
          background: var(--yellow);
          font-size: 11px;
          font-weight: 900;
          transition: .3s cubic-bezier(.2,.8,.2,1);
        }
        .header-upload:hover, .primary-button:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 25px rgba(220,183,35,.28);
        }

        .hero-section {
          display: grid;
          grid-template-columns: .95fr 1.05fr;
          align-items: center;
          gap: 7%;
          padding: 75px 0 85px;
        }
        .hero-copy { animation: revealUp .9s both; }
        .eyebrow, .section-eyebrow {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #a18a24;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 2.5px;
        }
        .eyebrow > span {
          width: 38px;
          height: 1px;
          background: #d8bd39;
        }
        .hero-copy h1 {
          margin: 25px 0 20px;
          font-family: var(--font-space), sans-serif;
          font-size: clamp(45px,5.6vw,78px);
          line-height: 1.03;
          letter-spacing: -4px;
          font-weight: 800;
        }
        .hero-copy h1 em {
          position: relative;
          z-index: 1;
          font-style: normal;
        }
        .hero-copy h1 em::after {
          content: "";
          position: absolute;
          z-index: -1;
          left: 0;
          bottom: 5px;
          width: 100%;
          height: 13px;
          background: var(--yellow);
          opacity: .8;
          transform: rotate(-1deg);
        }
        .hero-copy > p {
          max-width: 440px;
          color: #777a7b;
          font-size: 14px;
          line-height: 1.9;
        }
        .hero-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 22px; margin-top: 31px; }
        .hero-note { display: flex; align-items: center; gap: 9px; color: #858781; font-size: 11px; font-weight: 700; }
        .hero-note svg { color: #a58a1d; }
        .hero-index { margin-top: 70px; display: flex; align-items: center; gap: 12px; color: #a1a29c; font-size: 9px; font-weight: 900; letter-spacing: 2px; }
        .hero-index b { color: #333; font-family: var(--font-space); font-size: 15px; }
        .hero-index span { width: 42px; height: 1px; background: #c8c8c0; }

        .hero-visual { min-width: 0; position: relative; animation: revealUp 1s .15s both; }
        .hero-image-frame {
          height: 440px;
          position: relative;
          overflow: hidden;
          border-radius: 27px;
          background: #deded8;
          box-shadow: 0 28px 65px rgba(39,39,35,.16);
          transform: rotate(1.3deg);
          transition: transform .6s cubic-bezier(.2,.8,.2,1);
        }
        .hero-image-frame:hover { transform: rotate(0) translateY(-6px); }
        .hero-image-frame > img { width: 100%; height: 100%; object-fit: cover; transition: transform 1s; }
        .hero-image-frame:hover > img { transform: scale(1.06); }
        .hero-empty { width: 100%; height: 100%; display: grid; place-items: center; color: #777; }
        .hero-shade { position: absolute; inset: 0; background: linear-gradient(180deg,rgba(0,0,0,.18),transparent 35%,rgba(0,0,0,.72)); }
        .hero-top { position: absolute; top: 22px; left: 23px; right: 23px; display: flex; justify-content: space-between; align-items: center; color: white; font-size: 9px; font-weight: 900; letter-spacing: 1px; }
        .hero-top span { display: flex; align-items: center; gap: 7px; padding: 9px 12px; border-radius: 30px; color: #272727; background: var(--yellow); }
        .hero-bottom { position: absolute; left: 28px; right: 28px; bottom: 27px; display: flex; align-items: end; justify-content: space-between; color: white; }
        .hero-bottom small { color: var(--yellow); font-size: 10px; font-weight: 900; letter-spacing: 1.5px; text-transform: uppercase; }
        .hero-bottom h3 { margin: 8px 0 0; font-family: var(--font-space); font-size: 25px; }
        .hero-bottom button { width: 48px; height: 48px; border: 0; border-radius: 50%; display: grid; place-items: center; background: var(--yellow); transition: .3s; }
        .hero-bottom button:hover { transform: rotate(45deg) scale(1.08); }
        .floating-sticker {
          position: absolute;
          z-index: 2;
          left: -35px;
          bottom: 50px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 18px;
          border: 1px solid rgba(0,0,0,.04);
          border-radius: 15px;
          background: rgba(255,255,255,.9);
          backdrop-filter: blur(15px);
          box-shadow: 0 14px 35px rgba(0,0,0,.1);
          animation: float 4s ease-in-out infinite;
        }
        .floating-sticker > div { width: 39px; height: 39px; border-radius: 11px; display: grid; place-items: center; color: #8e7618; background: var(--yellow-soft); }
        .floating-sticker b, .floating-sticker span { display: block; }
        .floating-sticker b { font-size: 10px; letter-spacing: 1px; }
        .floating-sticker span { margin-top: 4px; color: #969790; font-size: 8px; letter-spacing: 1.2px; }
        .visual-watermark { position: absolute; z-index: -1; right: -25px; bottom: -53px; color: rgba(40,40,35,.06); font-family: var(--font-space); font-size: 115px; font-weight: 800; }
        .orbit { position: absolute; z-index: -1; border: 1px solid rgba(205,174,43,.35); border-radius: 50%; pointer-events: none; }
        .orbit-one { width: 100px; height: 100px; top: -32px; right: -25px; animation: orbit 18s linear infinite; }
        .orbit-two { width: 55px; height: 55px; top: -12px; right: -3px; border-style: dashed; animation: orbit 12s linear infinite reverse; }

        .stats-section { display: grid; grid-template-columns: repeat(4,1fr); gap: 15px; margin-bottom: 110px; }
        .stat-card {
          min-height: 112px;
          padding: 19px;
          border: 1px solid rgba(225,225,217,.9);
          border-radius: 17px;
          display: flex;
          align-items: center;
          gap: 14px;
          background: rgba(255,255,255,.76);
          backdrop-filter: blur(12px);
          box-shadow: 0 8px 25px rgba(30,30,25,.025);
          animation: revealUp .7s both;
          transition: .35s;
        }
        .stat-card:hover { transform: translateY(-6px); border-color: #e5d37b; box-shadow: 0 18px 35px rgba(30,30,25,.07); }
        .stat-icon { width: 44px; height: 44px; flex-shrink: 0; border-radius: 13px; display: grid; place-items: center; color: #705b10; background: #fff2b5; }
        .stat-icon.dark { color: var(--yellow); background: #343636; }
        .stat-card span { display: block; color: #92938d; font-size: 9px; font-weight: 900; letter-spacing: 1px; }
        .stat-card strong { display: block; margin-top: 8px; font-family: var(--font-space); font-size: 25px; font-weight: 800; }
        .stat-arrow { margin-left: auto; color: #c4c4bc; }
        .stat-special { border-color: #e8d36f; background: #fff9df; }

        .collection-section { padding-bottom: 100px; }
        .section-heading { display: flex; align-items: end; justify-content: space-between; gap: 25px; margin-bottom: 35px; }
        .section-eyebrow span { width: 8px; height: 8px; border-radius: 50%; background: var(--yellow); }
        .section-heading h2 { margin: 14px 0 9px; font-family: var(--font-space); font-size: clamp(33px,4vw,50px); line-height: 1.1; letter-spacing: -2px; }
        .section-heading h2 em { color: #b39719; font-style: normal; }
        .section-heading p { margin: 0; color: #858780; font-size: 13px; line-height: 1.7; }
        .collection-count { display: flex; flex-direction: column; align-items: end; gap: 4px; }
        .collection-count strong { font-family: var(--font-space); font-size: 35px; }
        .collection-count span { color: #92938d; font-size: 9px; font-weight: 900; letter-spacing: 1.4px; }

        .division-explorer { position: relative; margin: 42px 0 34px; padding: 34px 30px 28px; overflow: hidden; border: 1px solid rgba(220,190,75,.3); border-radius: 25px; background: radial-gradient(circle at 50% 45%,rgba(255,226,105,.16),transparent 42%),linear-gradient(135deg,#fff 0%,#f3f2ec 55%,#fff9df 100%); box-shadow: 0 18px 55px rgba(32,32,27,.055); }
        .division-explorer:before { content: ""; position: absolute; width: 420px; height: 420px; border: 1px solid rgba(209,177,52,.14); border-radius: 50%; left: 50%; top: 48%; transform: translate(-50%,-50%); pointer-events: none; }
        .division-heading { position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: end; gap: 20px; max-width: 1180px; margin: 0 auto 10px; }
        .division-heading h3 { margin: 11px 0 7px; font: 800 clamp(30px,4vw,45px)/1 var(--font-space); letter-spacing: -2px; color: #282a27; }
        .division-heading h3 em { color: #b39719; font-style: normal; }
        .division-heading p { margin: 0; color: #888981; font-size: 12px; }
        .division-counter { display: flex; align-items: baseline; gap: 5px; padding-bottom: 5px; color: #a4a49a; font: 700 12px var(--font-space); }
        .division-counter strong { color: #292b27; font-size: 29px; }
        .division-stage { position: relative; z-index: 1; height: 340px; max-width: 1050px; margin: 0 auto; perspective: 1200px; touch-action: pan-y; }
        .division-card { width: min(330px,38vw); height: 285px; position: absolute; left: 50%; top: 22px; padding: 0; overflow: hidden; border: 1px solid rgba(255,255,255,.55); border-radius: 20px; color: white; text-align: left; background: #292b27; box-shadow: 0 20px 42px rgba(30,30,25,.2); transform: translateX(calc(-50% + var(--division-offset) * 205px)) scale(var(--division-scale)) rotateY(calc(var(--division-offset) * -11deg)); transform-origin: center center; transition: transform .75s cubic-bezier(.2,.8,.2,1),opacity .55s,filter .55s,box-shadow .55s; cursor: pointer; }
        .division-card img { width: 100%; height: 100%; position: absolute; inset: 0; object-fit: cover; transition: transform 1s cubic-bezier(.2,.8,.2,1),filter .6s; }
        .division-card:hover img,.division-card.active img { transform: scale(1.09); }
        .division-card.active { border: 2px solid #f3d34d; box-shadow: 0 0 0 5px rgba(243,211,77,.16),0 25px 65px rgba(32,30,17,.27); filter: saturate(1.12); }
        .division-card-shade { position: absolute; inset: 0; background: linear-gradient(180deg,rgba(0,0,0,.36),transparent 35%,rgba(0,0,0,.82)); }
        .division-card-top { position: absolute; top: 17px; left: 17px; right: 17px; display: flex; justify-content: space-between; align-items: center; color: #ffdf65; }
        .division-card-top b { color: rgba(255,255,255,.78); font: 700 11px var(--font-space); letter-spacing: 1px; }
        .division-card-copy { position: absolute; left: 20px; right: 55px; bottom: 20px; display: flex; flex-direction: column; gap: 7px; }
        .division-card-copy small { color: rgba(255,255,255,.64); font-size: 8px; font-weight: 900; letter-spacing: 1.4px; }
        .division-card-copy strong { font: 800 21px/1.15 var(--font-space); }
        .division-card-copy em { color: #ffdf65; font-size: 10px; font-style: normal; font-weight: 800; }
        .division-card-open { width: 37px; height: 37px; position: absolute; right: 17px; bottom: 20px; display: grid; place-items: center; border-radius: 50%; color: #272821; background: #f5d64e; transition: transform .35s; }
        .division-card.active .division-card-open { transform: rotate(45deg); }
        .division-controls { position: relative; z-index: 3; display: flex; align-items: center; justify-content: center; gap: 20px; margin: -1px auto 23px; }
        .division-arrow { width: 39px; height: 39px; display: grid; place-items: center; border: 1px solid #dedbd0; border-radius: 50%; color: #383a34; background: #fff; transition: .25s; }
        .division-arrow:hover { color: #25251f; border-color: #e5c83e; background: #ffe36a; transform: scale(1.08); }
        .division-dots { display: flex; align-items: center; gap: 7px; }
        .division-dots button { width: 7px; height: 7px; padding: 0; border: 0; border-radius: 20px; background: #cfcec5; transition: .35s; }
        .division-dots button.active { width: 25px; background: #d8b92e; box-shadow: 0 0 12px rgba(216,185,46,.4); }
        .division-picker { position: relative; z-index: 3; display: flex; justify-content: center; flex-wrap: wrap; gap: 9px; max-width: 1050px; margin: 0 auto; }
        .division-pill { min-height: 42px; display: flex; align-items: center; gap: 9px; padding: 0 13px; border: 1px solid #e2e0d6; border-radius: 12px; color: #6d6e67; background: rgba(255,255,255,.8); transition: transform .3s,border-color .3s,background .3s,box-shadow .3s; }
        .division-pill:hover { transform: translateY(-3px); border-color: #d8bd42; }
        .division-pill.active { border-color: #e4c642; color: #292a25; background: #ffe477; box-shadow: 0 7px 20px rgba(216,185,46,.2); }
        .division-pill-icon { display: grid; place-items: center; color: #a18a2d; }
        .division-pill-name { font-size: 10px; font-weight: 900; }
        .division-pill-count { color: #a0a096; font-size: 9px; font-weight: 800; }
        .division-pill.active .division-pill-count { color: #6e5c18; }
        .gallery-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 17px; margin-bottom: 30px; }
        .toolbar-label { color: #a0a097; font-size: 9px; font-weight: 900; letter-spacing: 1.4px; }
        .toolbar-label strong { margin-left: 7px; color: #484a43; }
        .category-button {
          min-height: 37px;
          padding: 0 12px;
          border: 1px solid #e2e2dc;
          border-radius: 9px;
          display: flex;
          align-items: center;
          gap: 8px;
          color: #737570;
          background: rgba(255,255,255,.85);
          font-size: 10px;
          font-weight: 800;
          transition: .25s;
        }
        .category-button span { color: #a1a29c; font-size: 9px; }
        .category-button:hover { border-color: #dfc34a; transform: translateY(-3px); }
        .category-button.active { border-color: var(--yellow); color: #292929; background: var(--yellow); box-shadow: 0 6px 17px rgba(220,183,35,.2); }
        .category-button.active span { color: #5e501a; }
        .search-box { width: 230px; height: 41px; padding: 0 12px; border: 1px solid #e3e3dd; border-radius: 10px; display: flex; align-items: center; gap: 9px; color: #9a9b95; background: rgba(255,255,255,.9); transition: .25s; }
        .search-box:focus-within { border-color: #d9bb3a; box-shadow: 0 0 0 4px rgba(245,204,40,.13); }
        .search-box input { width: 100%; min-width: 0; border: 0; outline: 0; color: #333; background: transparent; font-size: 11px; }
        .search-box button { border: 0; padding: 0; display: grid; place-items: center; color: #888; background: transparent; }

        .masonry-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); grid-auto-rows: 125px; gap: 18px; perspective: 1200px; }
        .gallery-card {
          min-width: 0;
          position: relative;
          overflow: hidden;
          border-radius: 17px;
          background: #deded7;
          box-shadow: 0 8px 22px rgba(30,30,25,.07);
          animation: cardEnter .7s both;
          animation-delay: calc(var(--card-index) * 65ms);
          transform: perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));
          transition: transform .2s ease, box-shadow .35s;
        }
        .gallery-card:hover { box-shadow: 0 22px 42px rgba(30,30,25,.17); z-index: 2; }
        .card-0,.card-2,.card-4 { grid-row: span 3; }
        .card-1,.card-3,.card-5 { grid-row: span 2; }
        .image-open { width: 100%; height: 100%; padding: 0; border: 0; position: relative; display: block; text-align: left; background: transparent; overflow: hidden; }
        .image-open img { width: 100%; height: 100%; position: absolute; inset: 0; object-fit: cover; transition: transform .85s cubic-bezier(.2,.75,.25,1), filter .5s; }
        .gallery-card:hover .image-open img { transform: scale(1.1); filter: saturate(1.12); }
        .card-shade { position: absolute; inset: 0; background: linear-gradient(180deg,rgba(0,0,0,.35),transparent 34%,transparent 48%,rgba(0,0,0,.78)); transition: .35s; }
        .gallery-card:hover .card-shade { background: linear-gradient(180deg,rgba(0,0,0,.43),transparent 28%,rgba(0,0,0,.1) 50%,rgba(0,0,0,.86)); }
        .card-top { position: absolute; top: 15px; left: 15px; right: 15px; display: flex; align-items: center; justify-content: space-between; }
        .card-top span { max-width: 75%; padding: 7px 10px; overflow: hidden; border-radius: 7px; color: #262626; background: rgba(255,224,91,.96); font-size: 9px; font-weight: 900; text-overflow: ellipsis; white-space: nowrap; }
        .card-top b { color: white; font-family: var(--font-space); font-size: 11px; }
        .card-bottom { position: absolute; right: 17px; bottom: 18px; display: flex; align-items: center; justify-content: flex-end; color: white; }
        .card-bottom i { width: 36px; height: 36px; flex-shrink: 0; border-radius: 50%; display: grid; place-items: center; color: #222; background: var(--yellow); font-style: normal; transition: .3s; }
        .gallery-card:hover .card-bottom i { transform: rotate(45deg) scale(1.08); }
        .card-line { position: absolute; bottom: 0; left: 0; width: 0; height: 4px; background: var(--yellow); transition: width .45s; }
        .gallery-card:hover .card-line { width: 100%; }

        .skeleton { border-radius: 17px; background: linear-gradient(100deg,#e7e7e0 20%,#fafaf4 40%,#e7e7e0 60%); background-size: 200% 100%; animation: shimmer 1.4s infinite; }
        .skeleton-0 { grid-row: span 3; }
        .skeleton-1 { grid-row: span 2; }
        .skeleton-2 { grid-row: span 3; }
        .empty-state { min-height: 330px; padding: 40px; border: 1px dashed #d5d5cd; border-radius: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; background: rgba(255,255,255,.55); }
        .empty-state > div { width: 68px; height: 68px; border-radius: 22px; display: grid; place-items: center; color: #8d791f; background: #fff2b5; }
        .empty-state h3 { margin: 20px 0 7px; font-family: var(--font-space); font-size: 23px; }
        .empty-state p { margin: 0 0 20px; color: #858780; font-size: 12px; }

        .bottom-banner { min-height: 285px; position: relative; overflow: hidden; padding: 43px 55px; border-radius: 23px; display: flex; align-items: center; justify-content: space-between; gap: 25px; background: var(--yellow); }
        .banner-content { position: relative; z-index: 1; }
        .banner-content > span { font-size: 9px; font-weight: 900; letter-spacing: 2px; }
        .banner-content h2 { margin: 14px 0 10px; font-family: var(--font-space); font-size: clamp(35px,4vw,49px); line-height: 1; letter-spacing: -2px; }
        .banner-content h2 em { color: #6f5c16; font-style: normal; }
        .banner-content p { max-width: 380px; margin: 0; color: #62541f; font-size: 12px; line-height: 1.7; }
        .bottom-banner > button { min-height: 50px; position: relative; z-index: 1; padding: 0 18px; border: 0; border-radius: 11px; display: flex; align-items: center; gap: 10px; color: white; background: #292b2b; font-size: 11px; font-weight: 900; transition: .3s; }
        .bottom-banner > button:hover { transform: translateY(-4px); box-shadow: 0 10px 20px rgba(0,0,0,.17); }
        .banner-orb { position: absolute; width: 350px; height: 350px; top: -160px; right: 20%; border: 1px solid rgba(255,255,255,.35); border-radius: 50%; }
        .banner-sparkle { position: absolute; right: 28%; top: 50%; color: rgba(255,255,255,.2); transform: translateY(-50%) rotate(-15deg); animation: slowSpin 25s linear infinite; }

        .gallery-footer { min-height: 100px; display: flex; align-items: center; justify-content: space-between; gap: 15px; color: #989991; font-size: 9px; font-weight: 800; letter-spacing: 1px; }
        .gallery-footer > div { display: flex; align-items: center; gap: 8px; color: #333; font-family: var(--font-space); font-size: 11px; }
        .gallery-footer > div svg { color: #a68d21; }

        .modal-backdrop { position: fixed; z-index: 100; inset: 0; padding: 20px; display: grid; place-items: center; background: rgba(30,31,29,.55); backdrop-filter: blur(12px); animation: fadeIn .2s ease; }
        .upload-modal,.delete-modal { width: min(100%,530px); max-height: 90vh; overflow-y: auto; padding: 29px; border: 1px solid rgba(255,255,255,.7); border-radius: 23px; background: rgba(255,255,255,.97); box-shadow: 0 30px 100px rgba(0,0,0,.25); animation: modalIn .35s cubic-bezier(.2,.8,.2,1); }
        .modal-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 23px; }
        .modal-eyebrow { display: flex; align-items: center; justify-content: center; gap: 7px; color: #9e8521; font-size: 9px; font-weight: 900; letter-spacing: 1.7px; }
        .modal-header h2,.delete-modal h2 { margin: 9px 0 5px; font-family: var(--font-space); font-size: 29px; letter-spacing: -1px; }
        .modal-header h2 span { color: #c3a326; }
        .modal-header p { margin: 0; color: #898a84; font-size: 11px; }
        .modal-close { width: 36px; height: 36px; border: 0; border-radius: 10px; display: grid; place-items: center; color: #555; background: #f1f1ed; transition: .2s; }
        .modal-close:hover { color: #222; background: var(--yellow); transform: rotate(90deg); }
        .drop-zone { min-height: 190px; padding: 22px; border: 1.5px dashed #d8d8ce; border-radius: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; background: #fafaf7; cursor: pointer; transition: .25s; }
        .drop-zone:hover,.drop-zone.drag-active { border-color: #d5b52e; background: #fffbea; transform: scale(1.01); }
        .drop-icon { width: 49px; height: 49px; border-radius: 15px; display: grid; place-items: center; color: #7f6916; background: #fff0a8; }
        .drop-zone h3 { margin: 13px 0 6px; font-family: var(--font-space); font-size: 15px; line-height: 1.5; }
        .drop-zone h3 span { color: #a68c20; }
        .drop-zone p { margin: 0; color: #999a93; font-size: 9px; }
        .drop-zone > b { margin-top: 13px; padding: 8px 12px; border-radius: 8px; display: flex; align-items: center; gap: 7px; color: #38372e; background: var(--yellow); font-size: 10px; }
        .form-field { margin-top: 19px; }
        .form-field label { display: block; margin-bottom: 8px; color: #777970; font-size: 9px; font-weight: 900; letter-spacing: 1.2px; }
        .form-field input,.form-field select { width: 100%; height: 44px; padding: 0 12px; border: 1px solid #e5e5de; border-radius: 9px; outline: 0; color: #333; background: #fbfbf9; font-size: 11px; transition: .2s; }
        .form-field input:focus,.form-field select:focus { border-color: #d8bd40; box-shadow: 0 0 0 3px rgba(245,204,40,.13); }
        .preview-section { margin-top: 22px; }
        .preview-heading { display: flex; justify-content: space-between; margin-bottom: 11px; font-size: 9px; font-weight: 900; letter-spacing: 1px; }
        .preview-heading strong { color: #a28a24; letter-spacing: 0; }
        .preview-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 9px; }
        .preview-item { min-width: 0; position: relative; }
        .preview-item img { width: 100%; height: 76px; border-radius: 9px; object-fit: cover; }
        .preview-item button { width: 22px; height: 22px; position: absolute; top: 5px; right: 5px; border: 0; border-radius: 50%; display: grid; place-items: center; color: white; background: rgba(30,30,30,.75); }
        .preview-item span { display: block; margin-top: 5px; overflow: hidden; color: #777; font-size: 8px; text-overflow: ellipsis; white-space: nowrap; }
        .modal-actions,.delete-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 25px; }
        .cancel-button,.submit-button,.delete-confirm-button { min-height: 43px; padding: 0 16px; border: 0; border-radius: 10px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 10px; font-weight: 900; transition: .2s; }
        .cancel-button { color: #555; background: #f0f0ec; }
        .cancel-button:hover { background: #e5e5df; }
        .submit-button { color: #262626; background: var(--yellow); }
        .submit-button:hover { box-shadow: 0 7px 17px rgba(220,183,35,.2); transform: translateY(-2px); }
        .spinner { width: 15px; height: 15px; border: 2px solid rgba(0,0,0,.2); border-top-color: #222; border-radius: 50%; animation: spin .7s linear infinite; }

        .delete-modal { width: min(100%,390px); padding: 32px; text-align: center; }
        .delete-icon { width: 60px; height: 60px; margin: 0 auto 19px; border-radius: 19px; display: grid; place-items: center; color: #c64b3e; background: #fff0ed; }
        .delete-modal h2 { font-size: 25px; }
        .delete-modal p { margin: 10px 0 0; color: #82837d; font-size: 11px; line-height: 1.8; }
        .delete-modal p strong { color: #333; }
        .delete-actions { margin-top: 24px; }
        .delete-actions > button { flex: 1; }
        .delete-confirm-button { color: white; background: #d64e42; }
        .delete-confirm-button:hover { background: #b83b31; }

        /*
         * The customer site has its own fixed navigation header.
         * Keep the lightbox content below that header instead of allowing
         * the title / close button to slide underneath it.
         */
        .viewer-backdrop {
          --sb-site-header-height: 64px;
          position: fixed;
          z-index: 110;
          inset: 0;
          padding: calc(var(--sb-site-header-height) + 4px) 25px 6px;
          display: grid;
          place-items: start center;
          overflow-y: auto;
          background: rgba(27,28,27,.95);
          backdrop-filter: blur(12px);
          animation: fadeIn .2s;
        }
        .viewer-content {
          width: min(100%,1100px);
          min-width: 0;
          margin: 0 auto;
        }
        .viewer-topbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 42px; margin-bottom: 8px; color: white; }
        .viewer-topbar span { color: var(--yellow); font-size: 9px; font-weight: 900; letter-spacing: 1.6px; text-transform: uppercase; }
        .viewer-topbar h3 { margin: 5px 0 0; font-family: var(--font-space); font-size: 19px; }
        .viewer-close { width: 42px; height: 42px; border: 1px solid rgba(255,255,255,.2); border-radius: 50%; display: grid; place-items: center; color: white; background: rgba(255,255,255,.08); transition: .2s; }
        .viewer-close:hover { color: #222; background: var(--yellow); transform: rotate(90deg); }
        .viewer-image-wrap { height: min(680px, 68vh, calc(100dvh - var(--sb-site-header-height) - 92px)); min-height: 180px; position: relative; display: flex; justify-content: center; align-items: center; overflow: hidden; border-radius: 15px; background: #171818; }
        .viewer-image-wrap img { width: 100%; height: 100%; object-fit: contain; }
        .viewer-arrow { width: 46px; height: 46px; position: absolute; z-index: 2; top: 50%; border: 0; border-radius: 50%; display: grid; place-items: center; color: #222; background: var(--yellow); transform: translateY(-50%); transition: .2s; }
        .viewer-arrow:hover { transform: translateY(-50%) scale(1.1); }
        .viewer-prev { left: 18px; }
        .viewer-next { right: 18px; }
        .viewer-footer { min-height: 55px; display: flex; justify-content: space-between; align-items: center; gap: 12px; color: rgba(255,255,255,.6); font-size: 9px; font-weight: 900; letter-spacing: 1px; }

        .toast { position: fixed; z-index: 150; right: 25px; bottom: 25px; min-height: 52px; padding: 0 17px; border: 1px solid #e9e9e1; border-radius: 13px; display: flex; align-items: center; gap: 11px; color: #333; background: white; box-shadow: 0 12px 35px rgba(0,0,0,.12); font-size: 11px; font-weight: 800; animation: toastIn .3s; }
        .toast > span { width: 27px; height: 27px; border-radius: 50%; display: grid; place-items: center; color: #333; background: var(--yellow); }
        .toast.error > span { color: white; background: #d64e42; }

        @keyframes revealUp { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes cardEnter { from { opacity: 0; transform: translateY(25px) scale(.97); } to { opacity: 1; } }
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes iconFloat { 0%,100% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-4px) rotate(-3deg); } }
        @keyframes pulse { 0%,100% { box-shadow: 0 0 0 4px rgba(142,182,108,.15); } 50% { box-shadow: 0 0 0 8px rgba(142,182,108,.03); } }
        @keyframes ambientFloat { from { transform: translate3d(0,0,0) scale(1); } to { transform: translate3d(-35px,45px,0) scale(1.15); } }
        @keyframes orbit { to { transform: rotate(360deg); } }
        @keyframes slowSpin { to { transform: translateY(-50%) rotate(345deg); } }
        @keyframes shimmer { to { background-position: -200% 0; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes modalIn { from { opacity: 0; transform: translateY(22px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes toastIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin { to { transform: rotate(360deg); } }

        @media (min-width:1500px) {
          .gallery-page { padding-left: max(5.5%,calc((100% - 1450px)/2)); padding-right: max(5.5%,calc((100% - 1450px)/2)); }
        }

        @media (max-width:1100px) {
          .division-card { width: min(300px,48vw); transform: translateX(calc(-50% + var(--division-offset) * 150px)) scale(var(--division-scale)) rotateY(calc(var(--division-offset) * -8deg)); }
          .division-stage { height: 300px; }
          .division-card { height: 250px; }

          .gallery-page { padding-left: 4%; padding-right: 4%; }
          .hero-section { gap: 5%; }
          .hero-image-frame { height: 380px; }
          .stats-section { grid-template-columns: repeat(2,1fr); margin-bottom: 85px; }
          .masonry-grid { gap: 13px; }
        }

        @media (max-width:760px) {
          .gallery-header { min-height: 75px; }
          .header-right { gap: 10px; }
          .live-indicator { display: none; }
          .header-upload { height: 39px; padding: 0 11px; }
          .hero-section { grid-template-columns: 1fr; gap: 48px; padding: 55px 0 65px; }
          .hero-copy h1 { font-size: clamp(45px,10vw,67px); letter-spacing: -2.5px; }
          .hero-index { margin-top: 38px; }
          .hero-image-frame { height: 360px; transform: none; }
          .floating-sticker { left: 12px; bottom: 18px; }
          .stats-section { gap: 10px; margin-bottom: 75px; }
          .stat-card { min-height: 95px; padding: 12px; gap: 9px; }
          .stat-icon { width: 36px; height: 36px; }
          .stat-card span { font-size: 8px; }
          .stat-card strong { font-size: 21px; }
          .section-heading { align-items: flex-start; }
          .collection-count { display: none; }
          .gallery-toolbar { align-items: stretch; }
          .category-list { width: 100%; }
          .search-box { width: 100%; }
          .masonry-grid { grid-template-columns: repeat(2,minmax(0,1fr)); grid-auto-rows: 125px; gap: 11px; }
          .card-0,.card-2,.card-4 { grid-row: span 3; }
          .card-1,.card-3,.card-5 { grid-row: span 2; }
          .card-bottom { right: 12px; bottom: 13px; }
          .card-bottom i { width: 29px; height: 29px; }
          .bottom-banner { min-height: 300px; padding: 30px; flex-direction: column; align-items: flex-start; justify-content: center; }
          .banner-content + button { margin-top: 7px; }
          .gallery-footer { min-height: 90px; flex-wrap: wrap; justify-content: center; text-align: center; padding: 20px 0; }
          .gallery-footer > span { width: 100%; }
        }

        @media (max-width:480px) {
          .gallery-page { padding-left: 17px; padding-right: 17px; }
          .brand-name { font-size: 11px; }
          .brand-subtitle { font-size: 8px; }
          .brand-icon { width: 38px; height: 38px; }
          .header-upload { width: 40px; justify-content: center; padding: 0; }
          .header-upload span { display: none; }
          .hero-section { padding-top: 43px; }
          .hero-copy > p { font-size: 13px; }
          .hero-image-frame { height: 290px; border-radius: 18px; }
          .hero-bottom { left: 17px; right: 17px; bottom: 18px; }
          .hero-bottom h3 { font-size: 18px; }
          .floating-sticker { padding: 10px 12px; }
          .floating-sticker > div { width: 32px; height: 32px; }
          .stats-section { gap: 8px; }
          .stat-card { min-height: 84px; padding: 9px; border-radius: 12px; }
          .stat-icon { width: 30px; height: 30px; border-radius: 9px; }
          .stat-icon svg { width: 16px; height: 16px; }
          .stat-card span { font-size: 7px; letter-spacing: .5px; }
          .stat-card strong { margin-top: 5px; font-size: 18px; }
          .stat-arrow { display: none; }
          .section-heading h2 { font-size: 35px; }
          .section-heading p { font-size: 11px; }
          .category-list { gap: 6px; }
          .category-button { min-height: 33px; padding: 0 9px; font-size: 9px; }
          .masonry-grid { grid-auto-rows: 100px; gap: 8px; }
          .card-bottom h3 { font-size: 11px; }
          .card-bottom small { font-size: 8px; }
          .card-top { top: 10px; left: 9px; right: 9px; }
          .card-top span { padding: 6px 7px; font-size: 7px; }
          .card-top b { font-size: 9px; }
          .card-bottom i { width: 25px; height: 25px; }
          .card-bottom i svg { width: 15px; }
          .bottom-banner { padding: 25px 20px; }
          .banner-content h2 { font-size: 38px; }
          .upload-modal { padding: 20px; }
          .preview-grid { grid-template-columns: repeat(3,1fr); }
          .modal-actions { flex-direction: column-reverse; }
          .modal-actions button { width: 100%; }
          .viewer-backdrop { --sb-site-header-height: 64px; padding: calc(var(--sb-site-header-height) + 3px) 12px 6px; }
          .viewer-topbar { min-height: 38px; margin-bottom: 7px; }
          .viewer-image-wrap { height: min(60vh, calc(100dvh - var(--sb-site-header-height) - 88px)); min-height: 170px; }
          .viewer-arrow { width: 36px; height: 36px; }
          .viewer-prev { left: 8px; }
          .viewer-next { right: 8px; }
          .viewer-footer { font-size: 7px; }
          .toast { left: 15px; right: 15px; bottom: 15px; }
        }

        @media (hover:none) {
          .gallery-card { transform: none !important; }
        }

        @media (max-width: 600px) {
          .division-explorer { margin: 30px -2px 28px; padding: 25px 12px 20px; border-radius: 19px; }
          .division-heading { padding: 0 7px; }
          .division-heading p { max-width: 245px; font-size: 10px; line-height: 1.6; }
          .division-counter strong { font-size: 23px; }
          .division-stage { height: 255px; }
          .division-card { width: min(245px,66vw); height: 220px; transform: translateX(calc(-50% + var(--division-offset) * 105px)) scale(var(--division-scale)) rotateY(calc(var(--division-offset) * -7deg)); }
          .division-card-copy strong { font-size: 17px; }
          .division-card-copy { left: 15px; bottom: 15px; }
          .division-card-open { right: 13px; bottom: 15px; width: 32px; height: 32px; }
          .division-picker { gap: 7px; }
          .division-pill { min-height: 37px; padding: 0 9px; gap: 6px; border-radius: 10px; }
          .division-pill-name { font-size: 9px; }
          .division-pill-count { font-size: 8px; }
          .toolbar-label { font-size: 8px; }
        }

        @media (prefers-reduced-motion:reduce) {
          *,*::before,*::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }

        /* DEVICE-ADAPTIVE LAYOUT: customer gallery */
        .gallery-page { width:100%; min-width:0; padding-inline:clamp(14px,5.5vw,5.5%); font-size:clamp(13px,.9vw,16px); }
        .gallery-page :is(section,article,div,header,footer) { min-width:0; }
        .gallery-page img { max-width:100%; }
        .gallery-page :is(button,input,select,textarea) { max-width:100%; }
        .gallery-page :is(h1,h2,h3,p,span,strong) { overflow-wrap:anywhere; }
        .gallery-page .hero-copy h1 { font-size:clamp(34px,5.6vw,78px); letter-spacing:clamp(-4px,-.25vw,-1px); }
        .gallery-page .hero-section { gap:clamp(22px,5vw,7%); padding-block:clamp(36px,6vw,75px); }
        .gallery-page .hero-image-frame { height:clamp(230px,37vw,440px); }
        .gallery-page .masonry-grid { grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr)); grid-auto-rows:clamp(90px,10vw,125px); gap:clamp(10px,1.4vw,18px); }
        .gallery-page .division-card { max-width:calc(100vw - 40px); }
        .gallery-page .viewer-image-wrap { max-width:100%; }
        .gallery-page .viewer-image-wrap img { max-width:100%; max-height:calc(100dvh - 150px); object-fit:contain; }
        @media (max-width:900px) {
          .gallery-page .hero-section { grid-template-columns:minmax(0,1fr); }
          .gallery-page .hero-visual { width:100%; }
          .gallery-page .hero-image-frame { height:clamp(250px,55vw,420px); }
          .gallery-page .header-right { gap:12px; }
          .gallery-page .masonry-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
        }
        @media (max-width:640px) {
          .gallery-page { padding-inline:14px; }
          .gallery-page .gallery-header { min-height:64px; gap:10px; flex-wrap:wrap; padding-block:8px; }
          .gallery-page .brand-mark { gap:8px; }
          .gallery-page .brand-icon { width:36px; height:36px; border-radius:11px; }
          .gallery-page .brand-name { font-size:clamp(11px,3.2vw,14px); letter-spacing:.7px; }
          .gallery-page .header-right { width:100%; justify-content:space-between; gap:8px; flex-wrap:wrap; }
          .gallery-page .live-indicator { font-size:9px; }
          .gallery-page .header-upload,.gallery-page .primary-button { min-height:40px; padding-inline:12px; font-size:10px; }
          .gallery-page .hero-section { padding-block:30px 38px; gap:24px; }
          .gallery-page .hero-copy h1 { margin-block:16px 12px; font-size:clamp(34px,10vw,48px); letter-spacing:-1.8px; }
          .gallery-page .hero-copy > p { font-size:clamp(12px,3.4vw,14px); line-height:1.7; }
          .gallery-page .hero-actions { gap:12px; margin-top:20px; }
          .gallery-page .hero-image-frame { height:clamp(220px,68vw,350px); }
          .gallery-page .hero-index { margin-top:28px; }
          .gallery-page .masonry-grid { grid-template-columns:repeat(2,minmax(0,1fr)); grid-auto-rows:clamp(75px,24vw,105px); gap:9px; }
          .gallery-page .gallery-card { border-radius:12px; }
          .gallery-page .card-top { top:8px; left:8px; right:8px; }
          .gallery-page .card-bottom { left:9px; right:9px; bottom:9px; }
          .gallery-page .bottom-banner { padding:22px 16px; }
          .gallery-page .banner-content h2 { font-size:clamp(24px,7vw,36px); }
          .gallery-page .upload-modal { width:min(100%,520px); max-height:88dvh; overflow:auto; padding:16px; }
          .gallery-page .preview-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
          .gallery-page .modal-actions { flex-direction:column-reverse; }
          .gallery-page .modal-actions button { width:100%; }
          .gallery-page .viewer-backdrop { --sb-site-header-height:64px; padding:calc(var(--sb-site-header-height) + 2px) 8px 6px; }
          .gallery-page .viewer-image-wrap { height:min(62dvh,calc(100dvh - 120px)); min-height:150px; }
          .gallery-page .viewer-image-wrap img { max-height:100%; max-width:100%; object-fit:contain; }
          .gallery-page .viewer-arrow { width:34px; height:34px; }
          .gallery-page .viewer-prev { left:5px; }
          .gallery-page .viewer-next { right:5px; }
          .gallery-page .viewer-topbar { min-height:34px; margin-bottom:4px; }
        }
        @media (max-width:380px) {
          .gallery-page .masonry-grid { grid-template-columns:minmax(0,1fr); grid-auto-rows:210px; }
          .gallery-page .division-picker { flex-wrap:wrap; }
          .gallery-page .hero-actions > * { max-width:100%; }
        }
      `}</style>
    </main>
  );
}