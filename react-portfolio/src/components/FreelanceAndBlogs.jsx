import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Server, BookOpen } from 'lucide-react';
import { fetchFreelanceData, fetchBlogsData } from '../services/portfolioApi';

export default function FreelanceAndBlogs() {
  const [freelanceProjects, setFreelanceProjects] = useState([]);
  const [technicalBlogs, setTechnicalBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [freeRes, blogRes] = await Promise.all([
        fetchFreelanceData(),
        fetchBlogsData(),
      ]);
      setFreelanceProjects(
        Array.isArray(freeRes)
          ? freeRes.map((item) => ({
              id: item.id,
              name: item.company_name,
              tools: Array.isArray(item.major_tools) ? item.major_tools : [],
              url: item.link || '',
              status: item.project_status || 'Live',
            }))
          : []
      );
      setTechnicalBlogs(
        Array.isArray(blogRes)
          ? blogRes.map((blog) => ({
              id: blog.id,
              name: blog.title,
              tools: Array.isArray(blog.tools) ? blog.tools : [],
              url: blog.url || '',
            }))
          : []
      );
    } catch (err) {
      setError(err?.message || 'Unable to load freelance and blog records from Backend API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchFreelanceData(), fetchBlogsData()])
      .then(([freeRes, blogRes]) => {
        if (!active) return;
        setFreelanceProjects(
          Array.isArray(freeRes)
            ? freeRes.map((item) => ({
                id: item.id,
                name: item.company_name,
                tools: Array.isArray(item.major_tools) ? item.major_tools : [],
                url: item.link || '',
                status: item.project_status || 'Live',
              }))
            : []
        );
        setTechnicalBlogs(
          Array.isArray(blogRes)
            ? blogRes.map((blog) => ({
                id: blog.id,
                name: blog.title,
                tools: Array.isArray(blog.tools) ? blog.tools : [],
                url: blog.url || '',
              }))
            : []
        );
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load freelance and blog records from Backend API.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="freelance-blogs"
      className="py-20 lg:py-24 bg-[#F2EBDC] text-[#12301F] border-t border-[#D9CFB8] overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#12301F] tracking-tight mb-12 sm:mb-16 text-center">
          Freelance &amp; Blogs
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
          {/* LEFT: FREELANCE */}
          <motion.div
            initial={{ opacity: 0, x: -70 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-5"
          >
            <div className="flex items-center gap-2.5 pb-2 border-b border-[#D9CFB8]">
              <Server className="w-5 h-5 text-[#2E6A47]" />
              <h3 className="text-xl font-bold text-[#12301F]">Freelance</h3>
            </div>

            <div className="flex flex-col gap-4">
              {loading && freelanceProjects.length === 0 ? (
                [0, 1].map((idx) => (
                  <div key={idx} className="h-44 rounded-2xl bg-[#12301F]/10 border border-[#D9CFB8] animate-pulse" />
                ))
              ) : error && freelanceProjects.length === 0 ? (
                <div className="p-5 rounded-2xl bg-red-900/10 border border-red-900/20 text-xs text-[#12301F]">
                  <p className="font-semibold">Unable to load freelance projects from Backend API.</p>
                  <button
                    type="button"
                    onClick={loadData}
                    className="mt-2 px-3 py-1 rounded-full bg-[#12301F] text-white font-semibold cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                freelanceProjects.map((item) => (
                  <motion.div
                    key={item.id}
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="bg-[#FAF7F0] rounded-2xl p-6 border border-[#D9CFB8] shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-5"
                  >
                    <div>
                      <h4 className="text-xl font-bold text-[#12301F]">{item.name}</h4>

                      <div className="flex flex-wrap gap-2 mt-3.5">
                        {item.tools.map((tool) => (
                          <span
                            key={tool}
                            className="px-3 py-1 rounded-full bg-[#EAE2D0] border border-[#D9CFB8] text-xs font-medium text-[#12301F]"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>

                    {item.url && (
                      <div>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#12301F] text-white hover:bg-[#1B4630] text-xs font-semibold transition-all"
                        >
                          <span>Visit Site</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>

          {/* RIGHT: BLOGS */}
          <motion.div
            initial={{ opacity: 0, x: 70 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            className="flex flex-col gap-5"
          >
            <div className="flex items-center gap-2.5 pb-2 border-b border-[#D9CFB8]">
              <BookOpen className="w-5 h-5 text-[#2E6A47]" />
              <h3 className="text-xl font-bold text-[#12301F]">Blogs</h3>
            </div>

            <div className="flex flex-col gap-4">
              {loading && technicalBlogs.length === 0 ? (
                [0, 1].map((idx) => (
                  <div key={idx} className="h-44 rounded-2xl bg-[#12301F]/10 border border-[#D9CFB8] animate-pulse" />
                ))
              ) : error && technicalBlogs.length === 0 ? (
                <div className="p-5 rounded-2xl bg-red-900/10 border border-red-900/20 text-xs text-[#12301F]">
                  <p className="font-semibold">Unable to load technical blogs from Backend API.</p>
                </div>
              ) : (
                technicalBlogs.map((blog) => (
                  <motion.div
                    key={blog.id}
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="bg-[#FAF7F0] rounded-2xl p-6 border border-[#D9CFB8] shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-5"
                  >
                    <div>
                      <h4 className="text-xl font-bold text-[#12301F] leading-snug">{blog.name}</h4>

                      <div className="flex flex-wrap gap-2 mt-3.5">
                        {blog.tools.map((tool) => (
                          <span
                            key={tool}
                            className="px-3 py-1 rounded-full bg-[#EAE2D0] border border-[#D9CFB8] text-xs font-medium text-[#12301F]"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>

                    {blog.url && (
                      <div>
                        <a
                          href={blog.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#12301F] text-white hover:bg-[#1B4630] text-xs font-semibold transition-all"
                        >
                          <span>Read Article</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
