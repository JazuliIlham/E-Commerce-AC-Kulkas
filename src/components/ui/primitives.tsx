import React from "react";
import { cn } from "@/lib/utils";

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "success" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary:
      "bg-[#0066CC] text-white hover:bg-[#0052A3] disabled:bg-slate-300 disabled:text-slate-500",
    secondary:
      "bg-[#0F1E2E] text-white hover:bg-[#1E3348] disabled:bg-slate-300",
    outline:
      "border border-[#CBD5E1] bg-white text-[#0F1E2E] hover:bg-slate-50 disabled:opacity-50",
    ghost: "bg-transparent text-[#0F1E2E] hover:bg-slate-100",
    success:
      "bg-[#0E9F6E] text-white hover:bg-[#098259] disabled:bg-slate-300",
    danger:
      "bg-red-600 text-white hover:bg-red-700 disabled:bg-slate-300",
  };

  const sizes = {
    sm: "h-9 px-3 text-xs font-semibold rounded-lg",
    md: "h-11 px-4 text-sm font-semibold rounded-xl",
    lg: "h-12 px-6 text-sm font-semibold rounded-xl",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "blue" | "green" | "amber" | "red";
  className?: string;
}) {
  const tones = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    blue: "bg-blue-50 text-[#0066CC] border-blue-200",
    green: "bg-emerald-50 text-[#0E9F6E] border-emerald-200",
    amber: "bg-amber-50 text-[#B45309] border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F1E2E] placeholder:text-slate-400 focus:border-[#0066CC] focus:outline-none",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F1E2E] focus:border-[#0066CC] focus:outline-none",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F1E2E] placeholder:text-slate-400 focus:border-[#0066CC] focus:outline-none",
        className
      )}
      {...props}
    />
  );
}
