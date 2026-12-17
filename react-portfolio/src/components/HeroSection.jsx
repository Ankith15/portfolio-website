import React from 'react';
import { ArrowRight, Download } from 'lucide-react';
import Photo3DCard from './Photo3DCard';

export default function HeroSection({ about }) {
  const displayName = about?.name || 'Ankith R Bhandary';
  const displaySummary =
    about?.short_detail ||
    "I'm an AI Engineer at Zerogram with 1.5+ years of production experience designing agentic AI systems, scalable FastAPI backend architectures, and enterprise data platforms.";

  return (
    <section id="about" className="min-h-screen pt-28 pb-16 flex items-center bg-[#12301F] text-white">
      <div className="max-w-6xl mx-auto px-6 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left: Copy & Value Proposition */}
          <div className="lg:col-span-7 flex flex-col items-start">
            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.14] mb-6">
              Hi, I am{' '}
              <span className="underline decoration-[#A3B899] decoration-4 underline-offset-6">
                {displayName}
              </span>
            </h1>

            {/* Description */}
            <p className="text-lg sm:text-xl text-[#E8DFCB] leading-relaxed max-w-2xl mb-8">
              {displaySummary}
            </p>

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
