'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { PROTOTYPE_CONFIG } from '@/data/catalog';
import { PristineInlineLoader } from '@/components/PristineLoader';
import { ScrollReveal } from '@/components/ScrollReveal';
import { buildGoogleMapsLocationUrl } from '@/lib/storefront-content';
import { useStore } from '@/store/useStore';

export default function ContactPage() {
  const { pickupLocations, storeSettings } = useStore();
  const flagship = pickupLocations[0];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const pickupAddress = flagship?.streetAddress
    ? `${flagship.streetAddress}, ${flagship.city ?? 'Lekki'}, ${flagship.state ?? 'Lagos'}`
    : storeSettings.storeAddress;
  const mapLocationUrl = buildGoogleMapsLocationUrl(pickupAddress);
  const waNum = storeSettings.whatsappNumberRaw || PROTOTYPE_CONFIG.whatsappNumberRaw;
  const whatsappUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(
    'Hello Pristine, please I have a quick question about an order or store pickup.'
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Could not send enquiry.');
      } else {
        setSubmitted(true);
      }
    } catch {
      setError('Network error. Please try again or reach us on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-container overflow-x-clip px-4 py-12 sm:px-6 lg:px-10">
      <ScrollReveal className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-burnt-orange">
          Contact &amp; Store Pickup
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-brand-charcoal sm:text-4xl">
          Speak directly with Pristine.
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          For sizing guidance, price-on-request enquiries, or store pickup coordination, reach us
          directly on WhatsApp or visit our Lekki boutique.
        </p>
      </ScrollReveal>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <ScrollReveal direction="left" className="space-y-4 lg:col-span-5">
          <div className="rounded-md border border-border-subtle bg-white p-6 space-y-4 text-sm">
            <a
              href={mapLocationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-3 rounded-md border border-border-subtle bg-surface-warm/50 p-3 transition-colors hover:border-brand-terracotta"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-accent-subtle text-brand-terracotta transition-colors group-hover:bg-brand-terracotta group-hover:text-white">
                <MapPin className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-brand-charcoal">
                  {flagship?.name ?? 'Pristine Fashion Closet — Lekki'}
                </p>
                <p className="text-ink-secondary">
                  {flagship?.streetAddress ?? storeSettings.storeAddress},{' '}
                  {flagship?.state ?? 'Lagos'}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-burnt-orange">
                  View Pin on Google Maps <ArrowUpRight className="h-3 w-3" />
                </span>
              </div>
            </a>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-terracotta" />
              <div>
                <p className="font-semibold text-brand-charcoal">Pickup &amp; Store Hours</p>
                <p className="text-ink-secondary">
                  {flagship?.operatingHours ?? 'Contact via WhatsApp to confirm pickup hours'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-terracotta" />
              <div>
                <p className="font-semibold text-brand-charcoal">WhatsApp Business Line</p>
                <p className="text-ink-secondary">{storeSettings.whatsappDisplay}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-terracotta" />
              <div>
                <p className="font-semibold text-brand-charcoal">Email</p>
                <a
                  href={`mailto:${storeSettings.supportEmail}`}
                  className="break-all text-ink-secondary hover:text-brand-terracotta"
                >
                  {storeSettings.supportEmail}
                </a>
              </div>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-brand-terracotta text-xs font-semibold uppercase tracking-[0.1em] text-brand-porcelain hover:bg-brand-burnt-orange"
            >
              <MessageCircle className="h-4 w-4" />
              Chat on WhatsApp Now
            </a>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="right" delayMs={100} className="lg:col-span-7">
          <div className="rounded-md border border-border-subtle bg-white p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-brand-charcoal">
              Send an Enquiry
            </h2>
            {submitted ? (
              <div className="mt-5 rounded-sm bg-status-success-bg p-5 text-sm text-status-success">
                <strong>Message received:</strong> Thank you for reaching out. Our team will respond
                shortly, or chat with us directly on WhatsApp for immediate assistance.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {error && (
                  <p className="rounded-sm bg-status-error-bg px-3.5 py-2 text-xs text-status-error">
                    {error}
                  </p>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-brand-charcoal">Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-brand-porcelain px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-charcoal">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-brand-porcelain px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-charcoal">Message</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask about an order, size availability, or store pickup..."
                    className="mt-1.5 w-full rounded-sm border border-border-default bg-brand-porcelain p-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-brand-charcoal px-6 text-xs font-semibold uppercase tracking-[0.1em] text-brand-porcelain hover:bg-brand-terracotta disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <PristineInlineLoader />
                      <span>Sending</span>
                    </>
                  ) : (
                    'Send Message'
                  )}
                </button>
              </form>
            )}
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
