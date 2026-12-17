import React, { useState } from 'react';
import { Download, Menu, X } from 'lucide-react';

export default function Navbar({ name = 'Ankith R Bhandary' }) {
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
