import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, useInView } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { fetchExperienceData } from '../services/portfolioApi';

const LEAF_THEMES = [
  {
    leafGradient: 'from-[#1A3824] via-[#142E1D] to-[#0D2115]',
    accentColor: '#8CB89A',
  },
  {
    leafGradient: 'from-[#1D4029] via-[#163321] to-[#0F2417]',
    accentColor: '#96C4A4',
  },
  {
    leafGradient: 'from-[#20492E] via-[#183925] to-[#102719]',
    accentColor: '#A1CFB0',
  },
  {
    leafGradient: 'from-[#265B37] via-[#1B462A] to-[#12331E]',
    accentColor: '#4ADE80',
  },
];

export default function CareerTreeExperience() {
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: false, amount: 0.35 });
  const [replayKey, setReplayKey] = useState(0);
  const [apiExperiences, setApiExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadExperiences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchExperienceData();
      setApiExperiences(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Unable to load career experience from Backend API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchExperienceData()
      .then((data) => {
        if (!active) return;
        setApiExperiences(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load career experience from Backend API.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sort chronologically (earliest at index 0 -> bottom of tree, current/latest at top crown)
  const sortedList = [...apiExperiences].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const total = sortedList.length;
  const stepY = 120;
  const topCrownY = 80;
  const svgHeight = total > 0 ? Math.max(410, topCrownY + (total - 1) * stepY + 95) : 410;

  const experiencesData = sortedList.map((item, idx) => {
    const rankFromTop = total - 1 - idx; // 0 = top crown (latest)
    const isLeft = rankFromTop % 2 === 1;
    const yDesktop = topCrownY + rankFromTop * stepY;
    const delay = rankFromTop === 0 ? 0.1 : rankFromTop * 0.9;
    const theme = item.is_working
      ? LEAF_THEMES[LEAF_THEMES.length - 1]
      : LEAF_THEMES[Math.min(idx, LEAF_THEMES.length - 2)];

    const duration = item.start_date
      ? `${item.start_date} – ${item.end_date || (item.is_working ? 'Present' : '')}`
      : '';

    return {
      id: item.id || `exp-${idx}`,
      title: item.role,
      company: item.company_name,
      duration,
      mode: item.mode || (item.company_name?.toLowerCase().includes('coresight') ? 'Hybrid' : 'Onsite'),
      isCurrent: Boolean(item.is_working),
      projects: item.projects || [],
      shortDescription: item.short_description || '',
      isLeft,
      yDesktop,
      delay,
      leafGradient: theme.leafGradient,
      accentColor: theme.accentColor,
    };
  });

  const trunkBottomY = svgHeight - 15;

  return (
    <section
      id="experience"
      ref={sectionRef}
      className="relative min-h-screen py-10 lg:py-14 bg-[#F2EBDC] border-t border-[#D9CFB8] text-[#12301F] flex flex-col justify-center items-center overflow-hidden"
    >
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 flex flex-col items-center">
        <div className="flex items-center justify-center gap-3 mb-6 sm:mb-8">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#12301F] tracking-tight">
            Experience
          </h2>

          <button
            onClick={() => setReplayKey((prev) => prev + 1)}
            title="Replay leaf pop animation"
            className="p-1.5 rounded-full bg-[#E8DFCB] hover:bg-[#D9CFB8] text-[#12301F] transition-all hover:rotate-180 duration-500 shadow-2xs"
            aria-label="Replay animation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {loading && experiencesData.length === 0 ? (
          <div className="w-full max-w-md space-y-4 py-8" aria-label="Loading experience from backend API">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-28 rounded-2xl bg-[#12301F]/15 border border-[#12301F]/10 animate-pulse"
              />
            ))}
          </div>
        ) : error && experiencesData.length === 0 ? (
          <div className="p-5 rounded-2xl bg-red-900/10 border border-red-900/25 text-[#12301F] text-center max-w-lg my-8">
            <p className="text-sm font-semibold">Unable to load experience from Backend API.</p>
            <p className="text-xs opacity-80 mt-1">{error}</p>
            <button
              type="button"
              onClick={loadExperiences}
              className="mt-3 px-4 py-1.5 rounded-full bg-[#12301F] text-[#F2EBDC] text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* DESKTOP VIEW: Dynamic Tree Trunk & Organic Leaves */}
            <div
              key={replayKey}
              style={{ height: `${svgHeight}px` }}
              className="hidden md:block relative w-full max-w-4xl mx-auto"
            >
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none select-none z-10"
                viewBox={`0 0 860 ${svgHeight}`}
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Trunk Shadow Base */}
                <ellipse cx="430" cy={svgHeight - 10} rx="42" ry="7" fill="#12301F" opacity="0.25" />

                {/* Central Vertical Trunk */}
                <path
                  d={`M 430 ${trunkBottomY} C 428 ${trunkBottomY - 110}, 432 180, 430 45`}
                  stroke="#163823"
                  strokeWidth="15"
                  strokeLinecap="round"
                />
                <path
                  d={`M 430 ${trunkBottomY - 5} C 428 ${trunkBottomY - 110}, 432 180, 430 48`}
                  stroke="#215234"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.65"
                />

                {/* Dynamic Branches matching each Experience Leaf */}
                {experiencesData.map((exp, idx) => {
                  const startY = exp.yDesktop + 35;
                  const endX = exp.isLeft ? 310 : 550;
                  const ctrlX = exp.isLeft ? 385 : 475;
                  const strokeColors = ['#163823', '#1A4028', '#1E4B30', '#235738'];
                  return (
                    <path
                      key={`branch-${exp.id}`}
                      d={`M 430 ${startY} C 430 ${exp.yDesktop + 15}, ${ctrlX} ${exp.yDesktop}, ${endX} ${exp.yDesktop}`}
                      stroke={strokeColors[Math.min(idx, strokeColors.length - 1)]}
                      strokeWidth={exp.isCurrent ? '10' : '11'}
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Top Crown Sprout Buds */}
                <path
                  d="M 430 45 C 425 30, 415 20, 408 16"
                  stroke="#388554"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path
                  d="M 430 45 C 435 30, 445 20, 452 16"
                  stroke="#388554"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <circle cx="430" cy="45" r="4" fill="#4ADE80" />
              </svg>

              {/* Leaf Nodes */}
              {experiencesData.map((exp) => (
                <div
                  key={exp.id}
                  style={{ top: `${exp.yDesktop - 55}px` }}
                  className={`absolute ${exp.isLeft ? 'left-2' : 'right-2'} w-[310px] z-20`}
                >
                  <TreeLeaf item={exp} isInView={isInView} isLeft={exp.isLeft} />
                </div>
              ))}
            </div>

            {/* MOBILE VIEW: Single Screen Vertical Leaf Stem */}
            <div key={`mob-${replayKey}`} className="md:hidden relative w-full max-w-md mx-auto py-2">
              <div className="absolute left-5 top-2 bottom-2 w-1.5 bg-gradient-to-t from-[#163823] via-[#1E4B30] to-[#265B37] rounded-full" />

              <div className="flex flex-col space-y-4 pl-10">
                {[...experiencesData].reverse().map((item) => (
                  <TreeLeaf key={item.id} item={item} isInView={isInView} isMobile={true} />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function TreeLeaf({ item, isInView, isLeft, isMobile }) {
  const leafRadiusClass = isMobile
    ? 'rounded-[8px_32px_32px_32px]'
    : isLeft
    ? 'rounded-[40px_8px_40px_40px]'
    : 'rounded-[8px_40px_40px_40px]';

  const primaryProject = item.projects && item.projects.length > 0 ? item.projects[0] : null;

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0, y: 15 }}
      animate={
        isInView
          ? {
              scale: 1,
              opacity: 1,
              y: 0,
            }
          : { scale: 0, opacity: 0, y: 15 }
      }
      transition={{
        duration: 0.65,
        delay: item.delay,
        type: 'spring',
        stiffness: 240,
        damping: 18,
      }}
      whileHover={{ scale: 1.04, y: -2 }}
      className={`relative p-4 sm:p-5 text-white bg-gradient-to-br ${item.leafGradient} ${leafRadiusClass} shadow-[0_10px_25px_-5px_rgba(18,48,31,0.3)] border ${
        item.isCurrent
          ? 'border-[#4ADE80]/80 shadow-[0_0_20px_rgba(74,222,128,0.25)]'
          : 'border-[#2C5F3E]/60'
      } overflow-hidden cursor-default select-none`}
    >
      {/* Decorative Organic Leaf Veins */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-20"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
      >
        <path
          d={
            isLeft
              ? 'M 290 55 C 200 52, 100 48, 20 20'
              : 'M 20 55 C 100 52, 200 48, 290 20'
          }
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d={
            isLeft
              ? 'M 210 53 L 170 30 M 150 50 L 110 32 M 90 44 L 55 35'
              : 'M 90 53 L 130 30 M 150 50 L 190 32 M 210 44 L 245 35'
          }
          stroke="#FFFFFF"
          strokeWidth="0.75"
          strokeLinecap="round"
        />
      </svg>

      {item.isCurrent && (
        <div className="absolute top-2.5 right-3.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#4ADE80]/20 border border-[#4ADE80]/40 text-[10px] font-bold text-[#4ADE80]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-pulse" />
          <span>Active</span>
        </div>
      )}

      <div className="relative z-10 flex flex-col">
        <h3 className="text-base sm:text-lg font-black text-white tracking-tight leading-snug">
          {item.title}
        </h3>

        <p style={{ color: item.accentColor }} className="text-sm font-bold mt-0.5">
          {item.company}
        </p>

        <p className="text-xs font-medium text-[#E8DFCB]/90 mt-1.5 flex items-center gap-1.5">
          <span>{item.duration}</span>
          <span className="text-[#A3B899]">•</span>
          <span>{item.mode}</span>
        </p>

        {primaryProject && primaryProject.major_tools && primaryProject.major_tools.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap gap-1">
            {primaryProject.major_tools.slice(0, 3).map((tool, tIdx) => (
              <span
                key={tIdx}
                className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-black/25 text-[#D5DECE] border border-white/10"
              >
                {tool}
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        className={`hidden md:block absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#163823] border border-white/30 ${
          isLeft ? '-right-1' : '-left-1'
        }`}
      />
    </motion.div>
  );
}
