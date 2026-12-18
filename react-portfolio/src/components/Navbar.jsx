import React, { useState } from 'react';
import { Download, Menu, X, Activity } from 'lucide-react';

export default function Navbar({ name = 'Ankith R Bhandary', onOpenEvalDashboard }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#12301F]/92 backdrop-blur-md border-b border-white/10 transition-all text-white">
      <div className="max-w-6xl mx-auto px-6 h-18 flex items-center justify-between">
        {/* Brand */}
        <a href="#about" className="group flex items-center gap-2.5 text-white font-bold text-lg tracking-tight">
          <span className="w-2.5 h-2.5 rounded-full bg-[#A3B899] transition-transform group-hover:scale-125" />
          <span>{name}</span>
        </a>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-8">
          <a href="#about" className="text-sm font-semibold text-white border-b-2 border-[#A3B899] pb-0.5">
            About
          </a>
          <a href="#experience" className="text-sm font-medium text-[#D5DECE] hover:text-white transition-colors">
            Experience
          </a>
          <a href="#projects" className="text-sm font-medium text-[#D5DECE] hover:text-white transition-colors">
            Projects
          </a>
          <a href="#freelance-blogs" className="text-sm font-medium text-[#D5DECE] hover:text-white transition-colors">
            Freelance &amp; Blogs
          </a>
          <a href="#education" className="text-sm font-medium text-[#D5DECE] hover:text-white transition-colors">
            Education
          </a>
          <a href="#contact" className="text-sm font-medium text-[#D5DECE] hover:text-white transition-colors">
            Contact
          </a>
        </nav>

        {/* Action Button */}
        <div className="hidden md:flex items-center gap-3">
          {onOpenEvalDashboard && (
            <button
              type="button"
              onClick={onOpenEvalDashboard}
              className="relative overflow-hidden inline-flex items-center gap-2 px-4 py-2 rounded-full text-emerald-100 border border-emerald-400/75 text-xs font-bold tracking-wide transition-transform hover:scale-105 cursor-pointer animate-eval-focus"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 animate-eval-sheen"
              />
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-85" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 shadow-[0_0_8px_#4ADE80]" />
              </span>
              <Activity className="w-3.5 h-3.5 text-emerald-300 relative z-10" />
              <span className="relative z-10">AI Eval</span>
            </button>
          )}
          <a
            href="/Ankith_R_Bhandary.docx"
            download
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#F2EBDC] text-[#12301F] text-xs font-semibold tracking-wide hover:bg-white transition-all hover:-translate-y-0.5 shadow-sm shadow-black/20"
          >
            <span>Resume</span>
            <Download className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle Navigation"
          className="md:hidden p-2 text-white focus:outline-none"
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="md:hidden bg-[#0D2417] border-b border-white/10 px-6 py-6 flex flex-col gap-4 text-white">
          <a
            href="#about"
            onClick={() => setIsOpen(false)}
            className="text-base font-semibold text-white"
          >
            About
          </a>
          <a
            href="#experience"
            onClick={() => setIsOpen(false)}
            className="text-base font-medium text-[#D5DECE]"
          >
            Experience
          </a>
          <a
            href="#projects"
            onClick={() => setIsOpen(false)}
            className="text-base font-medium text-[#D5DECE]"
          >
            Projects
          </a>
          <a
            href="#freelance-blogs"
            onClick={() => setIsOpen(false)}
            className="text-base font-medium text-[#D5DECE]"
          >
            Freelance &amp; Blogs
          </a>
          <a
            href="#education"
            onClick={() => setIsOpen(false)}
            className="text-base font-medium text-[#D5DECE]"
          >
            Education
          </a>
          <a
            href="#contact"
            onClick={() => setIsOpen(false)}
            className="text-base font-medium text-[#D5DECE]"
          >
            Contact
          </a>
          {onOpenEvalDashboard && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenEvalDashboard();
              }}
              className="relative overflow-hidden inline-flex items-center justify-center gap-2 mt-1 px-5 py-3 rounded-full border border-emerald-400/75 text-emerald-100 text-sm font-bold cursor-pointer animate-eval-focus"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 animate-eval-sheen"
              />
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-85" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
              </span>
              <Activity className="w-4 h-4 text-emerald-300 relative z-10" />
              <span className="relative z-10">LLM Eval Dashboard</span>
            </button>
          )}
          <a
            href="/Ankith_R_Bhandary.docx"
            download
            className="inline-flex items-center justify-center gap-2 mt-2 px-5 py-3 rounded-full bg-[#F2EBDC] text-[#12301F] text-sm font-semibold"
          >
            <span>Download Resume</span>
            <Download className="w-4 h-4" />
          </a>
        </div>
      )}
    </header>
  );
}
