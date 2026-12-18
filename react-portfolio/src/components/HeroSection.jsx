import React from 'react';
import { ArrowRight, Download } from 'lucide-react';
import Photo3DCard from './Photo3DCard';

export default function HeroSection({ about, loading, error, onRetry }) {
  return (
    <section id="about" className="min-h-screen pt-28 pb-16 flex items-center bg-[#12301F] text-white">
      <div className="max-w-6xl mx-auto px-6 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left: Copy & Value Proposition */}
          <div className="lg:col-span-7 flex flex-col items-start">
            {loading && !about ? (
              <div className="w-full max-w-2xl space-y-5 animate-pulse" aria-label="Loading profile from backend API">
                <div className="h-12 sm:h-14 w-3/4 rounded-xl bg-white/15" />
                <div className="h-12 sm:h-14 w-1/2 rounded-xl bg-white/15" />
                <div className="space-y-2.5 pt-2">
                  <div className="h-5 w-full rounded bg-white/10" />
                  <div className="h-5 w-11/12 rounded bg-white/10" />
                  <div className="h-5 w-4/5 rounded bg-white/10" />
                </div>
              </div>
            ) : error && !about ? (
              <div className="p-5 rounded-2xl bg-red-500/10 border border-red-400/30 text-red-100 max-w-xl mb-6">
                <p className="text-sm font-semibold">Unable to load profile details from Backend API.</p>
                <p className="text-xs text-red-200/80 mt-1">{error}</p>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-3 px-4 py-1.5 rounded-full bg-red-500/25 hover:bg-red-500/40 text-xs font-semibold cursor-pointer"
                  >
                    Retry API
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Headline */}
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.14] mb-6">
                  Hi, I am{' '}
                  <span className="underline decoration-[#A3B899] decoration-4 underline-offset-6">
                    {about?.name}
                  </span>
                </h1>

                {/* Description */}
                <p className="text-lg sm:text-xl text-[#E8DFCB] leading-relaxed max-w-2xl mb-8">
                  {about?.short_detail}
                </p>
              </>
            )}

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="#projects"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#F2EBDC] text-[#12301F] text-sm font-semibold tracking-wide hover:bg-white transition-all hover:-translate-y-0.5 shadow-md shadow-black/25"
              >
                <span>View Projects</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="/Ankith_R_Bhandary.docx"
                download
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full border-1.5 border-white/40 text-white text-sm font-semibold tracking-wide hover:bg-white hover:text-[#12301F] transition-all hover:-translate-y-0.5"
              >
                <span>Download Resume</span>
                <Download className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Right: 3D Photo Model Visual */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <Photo3DCard />
          </div>

        </div>
      </div>
    </section>
  );
}
