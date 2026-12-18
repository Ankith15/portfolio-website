import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles, Briefcase, User, ArrowUpRight } from 'lucide-react';
import { fetchProjectsData } from '../services/portfolioApi';

function mapApiProject(item) {
  return {
    id: item.id,
    title: item.name,
    company: item.company || null,
    category: item.area || 'Portfolio Project',
    description:
      item.short_description ||
      (Array.isArray(item.description) ? item.description.join(' ') : ''),
    tags: Array.isArray(item.major_tools) ? item.major_tools : [],
    metrics: item.metrics || item.area || 'Featured Project',
    link: item.github_link || item.link || null,
    bucket: (item.category || 'personal').toLowerCase() === 'professional' ? 'professional' : 'personal',
  };
}

export default function ProjectsSection() {
  const [activeTab, setActiveTab] = useState('professional'); // 'professional' | 'personal'
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [professionalProjects, setProfessionalProjects] = useState([]);
  const [personalProjects, setPersonalProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProjectsData();
      const mapped = Array.isArray(data) ? data.map(mapApiProject) : [];
      setProfessionalProjects(mapped.filter((p) => p.bucket === 'professional'));
      setPersonalProjects(mapped.filter((p) => p.bucket === 'personal'));
    } catch (err) {
      setError(err?.message || 'Unable to load projects from Backend API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchProjectsData()
      .then((data) => {
        if (!active) return;
        const mapped = Array.isArray(data) ? data.map(mapApiProject) : [];
        setProfessionalProjects(mapped.filter((p) => p.bucket === 'professional'));
        setPersonalProjects(mapped.filter((p) => p.bucket === 'personal'));
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load projects from Backend API.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const projects = activeTab === 'professional' ? professionalProjects : personalProjects;
  const total = projects.length;
  const safeActiveIndex = total > 0 ? activeIndex % total : 0;

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setActiveIndex(0);
  };

  useEffect(() => {
    if (!isAutoPlaying || total <= 1) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 4500);
    return () => clearInterval(interval);
  }, [isAutoPlaying, total]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const getCardPosition = (index) => {
    let diff = (index - safeActiveIndex) % total;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <section
      id="projects"
      className="relative min-h-screen py-16 lg:py-24 bg-[#12301F] text-white flex flex-col justify-center items-center overflow-hidden border-t border-white/10"
    >
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-[#1B4630]/60 rounded-full blur-[130px] pointer-events-none" />

      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 flex flex-col items-center relative z-10">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-6 sm:mb-8 text-center">
          Projects
        </h2>

        {/* Tab Switcher: Professional vs Personal */}
        <div className="p-1 rounded-full bg-[#0D2417] border border-white/15 flex items-center gap-1 mb-10 sm:mb-14 shadow-lg shadow-black/30">
          <button
            onClick={() => handleTabChange('professional')}
            className={`flex items-center gap-2 px-5 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${
              activeTab === 'professional'
                ? 'bg-[#F2EBDC] text-[#12301F] shadow-md scale-102'
                : 'text-[#D5DECE] hover:text-white'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Professional Projects</span>
          </button>

          <button
            onClick={() => handleTabChange('personal')}
            className={`flex items-center gap-2 px-5 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${
              activeTab === 'personal'
                ? 'bg-[#F2EBDC] text-[#12301F] shadow-md scale-102'
                : 'text-[#D5DECE] hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Personal Projects</span>
          </button>
        </div>

        {/* 3D Revolving Circular Carousel Stage */}
        {loading && total === 0 ? (
          <div className="w-full max-w-4xl h-[440px] sm:h-[470px] flex items-center justify-center" aria-label="Loading projects from backend API">
            <div className="w-[320px] sm:w-[370px] h-[390px] sm:h-[420px] rounded-3xl bg-white/10 border border-white/15 animate-pulse" />
          </div>
        ) : error && total === 0 ? (
          <div className="w-full max-w-lg p-6 rounded-2xl bg-red-500/10 border border-red-400/30 text-center my-10">
            <p className="text-sm font-semibold text-white">Unable to load projects from Backend API.</p>
            <p className="text-xs text-red-200/80 mt-1">{error}</p>
            <button
              type="button"
              onClick={loadProjects}
              className="mt-4 px-4 py-1.5 rounded-full bg-[#F2EBDC] text-[#12301F] text-xs font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : total === 0 ? (
          <div className="w-full max-w-lg p-6 rounded-2xl bg-white/5 border border-white/10 text-center my-10 text-sm text-[#D5DECE]">
            No projects returned for this category yet.
          </div>
        ) : (
          <div
            onMouseEnter={() => setIsAutoPlaying(false)}
            onMouseLeave={() => setIsAutoPlaying(true)}
            className="relative w-full max-w-4xl h-[440px] sm:h-[470px] flex items-center justify-center"
            style={{ perspective: 1200 }}
          >
            {projects.map((project, index) => {
            const pos = getCardPosition(index);
            const isActive = pos === 0;

            let translateX = 0;
            let translateZ = 0;
            let rotateY = 0;
            let scale = 1;
            let opacity = 0;
            let zIndex = 10;
            let pointerEvents = 'none';

            if (pos === 0) {
              translateX = 0;
              translateZ = 60;
              rotateY = 0;
              scale = 1;
              opacity = 1;
              zIndex = 30;
              pointerEvents = 'auto';
            } else if (pos === 1) {
              translateX = 280;
              translateZ = -90;
              rotateY = -28;
              scale = 0.82;
              opacity = 0.55;
              zIndex = 20;
              pointerEvents = 'auto';
            } else if (pos === -1) {
              translateX = -280;
              translateZ = -90;
              rotateY = 28;
              scale = 0.82;
              opacity = 0.55;
              zIndex = 20;
              pointerEvents = 'auto';
            } else {
              translateX = pos > 0 ? 460 : -460;
              translateZ = -180;
              rotateY = pos > 0 ? -45 : 45;
              scale = 0.65;
              opacity = 0;
              zIndex = 10;
              pointerEvents = 'none';
            }

            return (
              <motion.div
                key={project.id}
                onClick={() => {
                  if (!isActive) setActiveIndex(index);
                }}
                animate={{
                  x: translateX,
                  z: translateZ,
                  rotateY: rotateY,
                  scale: scale,
                  opacity: opacity,
                }}
                transition={{
                  duration: 0.65,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  zIndex,
                  pointerEvents,
                  transformStyle: 'preserve-3d',
                }}
                className={`absolute w-[320px] sm:w-[370px] h-[390px] sm:h-[420px] rounded-3xl p-6 sm:p-7 flex flex-col justify-between cursor-pointer select-none transition-shadow ${
                  isActive
                    ? 'bg-gradient-to-br from-[#1C462C] via-[#143521] to-[#0D2417] border-2 border-[#4ADE80] shadow-[0_25px_50px_-10px_rgba(0,0,0,0.6),0_0_35px_rgba(74,222,128,0.22)]'
                    : 'bg-[#143320]/80 border border-white/10 shadow-lg'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-bold text-[#A3B899] border border-white/10 uppercase tracking-wider">
                      {project.category}
                    </span>

                    {project.company && (
                      <span className="text-xs font-semibold text-[#D5DECE]">
                        {project.company}
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug mb-3">
                    {project.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-[#D9CFB8] leading-relaxed line-clamp-4">
                    {project.description}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0D2417] border border-white/10 text-xs font-semibold text-[#4ADE80]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{project.metrics}</span>
                    </div>

                    {project.link && (
                      <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F2EBDC] text-[#12301F] hover:bg-white text-[11px] font-bold transition-colors"
                      >
                        <span>GitHub</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-white/10">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-medium text-[#E8DFCB]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            );
          })}
          </div>
        )}

        {/* Carousel Navigation Arrows & Pagination Dots */}
        {total > 0 && (
          <>
            <div className="flex items-center gap-6 mt-6 sm:mt-8">
              <button
                onClick={handlePrev}
                aria-label="Previous project"
                className="w-10 h-10 rounded-full bg-[#0D2417] hover:bg-[#1C462C] border border-white/15 flex items-center justify-center text-white transition-all hover:scale-110 active:scale-95 shadow-md"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2">
                {projects.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Go to project ${idx + 1}`}
                    className={`transition-all duration-300 rounded-full ${
                      idx === safeActiveIndex
                        ? 'w-7 h-2 bg-[#4ADE80]'
                        : 'w-2 h-2 bg-white/25 hover:bg-white/50'
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={handleNext}
                aria-label="Next project"
                className="w-10 h-10 rounded-full bg-[#0D2417] hover:bg-[#1C462C] border border-white/15 flex items-center justify-center text-white transition-all hover:scale-110 active:scale-95 shadow-md"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#A3B899] mt-3 select-none">
              Click any card or arrows to rotate in 3D • Auto-revolving
            </p>
          </>
        )}
      </div>
    </section>
  );
}
