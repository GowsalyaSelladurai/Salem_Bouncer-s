
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import Image from "next/image";
import { PACKAGES } from "@/data/mock";
import "@/styles/services-admin.css";

type ServiceItem = {
  id: string;
  slug: string;
  name: string;
  icon: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

const serviceImages = [
  "/images/vip-security.jpg",
  "/images/wedding-security.jpg",
  "/images/stage-decoration.jpg",
  "/images/welcome-staff.jpg",
  "/images/personal-security.jpg",
  "/images/event-security.jpg",
];

/* ANIMATED COUNT-UP */
function AnimatedStat({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const duration = 1100;
    let frame = 0;
    let startTime = 0;

    const animate = (time: number) => {
      if (!startTime) startTime = time;

      const progress = Math.min((time - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);

      setDisplayValue(Math.round(target * eased));

      if (progress < 1) {
        frame = requestAnimationFrame(animate);
      }
    };

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
      setDisplayValue(target);
    } else {
      setDisplayValue(0);
      frame = requestAnimationFrame(animate);
    }

    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{displayValue}</>;
}

export default function ServicesAdmin() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedServiceFilter, setSelectedServiceFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [closingForm, setClosingForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [serviceName, setServiceName] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* FETCH SERVICES */
  useEffect(() => {
    async function fetchServices() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/services");
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load services");
        }

        setServices(result.data);
      } catch (error) {
        console.error("Services loading error:", error);
        setError("Unable to load services from database.");
      } finally {
        setLoading(false);
      }
    }

    fetchServices();
  }, []);

  /* CLEANUP MODAL TIMER */
  useEffect(() => {
    return () => {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
      }
    };
  }, []);

  /* SCROLL REVEAL */
  useEffect(() => {
    if (loading || error) return;

    const cards = document.querySelectorAll(".sbx-admin-services .service-card");

    if (!("IntersectionObserver" in window)) {
      cards.forEach((card) => card.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const card = entry.target as HTMLElement;
            card.classList.add("is-visible");
            observer.unobserve(card);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -35px 0px",
      }
    );

    cards.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [services, filteredServicesLength(services, search, selectedServiceFilter), loading, error]);

  /* SEARCH AND FILTER */
  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        service.name.toLowerCase().includes(searchText) ||
        service.description.toLowerCase().includes(searchText);

      const matchesService =
        selectedServiceFilter === "all" ||
        service.id === selectedServiceFilter;

      return matchesSearch && matchesService;
    });
  }, [services, search, selectedServiceFilter]);

  /* OPEN MODAL */
  function openEditor(name = "", description = "") {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }

    setClosingForm(false);
    setEditing(name || null);
    setServiceName(name);
    setServiceDescription(description);
    setShowForm(true);
  }

  /* ANIMATED MODAL CLOSE */
  function closeEditor() {
    if (saving || closingForm) return;

    setClosingForm(true);

    closeTimer.current = setTimeout(() => {
      setShowForm(false);
      setClosingForm(false);
      setEditing(null);
      setServiceName("");
      setServiceDescription("");
    }, 250);
  }

  /* 3D CARD MOVEMENT */
  function handleCardMove(
    event: ReactPointerEvent<HTMLElement>
  ) {
    if (event.pointerType === "touch") return;

    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const rotateY = ((x / rect.width) - 0.5) * 9;
    const rotateX = (0.5 - y / rect.height) * 9;

    card.style.transform =
      `perspective(1000px) translateY(-8px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.015)`;
  }

  function resetCardMove(
    event: ReactPointerEvent<HTMLElement>
  ) {
    event.currentTarget.style.transform = "";
  }

  /* CREATE SERVICE */
  async function handleSaveService() {
    if (!serviceName.trim() || !serviceDescription.trim()) {
      window.alert("Please enter service name and description.");
      return;
    }

    if (editing) {
      window.alert("Service update functionality will be connected next.");
      return;
    }

    try {
      setSaving(true);

      const slug = serviceName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      if (!slug) {
        window.alert("Please enter a valid service name.");
        return;
      }

      const response = await fetch("/api/services", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          slug,
          name: serviceName.trim(),
          icon: "shield",
          description: serviceDescription.trim(),
          isActive: true,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to save service");
      }

      setServices((previous) => [...previous, result.data]);

      setShowForm(false);
      setServiceName("");
      setServiceDescription("");
      setEditing(null);

      window.alert("Service created successfully!");
    } catch (error) {
      console.error("Save service error:", error);

      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to save service."
      );
    } finally {
      setSaving(false);
    }
  }

  const activeServices = services.filter(
    (service) => service.isActive
  ).length;

  const categories = new Set(
    services.map((service) => service.slug)
  ).size;

  const stats = [
    ["Total Services", services.length, "✦"],
    ["Active Services", activeServices, "✓"],
    ["Packages", PACKAGES.length, "◇"],
    ["Categories", categories, "▦"],
  ] as const;

  return (
    <div className="sbx-admin-services">

      {/* HEADER */}
      <div className="services-heading">
        <div>
          <div className="text-xs font-bold tracking-[3px] text-[#bd9859]">
            SALEM BOUNCERS / MANAGEMENT
          </div>

          <h1 className="services-title mt-2">
            Services Management
          </h1>

          <p className="services-subtitle">
            Manage your services and packages from one place.
          </p>
        </div>

        <button
          className="gold-btn"
          onClick={() => openEditor()}
        >
          + Add New Service
        </button>
      </div>

      {/* ANIMATED STATS */}
      <div className="services-stats">
        {stats.map(([label, value, icon], index) => (
          <div
            className="stat-card"
            key={label}
            style={{ animationDelay: `${index * 120}ms` }}
          >
            <div className="flex items-center justify-between">
              <span className="stat-label">{label}</span>
              <span className="text-xl text-[#bd9859]">{icon}</span>
            </div>

            <div className="stat-value">
              <AnimatedStat value={value} />
            </div>
          </div>
        ))}
      </div>

      {/* SERVICES */}
      <section>
        <div className="section-heading">
          <div>
            <h2>Service Categories</h2>
            <p className="services-subtitle">
              Explore and manage all available services.
            </p>
          </div>

          <span className="rounded-full bg-[#f7f0e3] px-4 py-2 text-xs font-bold text-[#99743c]">
            {filteredServices.length} Services
          </span>
        </div>

        {/* SEARCH AND FILTER */}
        <div className="mb-5 flex flex-wrap items-center gap-3">

          <input
            className="service-search"
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="service-search"
            value={selectedServiceFilter}
            onChange={(e) => setSelectedServiceFilter(e.target.value)}
            aria-label="Filter services"
          >
            <option value="all">All Services</option>

            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="action-btn edit-btn"
            onClick={() => {
              setSearch("");
              setSelectedServiceFilter("all");
            }}
          >
            Clear Filter
          </button>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="py-10 text-center text-sm text-gray-500">
            Loading services from database...
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-700">
            {error}
          </div>
        )}

        {/* SERVICE CARDS */}
        {!loading && !error && (
          <div className="service-grid">
            {filteredServices.map((service, index) => (
              <article
                className="service-card"
                key={service.id}
                onPointerMove={handleCardMove}
                onPointerLeave={resetCardMove}
              >
                <div className="service-image">
                  <Image
                    src={serviceImages[index % serviceImages.length]}
                    alt={service.name}
                    fill
                    sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw"
                  />

                  <span className="service-number">
                    SERVICE {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="service-content">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-2xl">
                      {service.icon}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                        service.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {service.isActive ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </div>

                  <h3 className="service-name">
                    {service.name}
                  </h3>

                  <p className="service-description">
                    {service.description}
                  </p>

                  <div className="service-actions">
                    <button
                      className="action-btn edit-btn"
                      onClick={() =>
                        openEditor(
                          service.name,
                          service.description
                        )
                      }
                    >
                      ✎ Edit
                    </button>

                    <button
                      className="action-btn delete-btn"
                      onClick={() =>
                        window.alert(
                          "Delete functionality will be connected during backend development."
                        )
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && !error && filteredServices.length === 0 && (
          <div className="rounded-xl border border-dashed p-10 text-center text-sm text-gray-500">
            No services found.
          </div>
        )}
      </section>

      {/* PACKAGES */}
      <section className="mt-12">
        <div className="section-heading">
          <div>
            <h2>Service Packages</h2>
            <p className="services-subtitle">
              Available packages and pricing overview.
            </p>
          </div>

          <span className="rounded-full bg-[#f7f0e3] px-4 py-2 text-xs font-bold text-[#99743c]">
            {PACKAGES.length} Packages
          </span>
        </div>

        <div className="package-grid">
          {PACKAGES.map((pkg, index) => (
            <div className="package-card" key={pkg.name}>
              <div className="text-xs font-bold tracking-[2px] text-[#bd9859]">
                PACKAGE 0{index + 1}
              </div>

              <h3 className="package-name mt-3">
                {pkg.name}
              </h3>

              <div className="package-price">
                {pkg.price}
              </div>

              <p className="package-detail">
                {pkg.detail}
              </p>

              <div className="mt-5 border-t border-[#eadfc9] pt-4 text-xs font-bold text-[#99743c]">
                ✦ PREMIUM SERVICE PACKAGE
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ANIMATED MODAL */}
      {showForm && (
        <div
          className={`sbx-modal-overlay ${closingForm ? "is-closing" : ""}`}
          onClick={closeEditor}
        >
          <div
            className={`sbx-modal-box ${closingForm ? "is-closing" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <h2
                id="service-modal-title"
                className="text-xl font-bold"
              >
                {editing ? "Edit Service" : "Add New Service"}
              </h2>

              <button
                onClick={closeEditor}
                className="sbx-modal-close"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <label className="mb-2 block text-xs font-bold">
              Service Name
            </label>

            <input
              className="mb-5 w-full rounded-xl border p-3 text-sm outline-none focus:border-[#bd9859]"
              placeholder="Enter service name"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
            />

            <label className="mb-2 block text-xs font-bold">
              Description
            </label>

            <textarea
              className="mb-5 min-h-28 w-full rounded-xl border p-3 text-sm outline-none focus:border-[#bd9859]"
              placeholder="Enter service description"
              value={serviceDescription}
              onChange={(e) => setServiceDescription(e.target.value)}
            />

            <div className="flex gap-3">
              <button
                className="gold-btn flex-1"
                onClick={handleSaveService}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editing
                    ? "Update Service"
                    : "Create Service"}
              </button>

              <button
                className="rounded-xl border px-5 text-sm font-bold"
                onClick={closeEditor}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

/* Used to refresh scroll reveal when the visible list changes */
function filteredServicesLength(
  services: ServiceItem[],
  search: string,
  selectedServiceFilter: string
) {
  const query = search.trim().toLowerCase();

  return services.filter((service) => {
    const matchesSearch =
      service.name.toLowerCase().includes(query) ||
      service.description.toLowerCase().includes(query);

    const matchesFilter =
      selectedServiceFilter === "all" ||
      service.id === selectedServiceFilter;

    return matchesSearch && matchesFilter;
  }).length;
}
