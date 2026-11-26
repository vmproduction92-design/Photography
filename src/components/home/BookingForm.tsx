"use client";

import { useId, useState, useRef, type FormEvent } from "react";
import { services } from "./siteContent";

const ADMIN_PHONE = "919099292884";

export function BookingForm({ initialService }: { initialService?: string }) {
  const formId = useId();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    service: initialService || services[0]?.title || "Wedding photography",
    eventDate: "",
    location: "",
    message: "",
  });

  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState("");

  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);

  const buildWhatsAppMessage = () => {
    const name = formData.name.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    const service = formData.service.trim() || services[0]?.title || "Wedding photography";
    const date = formData.eventDate ? formData.eventDate : "Not specified";
    const location = formData.location.trim() ? formData.location.trim() : "Not specified";
    const message = formData.message.trim() ? formData.message.trim() : "None";

    return (
      `New Booking Inquiry\n\n` +
      `Hello! I would like to enquire about your photography services.\n\n` +
      `Full Name: ${name}\n` +
      `Email: ${email}\n` +
      `Phone: ${phone}\n` +
      `Service: ${service}\n` +
      `Event Date: ${date}\n` +
      `Location: ${location}\n\n` +
      `About Your Day:\n` +
      `${message}`
    );
  };

  const validateForm = () => {
    const name = formData.name.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[\d\s+\-()]{7,20}$/;

    if (!name) {
      nameInputRef.current?.focus();
      return "Please enter your full name.";
    }

    if (!email) {
      emailInputRef.current?.focus();
      return "Please enter your email address.";
    }

    if (!emailRegex.test(email)) {
      emailInputRef.current?.focus();
      return "Please enter a valid email address (e.g. name@domain.com).";
    }

    if (!phone) {
      phoneInputRef.current?.focus();
      return "Please enter your phone or WhatsApp number.";
    }

    if (!phoneRegex.test(phone)) {
      phoneInputRef.current?.focus();
      return "Please enter a valid phone number (at least 7 digits).";
    }

    if (!formData.service.trim()) {
      return "Please select a service.";
    }

    return null;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    const error = validateForm();
    if (error) {
      setValidationError(error);
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);

    const messageText = buildWhatsAppMessage();
    const targetUrl = `https://wa.me/${ADMIN_PHONE}?text=${encodeURIComponent(messageText)}`;
    setWhatsappUrl(targetUrl);

    // Open WhatsApp in a new tab
    if (typeof window !== "undefined") {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }

    setIsSubmitting(false);
    setIsSubmitted(true);
  };

  const handleReset = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      service: initialService || services[0]?.title || "Wedding photography",
      eventDate: "",
      location: "",
      message: "",
    });
    setValidationError(null);
    setIsSubmitted(false);
    setWhatsappUrl("");
  };

  if (isSubmitted) {
    return (
      <div className="booking-card booking-card--success" role="status" aria-live="polite">
        <div className="booking-success-icon" aria-hidden="true">✓</div>
        <h3 className="booking-success-title">Enquiry Ready on WhatsApp</h3>
        <p className="booking-success-desc">
          Thank you, <strong>{formData.name}</strong>. WhatsApp has been opened with your pre-filled inquiry for <em>{formData.service}</em>.
          If it didn&apos;t open automatically, click the button below to continue to WhatsApp.
        </p>

        <div className="booking-success-actions">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="primary-link booking-wa-btn"
          >
            Open in WhatsApp <span>↗</span>
          </a>
          <button
            type="button"
            onClick={handleReset}
            className="booking-secondary-btn"
          >
            Book Another Date
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="booking-card booking-form" onSubmit={handleSubmit} noValidate>
      <div className="booking-form-header">
        <span className="booking-badge">Reserve a Date</span>
        <h3 className="booking-form-title">Service Booking Form</h3>
        <p className="booking-form-subtitle">Share your celebration details and we will check availability.</p>
      </div>

      {validationError && (
        <div className="booking-error-alert" role="alert">
          <span aria-hidden="true">!</span>
          <p>{validationError}</p>
        </div>
      )}

      <div className="booking-grid">
        <div className="booking-field">
          <label htmlFor={`${formId}-name`}>Full Name <span aria-hidden="true">*</span></label>
          <input
            ref={nameInputRef}
            id={`${formId}-name`}
            type="text"
            required
            placeholder="e.g. Sarah Jenkins"
            value={formData.name}
            onChange={(e) => {
              setFormData({ ...formData, name: e.target.value });
              if (validationError) setValidationError(null);
            }}
          />
        </div>

        <div className="booking-field">
          <label htmlFor={`${formId}-email`}>Email Address <span aria-hidden="true">*</span></label>
          <input
            ref={emailInputRef}
            id={`${formId}-email`}
            type="email"
            required
            placeholder="e.g. sarah@example.com"
            value={formData.email}
            onChange={(e) => {
              setFormData({ ...formData, email: e.target.value });
              if (validationError) setValidationError(null);
            }}
          />
        </div>

        <div className="booking-field">
          <label htmlFor={`${formId}-phone`}>Phone / WhatsApp <span aria-hidden="true">*</span></label>
          <input
            ref={phoneInputRef}
            id={`${formId}-phone`}
            type="tel"
            required
            placeholder="e.g. +91 98765 43210"
            value={formData.phone}
            onChange={(e) => {
              setFormData({ ...formData, phone: e.target.value });
              if (validationError) setValidationError(null);
            }}
          />
        </div>

        <div className="booking-field">
          <label htmlFor={`${formId}-service`}>Service <span aria-hidden="true">*</span></label>
          <select
            id={`${formId}-service`}
            required
            value={formData.service}
            onChange={(e) => {
              setFormData({ ...formData, service: e.target.value });
              if (validationError) setValidationError(null);
            }}
          >
            {initialService && !services.some((service) => service.title === initialService) && <option value={initialService}>{initialService}</option>}
            {services.map((s) => (
              <option key={s.title} value={s.title}>
                {s.title}
              </option>
            ))}
          </select>
        </div>

        <div className="booking-field">
          <label htmlFor={`${formId}-date`}>Event Date</label>
          <input
            id={`${formId}-date`}
            type="date"
            value={formData.eventDate}
            onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
          />
        </div>

        <div className="booking-field">
          <label htmlFor={`${formId}-location`}>Location / Venue</label>
          <input
            id={`${formId}-location`}
            type="text"
            placeholder="e.g. Mumbai / Udaipur"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          />
        </div>

        <div className="booking-field booking-field--full">
          <label htmlFor={`${formId}-message`}>Tell us about your day</label>
          <textarea
            id={`${formId}-message`}
            rows={3}
            placeholder="How would you describe your vision, schedule, or aesthetic preferences?"
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          />
        </div>
      </div>

      <div className="booking-footer">
        <button
          type="submit"
          className="primary-link booking-submit-btn"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span>Opening WhatsApp...</span>
          ) : (
            <>
              <span>Request Booking</span>
              <span>↗</span>
            </>
          )}
        </button>
        <span className="booking-privacy-note">
          Direct inquiry · Opens in WhatsApp · No spam
        </span>
      </div>
    </form>
  );
}
