"use client";

import Image from "next/image";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import type {
  FieldErrors,
  UseFormRegisterReturn,
} from "react-hook-form";
import type {
  FormEvent,
  InputHTMLAttributes,
  ReactNode,
} from "react";
import {
  enquiryTypes,
  propertyEnquirySchema,
  siteVisitSchema,
  siteVisitTimeSlots,
} from "@/features/projects/plot-lead-schema";
import type {
  PropertyEnquiryValues,
  SiteVisitValues,
} from "@/features/projects/plot-lead-schema";
import { momithaProject, type PlotRecord } from "@/features/projects/momitha-data";

export type PlotLeadKind = "enquiry" | "visit";

interface PlotLeadModalProps {
  kind: PlotLeadKind;
  plot: PlotRecord;
  onClose: () => void;
}

interface SubmissionResponse {
  error?: string;
  success?: string;
  whatsappUrl?: string;
}

const enquiryTypeLabels: Record<(typeof enquiryTypes)[number], string> = {
  plot_information: "Plot information",
  area_information: "Brochure area",
  booking_process: "Booking process",
  other: "Other",
};

const timeLabels: Record<(typeof siteVisitTimeSlots)[number], string> = {
  "09:00": "9:00 AM",
  "11:00": "11:00 AM",
  "14:00": "2:00 PM",
  "16:00": "4:00 PM",
};

