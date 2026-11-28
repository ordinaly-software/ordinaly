"use client";

import React, { useState } from "react";
import { Modal, ModalFooter } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Edit, Upload, Plus, Play, MapPin, Calendar, Wand2 } from "lucide-react";
import Slider from "@/components/ui/slider";
import Dropdown, { DropdownOption } from "../ui/dropdown";
import { DatePicker, TimePicker } from "../ui/date-time-picker";
import { ModalCloseButton } from "../ui/modal-close-button";
import Image from "next/image";
import type { Course } from "./admin-courses-tab";

export interface CourseFormData {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  bonified_course_link?: string;
  youtube_video_url?: string;
  image: string;
  price: string | number;
  max_attendants: string | number;
  location: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  periodicity: string;
  weekdays: number[];
  week_of_month: number | null;
  interval: number;
  timezone: string;
  exclude_dates: string[];
  draft?: boolean;
  enrolled_count?: number;
}

export interface CourseEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  showEditModal: boolean;
  formData: CourseFormData;
  setFormData: React.Dispatch<React.SetStateAction<CourseFormData>>;
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
  previewUrl: string;
  setPreviewUrl: (url: string) => void;
  handleFileSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleFileDrop: (event: React.DragEvent<HTMLDivElement>) => void;
  t: (key: string, params?: Record<string, string | number | Date>) => string;
  resetForm: () => void;
}

// Lowercase, accent-free, hyphen-separated; the backend caps slugs at 100 characters
const slugifyTitle = (title: string) =>
  title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/, "");

// Custom image loader to handle potential URL issues
const imageLoader = ({ src, width, quality }: { src: string; width: number; quality?: number }) => {
  if (!src || src === 'undefined' || src === 'null') {
    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjI0IiBoZWlnaHQ9IjI0IiBmaWxsPSIjZjNmNGY2Ii8+CjxwYXRoIGQ9Im0xMiA2LTItMiA0IDRoNCIgc3Ryb2tlPSIjOWNhM2FmIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIvPgo8L3N2Zz4K';
  }
  return `${src}?w=${width}&q=${quality || 75}`;
};

