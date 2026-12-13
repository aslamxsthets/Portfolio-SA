import React, { useState } from 'react';
import { projectsData } from '../../data/projects';
import { ProjectItem } from '../../types';
import { ProjectModal } from './ProjectModal';
import DepthCarousel from '../common/DepthCarousel';
import { soundEngine } from '../../utils/sound';

export const Projects: React.FC = () => {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  return (
    <section id="projects" className="site-section px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 text-center">
          <div className="eyebrow mb-2">Selected Work</div>
          <h3 className="section-title text-4xl sm:text-5xl">
            Projects
          </h3>
        </div>

        <DepthCarousel
          label="Projects carousel"
          cardWidth={350}
          cardHeight={430}
          className="depth-carousel--projects"
        >
          {projectsData.map((project) => (
            <div
              key={project.id}
              className="animated-card parallax-card project-card group relative rounded-sm p-6 bg-[#252820] text-[#f0dfbd] border-2 border-[#4f6841] dark:border-neutral-700 shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 flex flex-col justify-between overflow-hidden cursor-pointer"
              onClick={() => {
                soundEngine.playWhoosh();
                setSelectedProject(project);
              }}
            >
              <div>
                {/* Category & Status */}
                <div className="flex items-center justify-between gap-2 mb-3 pt-1">
                  <span className="text-[11px] font-mono font-bold text-[#4f6841] uppercase tracking-wider">
                    {project.category.split('/')[0]}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                    project.isLabEnvironment
                      ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-800'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                  }`}>
                    {project.isLabEnvironment ? 'LAB ENVIRONMENT' : project.status}
                  </span>
                </div>

                {/* Project Title */}
                <h3 className="font-bold text-xl text-[#fff1cf] group-hover:text-[#d3ac51] transition-colors mb-2 leading-snug">
                  {project.title}
                </h3>

                {project.focus && (
                  <p className="text-xs font-mono text-[#c8c0a5] mb-3 font-semibold">
                    ✦ {project.focus}
                  </p>
                )}

                {/* Description Excerpt */}
                <p className="text-xs sm:text-sm text-[#c8c0a5] leading-relaxed line-clamp-3 mb-4">
                  {project.description}
                </p>
              </div>

              <div>
                {/* Technology chips */}
                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-neutral-100 dark:border-neutral-800 mb-4">
                  {project.technologies.slice(0, 3).map((tech, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-[11px] font-mono text-neutral-700 dark:text-neutral-300 font-medium"
                    >
                      {tech}
                    </span>
                  ))}
                  {project.technologies.length > 3 && (
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono text-neutral-400">
                      +{project.technologies.length - 3} more
                    </span>
                  )}
                </div>

              </div>
            </div>
          ))}
        </DepthCarousel>
      </div>

      {/* Project Deep Modal */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
};