function todayLocal(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function FieldError({ message }: { message?: string }) {
  return message ? <span className="lead-field-error" role="alert">{message}</span> : null;
}

function getFieldError<T extends Record<string, unknown>>(
  errors: FieldErrors<T>,
  name: keyof T,
): string | undefined {
  const message = errors[name]?.message;
  return typeof message === "string" ? message : undefined;
}

export function PlotLeadModal({ kind, plot, onClose }: PlotLeadModalProps) {
  const [whatsappFallbackUrl, setWhatsappFallbackUrl] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const isVisit = kind === "visit";

  const enquiryForm = useForm<PropertyEnquiryValues>({
    resolver: zodResolver(propertyEnquirySchema),
    defaultValues: {
      plotId: plot.id,
      fullName: "",
      mobileNumber: "",
      email: "",
      enquiryType: "plot_information",
      message: "",
    },
  });
  const visitForm = useForm<SiteVisitValues>({
    resolver: zodResolver(siteVisitSchema),
    defaultValues: {
      plotId: plot.id,
      fullName: "",
      mobileNumber: "",
      visitDate: "",
      visitTime: siteVisitTimeSlots[0],
      visitorCount: 1,
      requirements: "",
    },
  });
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0);
  const selectedDate = visitForm.watch("visitDate");
  const setVisitTime = visitForm.setValue;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!isVisit || !selectedDate) {
      setAvailableSlots([]);
      setAvailabilityError(null);
      return;
    }

    const controller = new AbortController();
    setAvailabilityError(null);
    setAvailableSlots([]);
    setLoadingSlots(true);
    setVisitTime("visitTime", siteVisitTimeSlots[0]);

    void fetch(`/api/site-visits/availability?date=${encodeURIComponent(selectedDate)}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const result = (await response.json()) as {
          availableSlots?: string[];
          error?: string;
        };
        if (!response.ok) throw new Error(result.error ?? "Could not check availability");
        const slots = result.availableSlots ?? [];
        setAvailableSlots(slots);
        if (slots.length > 0) {
          setVisitTime("visitTime", slots[0] as SiteVisitValues["visitTime"]);
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setAvailabilityError(
          error instanceof Error ? error.message : "Could not check visit availability",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSlots(false);
      });

    return () => controller.abort();
  }, [availabilityAttempt, isVisit, selectedDate, setVisitTime]);

  const openWhatsApp = (url: string, popup: Window | null) => {
    if (popup && !popup.closed) {
      popup.location.replace(url);
      setSuccessMessage("Your details are saved. WhatsApp is opening in a new tab.");
      return;
    }
    setWhatsappFallbackUrl(url);
    setSuccessMessage("Your details are saved. Continue to WhatsApp to send your message.");
  };

  const continueToWhatsAppAfterSaveFailure = (
    url: string,
    popup: Window | null,
    error: string,
  ) => {
    setSubmissionError(error);
    setWhatsappFallbackUrl(url);
    if (popup && !popup.closed) popup.location.replace(url);
  };

  const saveEnquiry = async (
    values: PropertyEnquiryValues,
    popup: Window | null,
  ) => {
    setSubmissionError(null);
    try {
      const response = await fetch("/api/property-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, plotId: plot.id }),
      });
      const result = (await response.json()) as SubmissionResponse;
      if (!response.ok && result.whatsappUrl) {
        continueToWhatsAppAfterSaveFailure(
          result.whatsappUrl,
          popup,
          result.error ?? "Your enquiry could not be saved. Continue on WhatsApp instead.",
        );
        return;
      }
      if (!response.ok || !result.whatsappUrl) {
        throw new Error(result.error ?? "We could not submit your enquiry");
      }
      openWhatsApp(result.whatsappUrl, popup);
    } catch (error) {
      popup?.close();
      setSubmissionError(
        error instanceof Error ? error.message : "We could not submit your enquiry",
      );
    }
  };

  const saveVisit = async (values: SiteVisitValues, popup: Window | null) => {
    setSubmissionError(null);
    try {
      const response = await fetch("/api/site-visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, plotId: plot.id }),
      });
      const result = (await response.json()) as SubmissionResponse;
      if (!response.ok && result.whatsappUrl) {
        continueToWhatsAppAfterSaveFailure(
          result.whatsappUrl,
          popup,
          result.error ?? "Your visit request could not be saved. Continue on WhatsApp instead.",
        );
        return;
      }
      if (!response.ok || !result.whatsappUrl) {
        throw new Error(result.error ?? "We could not schedule your visit");
      }
      openWhatsApp(result.whatsappUrl, popup);
    } catch (error) {
      popup?.close();
      setSubmissionError(
        error instanceof Error ? error.message : "We could not schedule your visit",
      );
    }
  };

  const handleEnquirySubmit = (event: FormEvent<HTMLFormElement>) => {
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    void enquiryForm.handleSubmit(
      (values) => saveEnquiry(values, popup),
      () => popup?.close(),
    )(event);
  };

  const handleVisitSubmit = (event: FormEvent<HTMLFormElement>) => {
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    void visitForm.handleSubmit(
      (values) => saveVisit(values, popup),
      () => popup?.close(),
    )(event);
  };

  const busy = isVisit ? visitForm.formState.isSubmitting : enquiryForm.formState.isSubmitting;
  const title = isVisit ? "Schedule a Site Visit" : "Enquire About This Plot";

  return (
    <div
      className="lead-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="lead-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lead-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="lead-modal-brand">
          <a className="brand-lockup" href="#home" onClick={onClose}>
            <span className="brand-image-frame">
              <Image
                src="/images/branding/rdhomelogo.jpg"
                alt=""
                width={128}
                height={86}
              />
            </span>
            <span>
              <span className="brand-wordmark">RD HOMES</span>
              <span className="lead-brand-caption">Real estate · Construction · Developers</span>
            </span>
          </a>
          <button
            className="lead-close-button"
            type="button"
            aria-label="Close form"
            onClick={onClose}
          >
            <X size={21} aria-hidden="true" />
          </button>
        </header>

        <div className="lead-modal-intro">
          {isVisit && (
            <span className="lead-title-icon">
              <CalendarDays size={23} aria-hidden="true" />
            </span>
          )}
          <div>
            <h2 id="lead-modal-title">{title}</h2>
            <p>
              {isVisit
                ? "Plan a visit to Momitha Avenue and experience the location and layout in person."
                : "Share your details and our team will get in touch with you shortly."}
            </p>
          </div>
        </div>

        <PlotSummaryCard plot={plot} />

        {isVisit ? (
          <form className="lead-form" onSubmit={handleVisitSubmit} noValidate>
            <div className="lead-form-grid">
              <LeadInput
                label="Full Name"
                name="fullName"
                icon={<UserRound />}
                placeholder="Enter your full name"
                autoComplete="name"
                register={visitForm.register("fullName")}
                error={getFieldError(visitForm.formState.errors, "fullName")}
              />
              <LeadInput
                label="Mobile Number"
                name="mobileNumber"
                icon={<Phone />}
                placeholder="Enter 10-digit mobile number"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                autoComplete="tel-national"
                register={visitForm.register("mobileNumber")}
                error={getFieldError(visitForm.formState.errors, "mobileNumber")}
              />
              <LeadInput
                label="Preferred Visit Date"
                name="visitDate"
                icon={<CalendarDays />}
                type="date"
                min={todayLocal()}
                register={visitForm.register("visitDate")}
                error={getFieldError(visitForm.formState.errors, "visitDate")}
              />
              <label className="lead-field" htmlFor="visitTime">
                <span className="lead-field-label">Preferred Time <b>*</b></span>
                <span className="lead-input-wrap">
                  <Clock3 aria-hidden="true" />
                  <select
                    id="visitTime"
                    {...visitForm.register("visitTime")}
                    disabled={!selectedDate || loadingSlots || availableSlots.length === 0}
                  >
                    {availableSlots.length === 0 && (
                      <option value={siteVisitTimeSlots[0]}>
                        {loadingSlots
                          ? "Checking available times..."
                          : availabilityError
                            ? "Availability unavailable"
                          : selectedDate
                            ? "No times available"
                            : "Select a date first"}
                      </option>
                    )}
                    {availableSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {timeLabels[slot as keyof typeof timeLabels]}
                      </option>
                    ))}
                  </select>
                </span>
                <FieldError
                  message={
                    availabilityError ??
                    getFieldError(visitForm.formState.errors, "visitTime")
                  }
                />
              </label>
              <label className="lead-field lead-field-full" htmlFor="visitorCount">
                <span className="lead-field-label">Number of Visitors <b>*</b></span>
                <span className="lead-input-wrap">
                  <UsersRound aria-hidden="true" />
                  <select
                    id="visitorCount"
                    {...visitForm.register("visitorCount", { valueAsNumber: true })}
                  >
                    {Array.from({ length: 10 }, (_, index) => index + 1).map((count) => (
                      <option key={count} value={count}>
                        {count} {count === 1 ? "visitor" : "visitors"}
                      </option>
                    ))}
                  </select>
                </span>
                <FieldError message={getFieldError(visitForm.formState.errors, "visitorCount")} />
              </label>
              <LeadTextarea
                label="Additional Requirements (Optional)"
                name="requirements"
                icon={<MessageCircle />}
                placeholder="Any specific request, e.g., pickup, direction, etc."
                register={visitForm.register("requirements")}
              />
            </div>
            <FormFeedback error={submissionError} success={successMessage} whatsappUrl={whatsappFallbackUrl} />
            {availabilityError && (
              <button
                className="lead-retry-button"
                type="button"
                onClick={() => setAvailabilityAttempt((attempt) => attempt + 1)}
                disabled={loadingSlots}
              >
                {loadingSlots ? "Checking..." : "Retry availability"}
              </button>
            )}
            <button
              className="lead-submit-button"
              type="submit"
              disabled={busy || (selectedDate !== "" && availableSlots.length === 0)}
            >
              {busy ? "Saving your request..." : "Confirm Site Visit"}
              {busy ? <span className="lead-spinner" aria-hidden="true" /> : <CalendarDays size={19} aria-hidden="true" />}
            </button>
            <TrustNote icon={<span className="lead-trust-vehicle">↗</span>}>
              Our team will confirm your visit and share the location details on WhatsApp.
            </TrustNote>
          </form>
        ) : (
          <form className="lead-form" onSubmit={handleEnquirySubmit} noValidate>
            <div className="lead-form-grid">
              <LeadInput
                label="Full Name"
                name="fullName"
                icon={<UserRound />}
                placeholder="Enter your full name"
                autoComplete="name"
                register={enquiryForm.register("fullName")}
                error={getFieldError(enquiryForm.formState.errors, "fullName")}
              />
              <LeadInput
                label="Mobile Number"
                name="mobileNumber"
                icon={<Phone />}
                placeholder="Enter 10-digit mobile number"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                autoComplete="tel-national"
                register={enquiryForm.register("mobileNumber")}
                error={getFieldError(enquiryForm.formState.errors, "mobileNumber")}
              />
              <LeadInput
                label="Email Address (Optional)"
                name="email"
                icon={<Mail />}
                placeholder="Enter your email address"
                type="email"
                autoComplete="email"
                fullWidth
                register={enquiryForm.register("email")}
                error={getFieldError(enquiryForm.formState.errors, "email")}
              />
              <label className="lead-field lead-field-full" htmlFor="enquiryType">
                <span className="lead-field-label">What would you like to know about? <b>*</b></span>
                <span className="lead-input-wrap">
                  <MessageCircle aria-hidden="true" />
                  <select id="enquiryType" {...enquiryForm.register("enquiryType")}>
                    {enquiryTypes.map((type) => (
                      <option key={type} value={type}>{enquiryTypeLabels[type]}</option>
                    ))}
                  </select>
                </span>
                <FieldError message={getFieldError(enquiryForm.formState.errors, "enquiryType")} />
              </label>
              <LeadTextarea
                label="Additional Message (Optional)"
                name="message"
                icon={<MessageCircle />}
                placeholder="Type your message here..."
                register={enquiryForm.register("message")}
              />
            </div>
            <FormFeedback error={submissionError} success={successMessage} whatsappUrl={whatsappFallbackUrl} />
            <button className="lead-submit-button" type="submit" disabled={busy}>
              {busy ? "Saving your enquiry..." : "Submit Enquiry & Continue on WhatsApp"}
              {busy ? <span className="lead-spinner" aria-hidden="true" /> : <ArrowRight size={19} aria-hidden="true" />}
            </button>
            <TrustNote icon={<ShieldCheck size={23} aria-hidden="true" />}>
              Your details are shared securely with RD HOMES. Our team will respond with verified project information.
            </TrustNote>
          </form>
        )}
      </section>
    </div>
  );
}

function PlotSummaryCard({ plot }: { plot: PlotRecord }) {
  return (
    <div className="lead-plot-summary">
      <div className="lead-plot-number-card" aria-label={`Selected plot ${plot.id}`}>
        <span>Selected plot</span>
        <strong>{String(plot.id).padStart(2, "0")}</strong>
      </div>
      <div className="lead-plot-information">
        <span className="eyebrow">{momithaProject.name}</span>
        <h3>Plot No. {String(plot.id).padStart(2, "0")}</h3>
        <div className="lead-plot-facts">
          <div>
            <span className="lead-fact-label">Brochure Area</span>
            <strong>{plot.brochureArea.toLocaleString("en-IN")}</strong>
            <small>Unit not specified</small>
          </div>
          <div>
            <MapPin size={18} aria-hidden="true" />
            <span>{momithaProject.location}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function LeadInput({
  label,
  name,
  icon,
  register,
  error,
  fullWidth = false,
  ...inputProps
}: {
  label: string;
  name: string;
  icon: ReactNode;
  register: UseFormRegisterReturn;
  error?: string;
  fullWidth?: boolean;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "name">) {
  return (
    <label className={fullWidth ? "lead-field lead-field-full" : "lead-field"} htmlFor={name}>
      <span className="lead-field-label">{label}{label.includes("Optional") ? null : <b> *</b>}</span>
      <span className="lead-input-wrap">
        {icon}
        <input id={name} {...register} {...inputProps} />
      </span>
      <FieldError message={error} />
    </label>
  );
}

function LeadTextarea({
  label,
  name,
  icon,
  placeholder,
  register,
}: {
  label: string;
  name: string;
  icon: ReactNode;
  placeholder: string;
  register: UseFormRegisterReturn;
}) {
  return (
    <label className="lead-field lead-field-full" htmlFor={name}>
      <span className="lead-field-label">{label}</span>
      <span className="lead-input-wrap lead-textarea-wrap">
        {icon}
        <textarea id={name} placeholder={placeholder} rows={3} {...register} />
      </span>
    </label>
  );
}

function FormFeedback({
  error,
  success,
  whatsappUrl,
}: {
  error: string | null;
  success: string | null;
  whatsappUrl: string | null;
}) {
  if (error) {
    return (
      <div className="lead-form-error" role="alert">
        <p>{error}</p>
        {whatsappUrl && (
          <a href={whatsappUrl} target="_blank" rel="noreferrer">
            Continue to WhatsApp <ArrowRight size={15} aria-hidden="true" />
          </a>
        )}
      </div>
    );
  }
  if (!success) return null;

  return (
    <div className="lead-form-success" role="status">
      <Check size={18} aria-hidden="true" />
      <span>{success}</span>
      {whatsappUrl && (
        <a href={whatsappUrl} target="_blank" rel="noreferrer">
          Continue to WhatsApp <ArrowRight size={15} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

function TrustNote({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="lead-trust-note">
      {icon}
      <p>{children}</p>
    </div>
  );
}
