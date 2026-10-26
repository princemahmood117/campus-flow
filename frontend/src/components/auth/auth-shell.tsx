"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { BarChart3, GraduationCap, ShieldCheck, Users } from "lucide-react";
import { motion } from "motion/react";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { Logo } from "@/components/layout/logo";
import { APP_NAME } from "@/lib/constants";

gsap.registerPlugin(useGSAP);

const features = [
  { icon: Users, text: "Students, teachers and parents in one place" },
  { icon: BarChart3, text: "Attendance, exams and fees with live analytics" },
  { icon: ShieldCheck, text: "Role-based access with full audit trail" },
];

export function AuthShell({ children }: { children: ReactNode }) {
  const panelRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.from(".brand-item", {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.12,
        ease: "power3.out",
      });
      gsap.to(".orb", {
        y: -24,
        duration: 3,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
        stagger: 0.5,
      });
    },
    { scope: panelRef }
  );

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div
        ref={panelRef}
        className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between"
      >
        <div className="orb absolute -top-20 -right-20 size-72 rounded-full bg-white/10" />
        <div className="orb absolute -bottom-24 left-10 size-96 rounded-full bg-white/10" />

        <div className="brand-item relative flex items-center gap-2 text-xl font-bold">
          <GraduationCap className="size-7" />
          {APP_NAME}
        </div>

        <div className="relative space-y-6">
          <h1 className="brand-item text-4xl leading-tight font-bold">
            Run your entire school
            <br />
            from one dashboard.
          </h1>
          <ul className="space-y-4">
            {features.map(({ icon: Icon, text }) => (
              <li key={text} className="brand-item flex items-center gap-3 text-primary-foreground/90">
                <span className="flex size-9 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="size-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="brand-item relative text-sm text-primary-foreground/70">
          © {new Date().getFullYear()} {APP_NAME}
        </p>
      </div>

      <div className="relative flex flex-col px-6 py-8">
        <div className="flex items-center justify-between">
          <div className="lg:invisible">
            <Logo />
          </div>
          <ThemeToggle />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8"
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}