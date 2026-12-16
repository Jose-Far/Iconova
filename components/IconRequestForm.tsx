"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";
import { useToast } from "@/components/Toast";

export function IconRequestForm() {
  const [iconName, setIconName] = useState("");
  const [category, setCategory] = useState("startup");
  const [notes, setNotes] = useState("");
  const { showToast } = useToast();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const subject = encodeURIComponent(
      `[${SITE_NAME} Asset Request] ${iconName.trim() || "New Design Asset"}`,
    );
    const body = encodeURIComponent(
      `Icon Idea: ${iconName}\nSuggested Category: ${category}\nNotes: ${notes || "N/A"}`,
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    showToast(`Opening email draft for "${iconName || "icon request"}"`, "success");
    setIconName("");
    setNotes("");
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="request-icon-name"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Icon Name or Concept
          </label>
          <input
            id="request-icon-name"
            type="text"
            required
            value={iconName}
            onChange={(e) => setIconName(e.target.value)}
            placeholder="e.g., 3D Trophy or Credit Card"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="request-icon-category"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Category
          </label>
          <select
            id="request-icon-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="startup">Startup</option>
            <option value="security">Security</option>
            <option value="communication">Communication</option>
            <option value="finance">Finance</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="request-icon-notes"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          Use Case / Details (optional)
        </label>
        <textarea
          id="request-icon-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Tell us where you plan to use it or specific angles/details you'd like."
          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
        />
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:from-violet-500 hover:to-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        <span>Submit Request to {SITE_NAME}</span>
      </button>
    </form>
  );
}
