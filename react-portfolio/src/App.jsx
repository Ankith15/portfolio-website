import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import CareerTreeExperience from './components/CareerTreeExperience';
import ProjectsSection from './components/ProjectsSection';
import FreelanceAndBlogs from './components/FreelanceAndBlogs';
import Chatbot from './components/Chatbot/Chatbot';
import LlmEvalDashboard from './components/LlmEvalDashboard';
import { fetchAboutData } from './services/portfolioApi';

const CURRENT_YEAR = new Date().getFullYear();

export default function App() {
  const [about, setAbout] = useState(null);
  const [aboutLoading, setAboutLoading] = useState(true);
  const [aboutError, setAboutError] = useState(null);
  const [isEvalOpen, setIsEvalOpen] = useState(false);

  const loadAbout = async () => {
    setAboutLoading(true);
    setAboutError(null);
    try {
      const data = await fetchAboutData();
      setAbout(data || null);
    } catch (err) {
      setAboutError(err?.message || 'Unable to reach /api/about.');
    } finally {
      setAboutLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchAboutData()
      .then((data) => {
        if (!active) return;
        setAbout(data || null);
        setAboutLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setAboutError(err?.message || 'Unable to reach /api/about.');
        setAboutLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const educationList = Array.isArray(about?.education) ? about.education : [];
  const email = about?.email || '';
  const githubUrl = about?.github_url || '';
  const linkedinUrl = about?.linkedin_url || '';
  const displayName = about?.name || '';

  return (
    <div className="min-h-screen bg-[#F2EBDC] text-[#12301F] font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Navigation */}
      <Navbar name={displayName || 'Portfolio'} onOpenEvalDashboard={() => setIsEvalOpen(true)} />

      <main>
        {/* About / Hero Section (Dark Green Background) */}
        <HeroSection about={about} loading={aboutLoading} error={aboutError} onRetry={loadAbout} />

        {/* Experience Section: Animated Vertical Career Tree (Beige Background) */}
        <CareerTreeExperience />

        {/* Projects Section: 3D Rotating Carousel with Professional & Personal Tabs (Dark Green Background) */}
        <ProjectsSection />

        {/* Freelance Backends & Technical Blogs Section (Beige Background) */}
        <FreelanceAndBlogs />

        {/* Education Section (Dark Green Background - alternating after Beige Freelance & Blogs) */}
        <section id="education" className="py-20 bg-[#12301F] text-white border-t border-white/10">
          <div className="max-w-4xl mx-auto px-6">
            <span className="font-['JetBrains_Mono',monospace] text-xs font-semibold uppercase tracking-widest text-[#4ADE80]">
              Education
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-1.5 mb-8">
              Academic Background
            </h2>
            <div className="flex flex-col gap-5">
              {aboutLoading && educationList.length === 0 ? (
                [0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 rounded-2xl bg-white/10 border border-white/10 animate-pulse"
                  />
                ))
              ) : aboutError && educationList.length === 0 ? (
                <div className="p-5 rounded-2xl bg-red-500/10 border border-red-400/30 text-sm text-red-100">
                  Unable to load education records from Backend API ({aboutError}).
                </div>
              ) : (
                educationList.map((edu, idx) => (
                  <div
                    key={`${edu.institution}-${idx}`}
                    className="bg-gradient-to-br from-[#194029] via-[#143422] to-[#0D2417] p-6 rounded-2xl border border-white/15 shadow-lg hover:border-[#4ADE80]/50 transition-colors"
                  >
                    <h3 className="text-xl font-bold text-white">{edu.degree}</h3>
                    <p className="text-sm font-semibold text-[#A3B899] mt-1">{edu.institution}</p>
                    <p className="text-xs text-[#D5DECE]/80 mt-1.5 font-['JetBrains_Mono',monospace]">
                      {edu.location ? `${edu.location} • ` : ''}
                      {edu.period}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Contact Section (Beige Background - alternating after Dark Green Education) */}
        <section id="contact" className="py-20 bg-[#F2EBDC] text-[#12301F] border-t border-[#D9CFB8]">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <span className="font-['JetBrains_Mono',monospace] text-xs font-semibold uppercase tracking-widest text-[#35604A]">
              Get In Touch
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#12301F] mt-1.5">
              Let's Build Something Together
            </h2>
            <p className="text-sm sm:text-base text-[#35604A] mt-2.5">
              Interested in collaborating or discussing AI engineering opportunities?
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              {aboutLoading && !about ? (
                <div className="h-11 w-64 rounded-full bg-[#12301F]/15 animate-pulse" />
              ) : (
                <>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="px-7 py-3.5 rounded-full bg-[#12301F] text-[#F2EBDC] font-semibold text-sm hover:bg-[#1B4630] transition-all hover:-translate-y-0.5 shadow-md shadow-[#12301F]/20"
                    >
                      {email}
                    </a>
                  )}
                  {githubUrl && (
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-3.5 rounded-full border border-[#12301F]/30 text-[#12301F] font-semibold text-sm hover:bg-[#12301F] hover:text-[#F2EBDC] transition-all hover:-translate-y-0.5"
                    >
                      GitHub
                    </a>
                  )}
                  {linkedinUrl && (
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-3.5 rounded-full border border-[#12301F]/30 text-[#12301F] font-semibold text-sm hover:bg-[#12301F] hover:text-[#F2EBDC] transition-all hover:-translate-y-0.5"
                    >
                      LinkedIn
                    </a>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 bg-[#0D2417] text-white/70 text-xs text-center border-t border-white/10">
        © {CURRENT_YEAR} {displayName}. All rights reserved.
      </footer>

      {/* Animated AI Assistant Chatbot */}
      <Chatbot onOpenEvalDashboard={() => setIsEvalOpen(true)} />

      {/* Live LLM Evaluation & Observability Dashboard */}
      <LlmEvalDashboard isOpen={isEvalOpen} onClose={() => setIsEvalOpen(false)} />
    </div>
  );
}