const CourseEditModal: React.FC<CourseEditModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  showEditModal,
  formData,
  setFormData,
  selectedFile,
  setSelectedFile,
  previewUrl,
  setPreviewUrl,
  handleFileSelect,
  handleFileDrop,
  t,
}) => {
    const [isDragOver, setIsDragOver] = useState(false);

    // Timezone options
    const timezoneOptions: DropdownOption[] = [
      { value: 'Europe/Madrid', label: 'Europe/Madrid (CET)' },
      { value: 'Europe/London', label: 'Europe/London (GMT)' },
      { value: 'Europe/Paris', label: 'Europe/Paris (CET)' },
      { value: 'America/New_York', label: 'America/New_York (EST)' },
      { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST)' },
      { value: 'UTC', label: 'UTC' }
    ];
    // Week of month options
    const weekOfMonthOptions: DropdownOption[] = [
      { value: '', label: t("form.weekOfMonth.any") },
      { value: '1', label: t("form.weekOfMonth.first") },
      { value: '2', label: t("form.weekOfMonth.second") },
      { value: '3', label: t("form.weekOfMonth.third") },
      { value: '4', label: t("form.weekOfMonth.fourth") },
      { value: '-1', label: t("form.weekOfMonth.last") }
    ];
    // Periodicity options for recurrence pattern
    const periodicityOptions: DropdownOption[] = [
      { value: 'once', label: t("form.periodicity.once") },
      { value: 'daily', label: t("form.periodicity.daily") },
      { value: 'weekly', label: t("form.periodicity.weekly") },
      { value: 'biweekly', label: t("form.periodicity.biweekly") },
      { value: 'monthly', label: t("form.periodicity.monthly") }
    ];

    // Days of the week with internationalization
    const daysOfWeek = [
      { key: 'monday', short: t("form.weekdays.monday.short"), full: t("form.weekdays.monday.full") },
      { key: 'tuesday', short: t("form.weekdays.tuesday.short"), full: t("form.weekdays.tuesday.full") },
      { key: 'wednesday', short: t("form.weekdays.wednesday.short"), full: t("form.weekdays.wednesday.full") },
      { key: 'thursday', short: t("form.weekdays.thursday.short"), full: t("form.weekdays.thursday.full") },
      { key: 'friday', short: t("form.weekdays.friday.short"), full: t("form.weekdays.friday.full") },
      { key: 'saturday', short: t("form.weekdays.saturday.short"), full: t("form.weekdays.saturday.full") },
      { key: 'sunday', short: t("form.weekdays.sunday.short"), full: t("form.weekdays.sunday.full") }
    ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={showEditModal ? t("editCourse") : t("createCourse")}
      showHeader={true}
      className="max-w-4xl"
      footer={
        <ModalFooter>
        <div className="flex justify-end gap-3">
          <Button
            variant="ghost"
            onClick={onClose}
            className="px-6 py-2 text-slate-medium dark:text-cloud-medium hover:text-slate-dark dark:hover:text-ivory-light hover:bg-[var(--swatch--ivory-medium)] dark:hover:bg-[var(--swatch--slate-medium)] transition-all duration-200"
          >
            {t("form.cancel")}
          </Button>
          <Button
            onClick={onSubmit}
            className="px-6 py-2 bg-clay-fill dark:bg-clay-fill hover:bg-[var(--swatch--flame)] text-white dark:text-white shadow-lg hover:shadow-xl transition-all duration-200 flex items-center space-x-2"
          >
            <span>{showEditModal ? t("form.update") : t("form.create")}</span>
            {showEditModal ? <Edit className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </Button>
        </div>
        </ModalFooter>
      }
    >
      <div className="space-y-6">
        {/* Course Title with Draft Toggle */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="title" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
              <div className="w-5 h-5 bg-[color-mix(in_srgb,var(--swatch--clay)_10%,transparent)] rounded flex items-center justify-center">
                <FileText className="w-3 h-3 text-[var(--swatch--clay)]" />
              </div>
              <span>{t("form.titleRequired")}</span>
            </Label>
            <div className="flex items-center gap-2">
              <Label htmlFor="draft" className="text-sm font-medium cursor-pointer text-[var(--swatch--clay)] flex items-center gap-1">
                <FileText className="w-4 h-4 text-[var(--swatch--clay)]" />
                {t("form.draftMode")}
              </Label>
              <Slider
                checked={!!formData.draft}
                onChange={() => setFormData(prev => ({ ...prev, draft: !prev.draft }))}
                className="mr-2"
                color="orange"
              />
            </div>
          </div>
          <Input
            id="title"
            value={formData.title ?? ""}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
            placeholder={t("form.titlePlaceholder")}
            className="h-12 border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-[var(--swatch--clay)] focus:ring-[color-mix(in_srgb,var(--swatch--clay)_20%,transparent)] rounded-xl transition-all duration-200"
            required
          />
          {!!formData.enrolled_count && formData.enrolled_count > 0 && (
            <span className="ml-2 text-xs text-red-500 font-semibold" title={t("form.draftDisabledWithEnrollments")}>{t("form.draftDisabledWithEnrollments")}</span>
          )}
        </div>


          {/* Course Subtitle */}
          <div className="space-y-3">
            <Label htmlFor="subtitle" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
              <div className="w-5 h-5 bg-cobalt/10 dark:bg-cobalt/20 rounded flex items-center justify-center">
                <span className="text-xs font-bold text-cobalt dark:text-cobalt-light">S</span>
              </div>
              <span>{t("form.subtitleOptional")}</span>
            </Label>
            <Input
              id="subtitle"
              value={formData.subtitle ?? ""}
              onChange={(e) => setFormData(prev => ({...prev, subtitle: e.target.value}))}
              placeholder={t("form.subtitlePlaceholder")}
              className="h-12 border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-cobalt focus:ring-cobalt/20 rounded-xl transition-all duration-200"
            />
          </div>

          {/* Bonified Course Link */}
          <div className="space-y-3">
            <Label htmlFor="bonified_course_link" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
              <div className="w-5 h-5 bg-[color-mix(in_srgb,var(--swatch--clay)_10%,transparent)] rounded flex items-center justify-center">
                <span className="text-xs font-bold text-[var(--swatch--clay)]">€</span>
              </div>
              <span>{t("form.bonifiedCourseLinkOptional")}</span>
            </Label>
            <Input
              id="bonified_course_link"
              value={formData.bonified_course_link ?? ""}
              onChange={(e) => setFormData(prev => ({...prev, bonified_course_link: e.target.value}))}
              placeholder={t("form.bonifiedCourseLinkPlaceholder")}
              className="h-12 border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-[var(--swatch--clay)] focus:ring-[color-mix(in_srgb,var(--swatch--clay)_20%,transparent)] rounded-xl transition-all duration-200"
            />
            <p className="text-xs text-slate-light dark:text-cloud-medium">
              {t("form.bonifiedCourseLinkHelp")}
            </p>
          </div>

          {/* Slug (optional) */}
          <div className="space-y-3">
            <Label htmlFor="slug" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
              <div className="w-5 h-5 bg-[var(--swatch--oat)] dark:bg-[var(--swatch--slate-dark)] rounded flex items-center justify-center">
                <span className="text-xs font-bold text-slate-medium">#</span>
              </div>
              <span>{t("form.slugOptional")}</span>
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              {/* Input wraps itself in a div, so the flex item is this wrapper */}
              <div className="min-w-0 flex-1">
                <Input
                  id="slug"
                  value={formData.slug ?? ""}
                  onChange={(e) => setFormData(prev => ({...prev, slug: e.target.value}))}
                  placeholder={t("form.slugPlaceholder")}
                  className="h-12 border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-[var(--swatch--slate-medium)] focus:ring-[color-mix(in_srgb,var(--swatch--slate-medium)_20%,transparent)] rounded-xl transition-all duration-200"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={!formData.title?.trim() || !!formData.slug?.trim()}
                onClick={() => setFormData(prev => ({...prev, slug: slugifyTitle(prev.title ?? "")}))}
                className="h-12 shrink-0 gap-2 rounded-full active:scale-[0.97] transition-transform motion-reduce:transition-none"
              >
                <Wand2 className="h-4 w-4" />
                {t("form.generateSlug")}
              </Button>
            </div>
            {/* Slug validation: only ASCII letters, numbers, underscores and hyphens are allowed */}
            {(() => {
              const slugVal = formData.slug ?? "";
              if (!slugVal) return null;
              const slugRegex = /^[A-Za-z0-9_-]+$/;
              if (!slugRegex.test(slugVal)) {
                return <div className="text-xs text-red-600 font-semibold mt-1">{t('form.slugInvalid')}</div>;
              }
              return null;
            })()}
          </div>

        {/* Course Description */}
        <div className="space-y-3">
          <Label htmlFor="description" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
            <div className="w-5 h-5 bg-[color-mix(in_srgb,var(--swatch--fig)_10%,transparent)] dark:bg-[color-mix(in_srgb,var(--swatch--fig)_20%,transparent)] rounded flex items-center justify-center">
              <Edit className="w-3 h-3 text-[var(--swatch--fig)]" />
            </div>
            <span>{t("form.descriptionRequired")}</span>
          </Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData(prev => ({...prev, description: e.target.value}))}
            placeholder={t("form.descriptionPlaceholder")}
            rows={10}
            className="border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-[var(--swatch--clay)] focus:ring-[color-mix(in_srgb,var(--swatch--clay)_20%,transparent)] rounded-xl transition-all duration-200 resize-none font-mono text-sm"
            required
          />
          <div className="flex items-center gap-2">
            <div className="text-xs text-slate-light dark:text-cloud-medium">
              {t("form.markdownSupported")}
            </div>
            <div className="text-xs ml-auto">
              {formData.description.length}/10000
            </div>
          </div>
        </div>

        {/* Image Upload */}
        <div className="space-y-3">
          <Label htmlFor="image" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
            <div className="w-5 h-5 bg-[color-mix(in_srgb,var(--swatch--clay)_10%,transparent)] rounded flex items-center justify-center">
              <Upload className="w-3 h-3 text-[var(--swatch--clay)]" />
            </div>
            <span>{!showEditModal ? t("form.imageRequired") : t("form.imageOptional")}</span>
          </Label>
          <div
            className={`border-2 border-dashed rounded-xl p-1 transition-all duration-200 hover:border-cobalt hover:bg-cobalt/5 max-w-xs mx-auto ${isDragOver ? 'border-cobalt bg-cobalt/5' : 'border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)]'}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={(e) => { e.preventDefault(); setIsDragOver(false); }}
            onDrop={(e) => { e.preventDefault(); setIsDragOver(false); handleFileDrop(e); }}
          >
            <input
              type="file"
              id="image"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <div className="text-center">
              {selectedFile ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="flex items-center space-x-1 bg-[color-mix(in_srgb,var(--swatch--clay)_10%,transparent)] px-2 py-1 rounded-xl">
                    <FileText className="w-4 h-4 text-[var(--swatch--clay)]" />
                    <span className="text-xs font-medium text-[var(--swatch--clay)]">
                      {selectedFile.name}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-8 h-8 mx-auto bg-[var(--swatch--oat)] dark:bg-[var(--swatch--slate-dark)] rounded-full flex items-center justify-center">
                    <Upload className="w-5 h-5 text-slate-light dark:text-cloud-medium" />
                  </div>
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => document.getElementById('image')?.click()}
                      className="border-[var(--swatch--clay)] text-[var(--swatch--clay)] hover:bg-clay-fill hover:text-white dark:text-white transition-all duration-200 text-xs px-2 py-1"
                    >
                      {t("form.chooseImageText")}
                    </Button>
                    <p className="text-[10px] text-slate-light mt-1">{t("form.imageRecommendation")}</p>
                  </div>
                </div>
              )}
            </div>

            {previewUrl && previewUrl !== 'undefined' && previewUrl !== 'null' && (
              <div className="mt-3 relative w-48 h-48 rounded-xl overflow-hidden bg-[var(--swatch--oat)] dark:bg-[var(--swatch--slate-dark)] mx-auto">
                <Image
                  loader={imageLoader}
                  src={previewUrl}
                  alt="Preview"
                  fill
                  className="object-cover"
                  sizes="128px"
                  onError={() => {

                    setPreviewUrl("");
                  }}
                />
                <ModalCloseButton
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl("");
                  }}
                  variant="light"
                  size="sm"
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                />
              </div>
            )}
          </div>
        </div>

        {/* Video */}
        <div className="space-y-3">
          <Label htmlFor="youtube_video_url" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
            <div className="w-5 h-5 bg-[color-mix(in_srgb,var(--swatch--clay)_10%,transparent)] rounded flex items-center justify-center">
              <Play className="w-3 h-3 text-[var(--swatch--clay)]" />
            </div>
            <span>{t("form.video")}</span>
          </Label>
          <Input
            id="youtube_video_url"
            type="url"
            value={formData.youtube_video_url ?? ""}
            onChange={(e) => setFormData(prev => ({ ...prev, youtube_video_url: e.target.value }))}
            placeholder={t("form.videoPlaceholder")}
            className="h-12 border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-[var(--swatch--clay)] focus:ring-[color-mix(in_srgb,var(--swatch--clay)_20%,transparent)] rounded-xl transition-all duration-200"
          />
          <p className="text-xs text-slate-light dark:text-cloud-medium">
            {t("form.videoHelp")}
          </p>
        </div>

        {/* Price and Max Attendants */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <Label htmlFor="price" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
              <div className="w-5 h-5 bg-[color-mix(in_srgb,var(--swatch--clay)_10%,transparent)] rounded flex items-center justify-center">
                <span className="text-xs font-bold text-[var(--swatch--clay)]">€</span>
              </div>
              <span>{t("form.price")}</span>
            </Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min="0"
              max="999999.99"
              value={formData.price ?? ""}
              onChange={(e) => setFormData(prev => ({...prev, price: e.target.value}))}
              placeholder={t("form.pricePlaceholder")}
              className="h-12 border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-[var(--swatch--clay)] focus:ring-[color-mix(in_srgb,var(--swatch--clay)_20%,transparent)] rounded-xl transition-all duration-200"
            />
            {/* Price validation */}
            {(() => {
              const price = parseFloat(formData.price as string);
              if (formData.price === "" || isNaN(price)) return null;
              if (price < 0 || price > 999999.99) {
                return <div className="text-xs text-red-600 font-semibold mt-1">{t('messages.validation.priceRange', { min: 0, max: 999999.99 })}</div>;
              }
              if (price >= 0.01 && price <= 0.49) {
                return <div className="text-xs text-red-600 font-semibold mt-1">{t('messages.validation.priceForbiddenRange', { min: 0.01, max: 0.49 })}</div>;
              }
              return null;
            })()}
          </div>

          <div className="space-y-3">
            <Label htmlFor="max_attendants" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
              <div className="w-5 h-5 bg-cobalt/10 dark:bg-cobalt/20 rounded flex items-center justify-center">
                <span className="text-xs font-bold text-cobalt dark:text-cobalt-light">#</span>
              </div>
              <span>{t("form.maxAttendantsRequired")}</span>
            </Label>
            <Input
              id="max_attendants"
              type="number"
              min="1"
              value={formData.max_attendants ?? ""}
              onChange={(e) => setFormData(prev => ({...prev, max_attendants: e.target.value}))}
              placeholder={t("form.maxAttendantsPlaceholder")}
              className="h-12 border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-cobalt focus:ring-cobalt/20 rounded-xl transition-all duration-200"
              required
            />
          </div>
        </div>

          {/* Location */}
          <div className="space-y-3">
            <Label htmlFor="location" className="flex items-center space-x-2 text-sm font-semibold text-slate-dark dark:text-cloud-medium">
              <div className="w-5 h-5 bg-[color-mix(in_srgb,var(--swatch--clay)_10%,transparent)] rounded flex items-center justify-center">
                <MapPin className="w-3 h-3 text-[var(--swatch--clay)]" />
              </div>
              <span>{t("form.locationOptional")}</span>
            </Label>
            <Input
              id="location"
              value={formData.location ?? ""}
              onChange={(e) => setFormData(prev => ({...prev, location: e.target.value}))}
              placeholder={t("form.locationPlaceholder")}
              className="h-12 border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-[var(--swatch--clay)] focus:ring-[color-mix(in_srgb,var(--swatch--clay)_20%,transparent)] rounded-xl transition-all duration-200"
            />
          </div>

          {/* Professional Scheduling Section */}
        <div className="space-y-6 p-6 bg-[var(--swatch--ivory-medium)] dark:bg-[var(--swatch--slate-dark)] rounded-xl border border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)]">
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 bg-cobalt rounded flex items-center justify-center">
              <Calendar className="w-3 h-3 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-slate-dark dark:text-ivory-light">
              {t("form.scheduleSettings")}
            </h3>
          </div>
          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date" className="text-sm font-medium text-slate-dark dark:text-cloud-medium">
                {t("form.startDateRequired")}
              </Label>
              <DatePicker
                id="start_date"
                value={formData.start_date ?? ""}
                onChange={(value) => setFormData(prev => ({...prev, start_date: value}))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_date" className="text-sm font-medium text-slate-dark dark:text-cloud-medium">
                {t("form.endDateRequired")}
              </Label>
              <DatePicker
                id="end_date"
                value={formData.end_date ?? ""}
                onChange={(value) => setFormData(prev => ({...prev, end_date: value}))}
                required
              />
            </div>
          </div>
          {/* Time Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_time" className="text-sm font-medium text-slate-dark dark:text-cloud-medium">
                {t("form.startTimeRequired")}
              </Label>
              <TimePicker
                id="start_time"
                value={formData.start_time ?? ""}
                onChange={(value) => setFormData(prev => ({...prev, start_time: value}))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_time" className="text-sm font-medium text-slate-dark dark:text-cloud-medium">
                {t("form.endTimeRequired")}
              </Label>
              <TimePicker
                id="end_time"
                value={formData.end_time ?? ""}
                onChange={(value) => setFormData(prev => ({...prev, end_time: value}))}
                required
              />
            </div>
          </div>
          {/* Periodicity, Interval and Timezone */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2 min-w-0">
              <Label htmlFor="periodicity" className="text-sm font-medium text-slate-dark dark:text-cloud-medium">
                {t("form.periodicityRequired")}
              </Label>
              <Dropdown
                options={periodicityOptions}
                value={formData.periodicity ?? ""}
                onChange={(value) => setFormData(prev => ({...prev, periodicity: value as Course['periodicity']}))}
                width="100%"
                minWidth="0px"
                className="w-full"
                buttonClassName="text-left"
                theme="orange"
                placeholder={t("form.periodicity.once")}
              />
            </div>
            <div className="space-y-2 min-w-0">
              <Label htmlFor="interval" className="text-sm font-medium text-slate-dark dark:text-cloud-medium">
                {t("form.intervalOptional")}
              </Label>
              <Input
                id="interval"
                type="number"
                min="1"
                max="52"
                value={formData.periodicity === 'once' ? 1 : formData.interval ?? ""}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 1;
                  setFormData(prev => ({
                    ...prev,
                    interval: prev.periodicity === 'once' ? 1 : val
                  }));
                }}
                placeholder={t("form.intervalPlaceholder")}
                className="h-12 border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] focus:border-cobalt focus:ring-cobalt/20 rounded-xl transition-all duration-200"
                disabled={formData.periodicity === 'once'}
              />
            </div>
            <div className="space-y-2 min-w-0">
              <Label htmlFor="timezone" className="text-sm font-medium text-slate-dark dark:text-cloud-medium">
                {t("form.timezoneOptional")}
              </Label>
              <Dropdown
                options={timezoneOptions}
                value={formData.timezone ?? ""}
                onChange={(value) => setFormData(prev => ({...prev, timezone: value}))}
                theme="orange"
                width="100%"
                minWidth="0px"
                className="w-full"
                buttonClassName="text-left"
              />
            </div>
          </div>
          {/* Weekdays Selection (for weekly/biweekly patterns) */}
          {(formData.periodicity === 'weekly' || formData.periodicity === 'biweekly') && (
            <div className="space-y-3">
              <Label className="text-sm font-medium text-slate-dark dark:text-cloud-medium">
                {t("form.weekdaysOptional")}
              </Label>
              <div className="grid grid-cols-7 gap-2">
                {daysOfWeek.map((day, idx) => (
                  <label key={day.key} className="flex flex-col items-center space-y-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(formData.weekdays ?? []).includes(idx)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFormData(prev => ({...prev, weekdays: [...(prev.weekdays ?? []), idx]}));
                        } else {
                          setFormData(prev => ({...prev, weekdays: (prev.weekdays ?? []).filter((d: number) => d !== idx)}));
                        }
                      }}
                      className="rounded border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] text-cobalt dark:text-cobalt-light focus:ring-cobalt/20"
                    />
                    <span className="text-xs text-slate-medium dark:text-cloud-medium" title={day.full}>
                      {day.short}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {/* Monthly Pattern Settings */}
          {formData.periodicity === 'monthly' && (
            <div className="space-y-2">
              <Label htmlFor="week_of_month" className="text-sm font-medium text-slate-dark dark:text-cloud-medium">
                {t("form.weekOfMonthOptional")}
              </Label>
              <Dropdown
                options={weekOfMonthOptions}
                value={formData.week_of_month?.toString() || ''}
                onChange={(value) => setFormData(prev => ({...prev, week_of_month: value ? parseInt(value) : null}))}
                placeholder={t("form.weekOfMonth.any")}
                theme="orange"
                width="100%"
              />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default CourseEditModal;
