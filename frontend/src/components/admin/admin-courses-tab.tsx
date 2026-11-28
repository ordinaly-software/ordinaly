"use client";

import { useEffect, useState } from "react";
import { useCourses } from "@/hooks/useCourses";
import type { CourseFormData } from "./admin-course-edit-modal";
import { useTranslations, useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AdminCourseCard from "./admin-course-card";
import Alert from "@/components/ui/alert";
import { getApiEndpoint, API_ENDPOINTS } from "@/lib/api-config";
import { 
  Plus, 
  Trash2, 
  Search,
  ArrowUpDown,
} from "lucide-react";
import { DeleteConfirmationModal } from "@/components/ui/delete-confirmation-modal";
import { Dropdown, DropdownOption } from "@/components/ui/dropdown";
import CourseEditModal from "./admin-course-edit-modal";
import CourseVisualizationModal from "./admin-course-modal";

// Flatten DRF field errors ({"field": ["msg", ...]}) into a readable message.
const formatFieldErrors = (errorData: unknown): string => {
  if (!errorData || typeof errorData !== "object") return "";
  return Object.values(errorData as Record<string, unknown>)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter((msg): msg is string => typeof msg === "string" && msg.trim() !== "")
    .join(" ");
};
import { PaginationControls } from "@/components/ui/pagination-controls";

export interface Course {
  id: number;
  slug?: string;
  title: string;
  subtitle?: string;
  description: string;
  bonified_course_link?: string | null;
  youtube_video_url?: string | null;
  image: string;
  price?: string | null;
  location: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  periodicity: 'once' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'custom';
  timezone: string;
  weekdays: number[];
  week_of_month?: number | null;
  interval: number;
  exclude_dates: string[];
  max_attendants: number;
  enrolled_count: number;
  created_at: string;
  updated_at: string;
  duration_hours?: number;
  formatted_schedule?: string;
  schedule_description?: string;
  next_occurrences?: string[];
  weekday_display?: string[];
  draft?: boolean;
}

interface Enrollment {
  id: number;
  user: number;
  course: number;
  enrolled_at: string;
  user_details?: {
    name: string;
    surname: string;
    email: string;
    company: string;
  };
}

type SortOption = 'title' | 'start_date' | 'end_date' | 'enrolled_count' | 'max_attendants' | 'created_at';
type SortOrder = 'asc' | 'desc';

const AdminCoursesTab = () => {
  const t = useTranslations("admin.courses");
  const tAdmin = useTranslations("admin");
  const locale = useLocale();

  // Helper function to get proper date locale
  const getDateLocale = (locale: string): string => {
    switch (locale) {
      case 'es':
        return 'es-ES';
      case 'en':
        return 'en-US';
      default:
        return 'en-US';
    }
  };

  const dateLocale = getDateLocale(locale);

  // Sort options for dropdown
  const sortOptions: DropdownOption[] = [
    { value: 'start_date', label: t("sorting.startDate") },
    { value: 'title', label: t("sorting.title") },
    { value: 'end_date', label: t("sorting.endDate") },
    { value: 'enrolled_count', label: t("sorting.enrollments") },
    { value: 'max_attendants', label: t("sorting.capacity") },
    { value: 'created_at', label: t("sorting.created") }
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

  // Helper function to convert weekday indices to internationalized names
  const formatWeekdays = (weekdays: number[]): string => {
    if (!weekdays || weekdays.length === 0) return '';
    return weekdays
      .sort((a, b) => a - b) // Sort weekdays to display in order
  .map(idx => daysOfWeek[idx]?.short || '')
      .filter(day => day !== '') // Remove any invalid indices
      .join(', ');
  };
  // Use admin mode to see drafts
  const { courses, isLoading, refetch } = useCourses({}, true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCourses, setSelectedCourses] = useState<number[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [selectedCourseForModal, setSelectedCourseForModal] = useState<Course | null>(null);
  const [courseEnrollments, setCourseEnrollments] = useState<Enrollment[]>([]);
  const [currentCourse, setCurrentCourse] = useState<Course | null>(null);
  const [alert, setAlert] = useState<{type: 'success' | 'error' | 'info' | 'warning', message: string} | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [courseToDuplicate, setCourseToDuplicate] = useState<Course | null>(null);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('start_date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [isLoadingEnrollments, setIsLoadingEnrollments] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formData, setFormData] = useState<CourseFormData>({
    title: "",
    slug: "",
    subtitle: "",
    description: "",
    bonified_course_link: "",
    youtube_video_url: "",
    image: "",
    price: "",
    location: "",
    start_date: "",
    end_date: "",
    start_time: "09:00",
    end_time: "17:00",
    periodicity: "once",
    timezone: "Europe/Madrid",
    weekdays: [],
    week_of_month: null,
    interval: 1,
    exclude_dates: [],
    max_attendants: "",
    draft: false
  });

  const normalizeDateInput = (value: string) => {
    if (!value) return "";
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const match = trimmed.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
    if (!match) return null;
    const [, day, month, year] = match;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  };

  const resetForm = () => {
  setFormData({
    title: "",
    slug: "",
    subtitle: "",
    description: "",
    bonified_course_link: "",
    youtube_video_url: "",
    image: "",
    price: "",
    location: "",
    start_date: "",
    end_date: "",
    start_time: "09:00",
    end_time: "17:00",
    periodicity: "once" as 'once' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'custom',
    timezone: "Europe/Madrid",
    weekdays: [] as number[],
    week_of_month: null as number | null,
    interval: 1,
    exclude_dates: [] as string[],
    max_attendants: "",
    draft: false
  });
    setSelectedFile(null);
    setPreviewUrl("");
  };

  const handleCreate = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const handleEdit = (course: Course) => {
    setCurrentCourse(course);
    setFormData({
      slug: course.slug ?? "",
      title: course.title,
      subtitle: course.subtitle || "",
      description: course.description,
      bonified_course_link: course.bonified_course_link || "",
      youtube_video_url: course.youtube_video_url || "",
      image: course.image || "",
      price: course.price == null ? "" : String(course.price),
      location: course.location && course.location !== "null" ? course.location : "",
      start_date: course.start_date == null ? "" : course.start_date,
      end_date: course.end_date == null ? "" : course.end_date,
      start_time: course.start_time == null ? "" : course.start_time,
      end_time: course.end_time == null ? "" : course.end_time,
      periodicity: course.periodicity || "once",
      timezone: course.timezone || "Europe/Madrid",
      weekdays: course.weekdays || [],
      week_of_month: course.week_of_month == null ? null : course.week_of_month,
      interval: course.interval == null ? 1 : course.interval,
      exclude_dates: course.exclude_dates || [],
      max_attendants: course.max_attendants != null ? String(course.max_attendants) : "",
      draft: typeof course.draft === 'boolean' ? course.draft : false
    });
    setPreviewUrl(course.image);
    setSelectedFile(null);
    setShowEditModal(true);
  };

  const handleDelete = (course: Course) => {
    setCurrentCourse(course);
    setShowDeleteModal(true);
  };

  const handleDuplicate = (course: Course) => {
    setCourseToDuplicate(course);
    setShowDuplicateModal(true);
  };

  const executeDuplicate = async () => {
    if (!courseToDuplicate) return;
    setIsDuplicating(true);
    try {
      const token = localStorage.getItem('auth_token');
      const identifier = courseToDuplicate.slug ?? courseToDuplicate.id;
      const response = await fetch(getApiEndpoint(`/api/courses/courses/${identifier}/duplicate/`), {
        method: 'POST',
        headers: { 'Authorization': `Token ${token}` },
      });
      if (!response.ok) {
        setAlert({ type: 'error', message: t('messages.duplicateError') });
        return;
      }
      setAlert({ type: 'success', message: t('messages.duplicateSuccess') });
      refetch();
    } catch {
      setAlert({ type: 'error', message: t('messages.networkError') });
    } finally {
      setIsDuplicating(false);
      setShowDuplicateModal(false);
      setCourseToDuplicate(null);
    }
  };

  const handleBulkDelete = () => {
    if (selectedCourses.length === 0) {
      setAlert({type: 'warning', message: t('messages.selectToDelete')});
      return;
    }
    setShowDeleteModal(true);
  };

  const handleViewCourse = async (course: Course) => {
    setSelectedCourseForModal(course);
    setShowCourseModal(true);
    setIsLoadingEnrollments(true);
    
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(getApiEndpoint('/api/courses/enrollments/'), {
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const enrollments = await response.json();
        const courseEnrollments = enrollments.filter((enrollment: Enrollment) => 
          enrollment.course === course.id
        );
        setCourseEnrollments(courseEnrollments);
      } else {
        setAlert({type: 'error', message: 'Failed to fetch course enrollments'});
        setCourseEnrollments([]);
      }
    } catch {
      setAlert({type: 'error', message: 'Network error while fetching enrollments'});
      setCourseEnrollments([]);
    } finally {
      setIsLoadingEnrollments(false);
    }
  };

  const isCourseFinished = (course: Course) => {
    if (course.draft) return false;
    // If no end_date or invalid, course is NOT finished
    if (!course.end_date || course.end_date === "0000-00-00") return false;
    const endDate = new Date(course.end_date);
    if (isNaN(endDate.getTime())) return false;
    const now = new Date();
    return endDate < now;
  };

  const sortCourses = (courses: Course[]) => {
    const sorted = [...courses].sort((a, b) => {
      let aValue: string | number | Date;
      let bValue: string | number | Date;

      switch (sortBy) {
        case 'title':
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        case 'start_date':
          aValue = new Date(a.start_date);
          bValue = new Date(b.start_date);
          break;
        case 'end_date':
          aValue = new Date(a.end_date);
          bValue = new Date(b.end_date);
          break;
        case 'enrolled_count':
          aValue = a.enrolled_count || 0;
          bValue = b.enrolled_count || 0;
          break;
        case 'max_attendants':
          aValue = a.max_attendants;
          bValue = b.max_attendants;
          break;
        case 'created_at':
          aValue = new Date(a.created_at);
          bValue = new Date(b.created_at);
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    // Separate finished and active courses
    const activeCourses = sorted.filter(course => !isCourseFinished(course));
    const finishedCourses = sorted.filter(course => isCourseFinished(course));

    // Return active courses first, then finished courses
    return [...activeCourses, ...finishedCourses];
  };

  const processImageFile = (file: File) => {
    if (file.size > 1024 * 1024) { // 1MB limit
      setAlert({type: 'error', message: t('messages.imageSizeLimit1MB')});
      return;
    }
    if (!file.type.startsWith('image/')) {
      setAlert({type: 'error', message: t('messages.imageFileOnly')});
      return;
    }
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) processImageFile(file);
  };

  const handleFileDrop = (event: React.DragEvent<HTMLDivElement>) => {
    const file = event.dataTransfer.files?.[0];
    if (file) processImageFile(file);
  };

  const submitCourse = async (isEdit: boolean) => {
    try {
      const today = new Date();
      today.setHours(0,0,0,0);
      if (!formData.title.trim()) {
        setAlert({type: 'error', message: t('messages.validation.titleRequired')});
        return;
      }
      if (!formData.description.trim()) {
        setAlert({type: 'error', message: t('messages.validation.descriptionRequired')});
        return;
      }
      if (formData.description.length > 10000) {
        setAlert({type: 'error', message: t('messages.validation.descriptionTooLong', { max: 10000 })});
        return;
      }
      const bonifiedLink = (formData.bonified_course_link ?? "").trim();
      const videoLink = (formData.youtube_video_url ?? "").trim();
      if (bonifiedLink.length > 500) {
        setAlert({type: 'error', message: t('messages.validation.bonifiedCourseLinkTooLong')});
        return;
      }
      if (bonifiedLink) {
        try {
          const parsed = new URL(bonifiedLink);
          if (!['http:', 'https:'].includes(parsed.protocol)) {
            throw new Error("Invalid protocol");
          }
        } catch {
          setAlert({type: 'error', message: t('messages.validation.bonifiedCourseLinkInvalid')});
          return;
        }
      }
      if (videoLink) {
        try {
          const parsed = new URL(videoLink);
          const host = parsed.hostname.toLowerCase();
          const allowedHosts = new Set([
            'youtube.com',
            'www.youtube.com',
            'm.youtube.com',
            'youtu.be',
            'www.youtu.be',
          ]);
          if (!allowedHosts.has(host)) {
            throw new Error("Invalid host");
          }
        } catch {
          setAlert({type: 'error', message: t('messages.validation.videoInvalid')});
          return;
        }
      }
      if (!formData.max_attendants || parseInt(String(formData.max_attendants)) < 1) {
        setAlert({type: 'error', message: t('messages.validation.maxAttendantsInvalid')});
        return;
      }
      if (formData.price && parseFloat(String(formData.price)) < 0.01) {
        setAlert({type: 'error', message: t('messages.validation.priceInvalid')});
        return;
      }
      if (!isEdit && !selectedFile) {
        setAlert({type: 'error', message: t('messages.validation.imageRequired')});
        return;
      }
      // Client-side slug validation: match backend (ASCII-only) rule
      if (formData.slug) {
        const slugRegex = /^[A-Za-z0-9_-]+$/;
        if (!slugRegex.test(formData.slug)) {
          setAlert({ type: 'error', message: t('form.slugInvalid') });
          return;
        }
      }
      const normalizedStartDate = normalizeDateInput(formData.start_date);
      const normalizedEndDate = normalizeDateInput(formData.end_date);
      if (normalizedStartDate === null || normalizedEndDate === null) {
        setAlert({ type: 'error', message: t('messages.validation.dateFormatInvalid') || 'Date must be in YYYY-MM-DD format.' });
        return;
      }
      const isDraft = !!formData.draft;

      // Prevent start_date or end_date in the past
      if (!isDraft && normalizedStartDate) {
        const startDate = new Date(normalizedStartDate);
        startDate.setHours(0,0,0,0);
        if (startDate < today) {
          setAlert({type: 'error', message: t('messages.validation.startDatePast') || 'Start date cannot be in the past.'});
          return;
        }
      }
      if (!isDraft && normalizedEndDate) {
        const endDate = new Date(normalizedEndDate);
        endDate.setHours(0,0,0,0);
        if (endDate < today) {
          setAlert({type: 'error', message: t('messages.validation.endDatePast') || 'End date cannot be in the past.'});
          return;
        }
      }
      if (normalizedStartDate && normalizedEndDate) {
        const startDate = new Date(normalizedStartDate);
        startDate.setHours(0,0,0,0);
        const endDate = new Date(normalizedEndDate);
        endDate.setHours(0,0,0,0);
        if (endDate < startDate) {
          setAlert({type: 'error', message: t('messages.validation.endDateBeforeStart') || 'End date cannot be before start date.'});
          return;
        }
      }

      const token = localStorage.getItem('auth_token');
      
      const formDataToSend = new FormData();
      formDataToSend.append('title', formData.title);
      formDataToSend.append('subtitle', formData.subtitle);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('bonified_course_link', bonifiedLink);
      formDataToSend.append('youtube_video_url', videoLink);
      // Always send price, even if empty, so backend can clear it
      formDataToSend.append('price', formData.price !== undefined && formData.price !== null ? String(formData.price) : '');
      formDataToSend.append('location', formData.location);
      formDataToSend.append('start_date', normalizedStartDate);
      formDataToSend.append('end_date', normalizedEndDate);
      formDataToSend.append('start_time', formData.start_time);
      formDataToSend.append('end_time', formData.end_time);
      formDataToSend.append('periodicity', formData.periodicity);
      formDataToSend.append('timezone', formData.timezone);
      // Only send pattern fields relevant to the selected periodicity so stale
      // values (hidden in the form) don't alter the generated schedule.
      const usesWeekdays = formData.periodicity === 'weekly' || formData.periodicity === 'biweekly';
      formDataToSend.append('weekdays', JSON.stringify(usesWeekdays ? formData.weekdays : []));
      // Always send week_of_month; an empty value clears it on update (PUT).
      formDataToSend.append(
        'week_of_month',
        formData.periodicity === 'monthly' && formData.week_of_month ? formData.week_of_month.toString() : ''
      );
      formDataToSend.append('interval', formData.interval.toString());
      formDataToSend.append('exclude_dates', JSON.stringify(formData.exclude_dates));
      formDataToSend.append('max_attendants', String(formData.max_attendants));
  // include slug if provided (backend will auto-generate if empty)
  formDataToSend.append('slug', formData.slug ?? '');
      formDataToSend.append('draft', formData.draft ? 'true' : 'false');
      if (selectedFile) {
        formDataToSend.append('image', selectedFile);
      }

      // Prevent lowering max_attendants below enrolled_count on frontend
      if (isEdit && currentCourse) {
  const newMax = parseInt(String(formData.max_attendants), 10);
        if (!isNaN(newMax) && newMax < currentCourse.enrolled_count) {
          setAlert({
            type: 'error',
            message: t('messages.validation.maxAttendantsBelowEnrolled', { count: currentCourse.enrolled_count })
          });
          return;
        }
      }

      const url = isEdit
        ? `${getApiEndpoint(API_ENDPOINTS.courses)}${currentCourse?.slug ?? currentCourse?.id}/`
        : getApiEndpoint(API_ENDPOINTS.courses);
      
      const method = isEdit ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Token ${token}`,
        },
        body: formDataToSend,
      });

      if (response.ok) {
        const courseTitle = formData.title;
        const successMessage = isEdit 
          ? t('messages.updateSuccess', { title: courseTitle })
          : t('messages.createSuccess', { title: courseTitle });
        
        setAlert({type: 'success', message: successMessage});
        
        refetch();
        setShowCreateModal(false);
        setShowEditModal(false);
        resetForm();
      } else {
        // Try to show server validation / error message when available
        try {
          const errorData = await response.json();
          const errMsg = errorData?.detail || errorData?.message || formatFieldErrors(errorData);
          setAlert({ type: 'error', message: errMsg || t(isEdit ? 'messages.updateError' : 'messages.createError') });
        } catch {
          setAlert({ type: 'error', message: t(isEdit ? 'messages.updateError' : 'messages.createError') });
        }
      }
    } catch {
      setAlert({type: 'error', message: t('messages.networkError')});
    }
  };

  const confirmDelete = async () => {
    setIsDeleting(true);
    try {
      const token = localStorage.getItem('auth_token');

      if (selectedCourses.length > 0) {
        // Bulk delete
        const enrolledSelectedCourses = selectedCourses.filter(id => {
          const course = courses.find(c => c.id === id);
          return (course?.enrolled_count ?? 0) > 0;
        });
        if (enrolledSelectedCourses.length > 0) {
          setAlert({type: 'error', message: t('messages.validation.cannotDeleteEnrolledBulk')});
          setIsDeleting(false);
          setShowDeleteModal(false);
          return;
        }

        const finishedSelectedCourses = selectedCourses.filter(id => {
          const course = courses.find(c => c.id === id);
          if (!course) return false;
          // Ensure periodicity is typed correctly for isCourseFinished
          const safeCourse = {
            ...course,
            periodicity: ([
              "once",
              "daily",
              "weekly",
              "biweekly",
              "monthly",
              "custom"
            ].includes(course.periodicity)
              ? course.periodicity
              : "once") as Course["periodicity"]
          };
          return isCourseFinished(safeCourse);
        });

        if (finishedSelectedCourses.length > 0) {
          setAlert({type: 'error', message: t('messages.cannotDeleteFinishedBulk')});
          setIsDeleting(false);
          setShowDeleteModal(false);
          return;
        }

        const deletePromises = selectedCourses.map(id => {
          const course = courses.find(c => c.id === id);
          const identifier = course?.slug ?? id;
          return fetch(`${getApiEndpoint(API_ENDPOINTS.courses)}${identifier}/`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Token ${token}`,
            },
          });
        });

        const results = await Promise.all(deletePromises);
        const failedCount = results.filter(r => !r.ok).length;
        
        if (failedCount === 0) {
          setAlert({type: 'success', message: `${selectedCourses.length} ${t('messages.bulkDeleteSuccess')}`});
        } else {
          setAlert({type: 'warning', message: `${selectedCourses.length - failedCount} ${t('messages.bulkDeleteSuccess')}, ${failedCount} failed`});
        }
        
        setSelectedCourses([]);
      } else if (currentCourse) {
        // Single delete
        if ((currentCourse.enrolled_count ?? 0) > 0) {
          setAlert({type: 'error', message: t('messages.validation.cannotDeleteEnrolled')});
          setIsDeleting(false);
          setShowDeleteModal(false);
          return;
        }

        if (isCourseFinished(currentCourse)) {
          setAlert({type: 'error', message: t('messages.cannotDeleteFinished')});
          setIsDeleting(false);
          setShowDeleteModal(false);
          return;
        }

  const identifier = currentCourse.slug ?? currentCourse.id;
  const response = await fetch(`${getApiEndpoint(API_ENDPOINTS.courses)}${identifier}/`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Token ${token}`,
          },
        });

        if (response.ok) {
          setAlert({type: 'success', message: t('messages.deleteSuccess')});
        } else {
          setAlert({type: 'error', message: t('messages.deleteError')});
        }
      }

      refetch();
      setShowDeleteModal(false);
    } catch {
      setAlert({type: 'error', message: t('messages.networkError')});
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleCourseSelection = (id: number) => {
    setSelectedCourses(prev =>
      prev.includes(id)
        ? prev.filter(courseId => courseId !== id)
        : [...prev, id]
    );
  };

  // Helper function to format course schedule for display
  const formatCourseSchedule = (course: Course): string => {
    const dateOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric'
    };

    const isValidStartDate = course.start_date && course.start_date !== "0000-00-00";
    const isValidEndDate = course.end_date && course.end_date !== "0000-00-00";

    const startDate = isValidStartDate
      ? new Date(course.start_date).toLocaleDateString(dateLocale, dateOptions)
      : t('noSpecificDate');
    const endDate = isValidEndDate
      ? new Date(course.end_date).toLocaleDateString(dateLocale, dateOptions)
      : t('noSpecificDate');

    const startTime = course.start_time ? course.start_time.substring(0, 5) : '';
    const endTime = course.end_time ? course.end_time.substring(0, 5) : '';
    const timeRange = (startTime && endTime) ? `${startTime} - ${endTime}` : '';

    if (!isValidStartDate && !isValidEndDate) {
      return t('noSpecificDate');
    } else if (isValidStartDate && isValidEndDate) {
      return `${startDate} - ${endDate} • ${timeRange}`;
    } else if (isValidStartDate) {
      return `${startDate} • ${timeRange}`;
    } else {
      return `${endDate} • ${timeRange}`;
    }
  };

  const toggleSelectAll = () => {
    const visibleIds = paginatedCourses.map((course) => course.id);
    const allVisibleSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedCourses.includes(id));

    if (allVisibleSelected) {
      setSelectedCourses((prev) => prev.filter((id) => !visibleIds.includes(id)));
      return;
    }
    setSelectedCourses((prev) => Array.from(new Set([...prev, ...visibleIds])));
  };

  const filteredCourses = sortCourses(
    (courses || [])
      .map(course => ({
        ...course,
        periodicity: (
          [
            "once",
            "daily",
            "weekly",
            "biweekly",
            "monthly",
            "custom"
          ].includes(course.periodicity)
            ? course.periodicity
            : "once"
        ) as Course["periodicity"]
      }))
      .filter(course =>
        course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.location.toLowerCase().includes(searchTerm.toLowerCase())
      )
  );

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedCourses = filteredCourses.slice(startIndex, startIndex + pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, sortBy, sortOrder, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[var(--swatch--clay)] border-t-transparent"></div>
      </div>
    );
  }

  return (
  <div>
      {alert && (
        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert(null)}
          duration={5000}
        />
      )}

      {/* Header Actions */}
      <div className="mb-6 flex flex-col gap-3 px-2 py-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1 xl:w-64 xl:flex-none">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-light dark:text-cloud-medium" />
            <Input
              placeholder={t("searchPlaceholder")}
              value={searchTerm ?? ""}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full min-w-0"
            />
          </div>
          {/* Sort Controls */}
          <div className="flex min-w-0 items-center gap-2 sm:flex-1 xl:flex-none">
            <Label className="hidden xl:inline text-sm font-medium text-slate-medium dark:text-cloud-medium whitespace-nowrap">
              {t("sorting.sortBy")}:
            </Label>
            <div className="min-w-0 flex-1 xl:w-60 xl:flex-none">
              <Dropdown
                options={sortOptions}
                value={sortBy}
                onChange={(value) => setSortBy(value as SortOption)}
                minWidth="0"
                width="100%"
                theme="orange"
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="h-12 w-12 flex-shrink-0 p-2 hover:bg-[var(--swatch--ivory-medium)] dark:hover:bg-white/10 transition-colors duration-200 rounded-full"
            >
              <ArrowUpDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row xl:justify-end">
          {selectedCourses.length > 0 && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
              className="flex w-full items-center justify-center gap-1 whitespace-nowrap px-3 sm:w-auto"
            >
              <Trash2 className="h-4 w-4" />
              <span>{t("deleteSelected")} ({selectedCourses.length})</span>
            </Button>
          )}
          <Button
            onClick={handleCreate}
            size="sm"
            className="bg-clay-fill dark:bg-clay-fill hover:bg-[var(--swatch--flame)] text-white dark:text-white flex w-full items-center justify-center gap-1 whitespace-nowrap px-3 sm:w-auto sm:min-w-[140px]"
          >
            <Plus className="h-4 w-4" />
            <span>{t("addCourse")}</span>
          </Button>
        </div>
      </div>

      {/* Courses List */}
      {filteredCourses.length === 0 ? (
        <div className="text-center py-12 text-slate-light dark:text-cloud-medium">
          {searchTerm ? t('noCoursesFound') : t('noCourses')}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Select All */}
          <div className="flex items-center space-x-2 pb-2 border-b border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)]">
            <input
              type="checkbox"
              checked={paginatedCourses.length > 0 && paginatedCourses.every((c) => selectedCourses.includes(c.id))}
              onChange={toggleSelectAll}
              className="rounded border-[var(--color-border-subtle)] dark:border-[var(--color-border-strong)] text-[var(--swatch--clay)] focus:ring-[var(--swatch--clay)]"
            />
            <span className="text-sm text-slate-medium dark:text-cloud-medium">
              {t("selectAll")} ({filteredCourses.length} {t("courses")})
            </span>
          </div>

          {paginatedCourses.map((course) => {
            const isFinished = isCourseFinished(course);
            const enrollmentPercentage = (course.enrolled_count || 0) / course.max_attendants * 100;
            const availableSpots = course.max_attendants - (course.enrolled_count || 0);
            return (
              <AdminCourseCard
                key={course.id}
                course={course}
                isFinished={isFinished}
                selected={selectedCourses.includes(course.id)}
                onSelect={toggleCourseSelection}
                onView={handleViewCourse}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onDuplicate={handleDuplicate}
                t={t}
                tAdmin={tAdmin}
                dateLocale={dateLocale}
                formatCourseSchedule={formatCourseSchedule}
                availableSpots={availableSpots}
                enrollmentPercentage={enrollmentPercentage}
              />
            );
          })}

          <PaginationControls
            totalItems={filteredCourses.length}
            currentPage={safeCurrentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
            className="pt-2"
          />
        </div>
      )}


      {/* Create/Edit Course Modal */}
      <CourseEditModal
        isOpen={showCreateModal || showEditModal}
        onClose={() => {
          setShowCreateModal(false);
          setShowEditModal(false);
          resetForm();
        }}
        onSubmit={() => submitCourse(showEditModal)}
        showEditModal={showEditModal}
        formData={formData}
        setFormData={setFormData}
        selectedFile={selectedFile}
        setSelectedFile={setSelectedFile}
        previewUrl={previewUrl}
        setPreviewUrl={setPreviewUrl}
        handleFileSelect={handleFileSelect}
        handleFileDrop={handleFileDrop}
        t={t}
        resetForm={resetForm}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("confirmDelete.title")}
        message={
          selectedCourses.length > 0
            ? t("confirmDelete.multiple", { count: selectedCourses.length })
            : t("confirmDelete.single", { title: currentCourse?.title ?? "" })
        }
        confirmText={t("confirmDelete.delete")}
        cancelText={t("confirmDelete.cancel")}
        isLoading={isDeleting}
      />

      {/* Duplicate Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={showDuplicateModal}
        onClose={() => { setShowDuplicateModal(false); setCourseToDuplicate(null); }}
        onConfirm={executeDuplicate}
        title={tAdmin("duplicateConfirm.title") || "¿Duplicar elemento?"}
        message={tAdmin("duplicateConfirm.message") || `¿Confirmar la duplicación de "${courseToDuplicate?.title}"?`}
        confirmText={tAdmin("duplicateConfirm.confirm") || "Duplicar"}
        cancelText={tAdmin("duplicateConfirm.cancel") || "Cancelar"}
        isLoading={isDuplicating}
      />

      {/* Course Visualization Modal */}
      {selectedCourseForModal && (
        <CourseVisualizationModal
          isOpen={showCourseModal}
          onClose={() => {
            setShowCourseModal(false);
            setSelectedCourseForModal(null);
            setCourseEnrollments([]);
          }}
          course={selectedCourseForModal}
          enrollments={courseEnrollments}
          isLoadingEnrollments={isLoadingEnrollments}
          t={t}
          dateLocale={dateLocale}
          formatWeekdays={formatWeekdays}
          canManage={!isCourseFinished(selectedCourseForModal)}
          onEdit={() => {
            setShowCourseModal(false);
            handleEdit(selectedCourseForModal);
          }}
          onDuplicate={() => {
            setShowCourseModal(false);
            handleDuplicate(selectedCourseForModal);
          }}
          onDelete={() => {
            setShowCourseModal(false);
            handleDelete(selectedCourseForModal);
          }}
        />
      )}
      
    </div>
  );
};

export default AdminCoursesTab;
