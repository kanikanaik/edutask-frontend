"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import {
  AssignmentStatus,
  Priority,
  Difficulty,
  FeedbackStatus,
  GradeStatus,
  LetterGrade,
  calculatePriorityFromDeadline,
} from "@/lib/assignment-utils";
import { useApi } from "@/lib/api";
import { useAuth } from "./AuthContext";

export interface Feedback {
  id: string;
  submissionId: string;
  teacherId: string;
  teacherName: string;
  content: string;
  status: FeedbackStatus;
  createdAt: string;
}

export interface RubricCriterion {
  id: string;
  name: string;
  weight: number;
  score?: number;
}

export interface Grade {
  id: string;
  submissionId: string;
  teacherId: string;
  teacherName: string;
  numericScore?: number;
  letterGrade?: LetterGrade;
  rubricScores?: RubricCriterion[];
  totalScore?: number;
  comments?: string;
  status: GradeStatus;
  gradedAt?: string;
  publishedAt?: string;
}

export interface GradeReviewRequest {
  id: string;
  gradeId: string;
  studentId: string;
  studentName: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  respondedAt?: string;
  responseMessage?: string;
}

export interface SubmissionAttempt {
  attemptNumber: number;
  submittedAt: string;
  fileUrl?: string;
  textContent?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: "global" | "assignment";
  assignmentId?: string;
  createdAt: string;
  createdBy: string;
  isRead?: boolean;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  createdAt: string;
  teacherId: string;
  teacherName: string;
  status: AssignmentStatus;
  priority: Priority;
  difficulty: Difficulty;
  attachmentUrl?: string;
  allowLateSubmission: boolean;
  maxAttempts: number;
  rubric?: RubricCriterion[];
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  submittedAt: string;
  fileUrl?: string;
  textContent?: string;
  status: "pending" | "submitted" | "overdue" | "late";
  attemptHistory: SubmissionAttempt[];
  currentAttempt: number;
  integrityConfirmed: boolean;
  feedback?: Feedback;
  grade?: Grade;
}

interface AssignmentContextType {
  assignments: Assignment[];
  submissions: Submission[];
  announcements: Announcement[];
  gradeReviewRequests: GradeReviewRequest[];
  isLoading: boolean;
  addAssignment: (
    assignment: Omit<Assignment, "id" | "createdAt" | "status" | "priority">,
    status?: AssignmentStatus
  ) => Promise<void>;
  updateAssignment: (
    id: string,
    assignment: Partial<Assignment>
  ) => Promise<void>;
  deleteAssignment: (id: string) => Promise<void>;
  submitAssignment: (
    submission: Omit<
      Submission,
      "id" | "submittedAt" | "status" | "attemptHistory" | "currentAttempt"
    >
  ) => Promise<void>;
  getStudentSubmissions: (studentId: string) => Submission[];
  getAssignmentSubmissions: (assignmentId: string) => Submission[];
  addFeedback: (
    submissionId: string,
    feedback: Omit<Feedback, "id" | "createdAt" | "submissionId">
  ) => Promise<void>;
  addGrade: (
    submissionId: string,
    grade: Omit<Grade, "id" | "submissionId" | "gradedAt" | "publishedAt">
  ) => Promise<void>;
  updateGrade: (gradeId: string, updates: Partial<Grade>) => Promise<void>;
  publishGrade: (gradeId: string) => Promise<void>;
  addGradeReviewRequest: (
    request: Omit<GradeReviewRequest, "id" | "createdAt" | "status">
  ) => Promise<void>;
  respondToReviewRequest: (
    requestId: string,
    response: { status: "accepted" | "declined"; message?: string }
  ) => Promise<void>;
  addAnnouncement: (
    announcement: Omit<Announcement, "id" | "createdAt">
  ) => Promise<void>;
  dismissAnnouncement: (announcementId: string) => Promise<void>;
  getAssignmentAnnouncements: (assignmentId: string) => Announcement[];
  refreshData: () => Promise<void>;
}

const AssignmentContext = createContext<AssignmentContextType | undefined>(
  undefined
);

export function AssignmentProvider({ children }: { children: ReactNode }) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [gradeReviewRequests, setGradeReviewRequests] = useState<
    GradeReviewRequest[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);

  const { get, post, put, del } = useApi();
  const { user, isAuthenticated } = useAuth();

  // Fetch data on mount and when user changes
  useEffect(() => {
    if (isAuthenticated && user) {
      refreshData();
    } else {
      setIsLoading(false);
    }
  }, [isAuthenticated, user]);

  const refreshData = async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      // Fetch assignments
      const assignmentsRes = await get<{ data: Assignment[]; total: number }>(
        "/api/assignments"
      );
      if (assignmentsRes.success && assignmentsRes.data?.data) {
        setAssignments(assignmentsRes.data.data);
      }

      // Fetch submissions
      const submissionsRes = await get<{ data: Submission[]; total: number }>(
        "/api/submissions"
      );
      if (submissionsRes.success && submissionsRes.data?.data) {
        setSubmissions(submissionsRes.data.data);
      }

      // Fetch announcements
      const announcementsRes = await get<{ data: Announcement[]; total: number }>(
        "/api/announcements"
      );
      if (announcementsRes.success && announcementsRes.data?.data) {
        setAnnouncements(
          Array.isArray(announcementsRes.data.data)
            ? announcementsRes.data.data
            : []
        );
      }

      // Fetch grade review requests
      const reviewsRes = await get<{ data: GradeReviewRequest[]; total: number }>(
        "/api/grading/review-requests"
      );
      if (reviewsRes.success && reviewsRes.data?.data) {
        setGradeReviewRequests(
          Array.isArray(reviewsRes.data.data) ? reviewsRes.data.data : []
        );
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const addAssignment = async (
    assignment: Omit<Assignment, "id" | "createdAt" | "status" | "priority">,
    status: AssignmentStatus = "draft"
  ) => {
    try {
      const priority = calculatePriorityFromDeadline(assignment.dueDate);
      const response = await post<Assignment>("/api/assignments", {
        ...assignment,
        priority,
        status,
      });

      if (response.success && response.data) {
        setAssignments((prev) => [...prev, response.data!]);
      } else {
        console.error("API error creating assignment:", response.error);
        throw new Error(response.error || "Failed to create assignment");
      }
    } catch (error) {
      console.error("Error adding assignment:", error);
      throw error;
    }
  };

  const updateAssignment = async (
    id: string,
    updatedData: Partial<Assignment>
  ) => {
    try {
      const updates = { ...updatedData };
      if (updatedData.dueDate) {
        updates.priority = calculatePriorityFromDeadline(updatedData.dueDate);
      }

      const response = await put<Assignment>(`/api/assignments/${id}`, updates);

      if (response.success && response.data) {
        setAssignments((prev) =>
          prev.map((a) => (a.id === id ? response.data! : a))
        );
      }
    } catch (error) {
      console.error("Error updating assignment:", error);
      throw error;
    }
  };

  const deleteAssignment = async (id: string) => {
    try {
      const response = await del(`/api/assignments/${id}`);

      if (response.success) {
        setAssignments((prev) => prev.filter((a) => a.id !== id));
      }
    } catch (error) {
      console.error("Error deleting assignment:", error);
      throw error;
    }
  };

  const submitAssignment = async (
    submission: Omit<
      Submission,
      "id" | "submittedAt" | "status" | "attemptHistory" | "currentAttempt"
    >
  ) => {
    try {
      const response = await post<Submission>("/api/submissions", submission);

      if (response.success && response.data) {
        setSubmissions((prev) => {
          const existing = prev.find(
            (s) =>
              s.assignmentId === submission.assignmentId &&
              s.studentId === submission.studentId
          );
          if (existing) {
            return prev.map((s) => (s.id === existing.id ? response.data! : s));
          }
          return [...prev, response.data!];
        });
      }
    } catch (error) {
      console.error("Error submitting assignment:", error);
      throw error;
    }
  };

  const getStudentSubmissions = (studentId: string) => {
    return submissions.filter((sub) => sub.studentId === studentId);
  };

  const getAssignmentSubmissions = (assignmentId: string) => {
    return submissions.filter((sub) => sub.assignmentId === assignmentId);
  };

  const addFeedback = async (
    submissionId: string,
    feedback: Omit<Feedback, "id" | "createdAt" | "submissionId">
  ) => {
    try {
      const response = await post<Feedback>(
        `/api/submissions/${submissionId}/feedback`,
        feedback
      );

      if (response.success && response.data) {
        setSubmissions((prev) =>
          prev.map((s) =>
            s.id === submissionId 
              ? { ...s, feedback: response.data, feedbackId: response.data!.id } 
              : s
          )
        );
      }
    } catch (error) {
      console.error("Error adding feedback:", error);
      throw error;
    }
  };

  const addGrade = async (
    submissionId: string,
    grade: Omit<Grade, "id" | "submissionId" | "gradedAt" | "publishedAt">
  ) => {
    try {
      const response = await post<Grade>("/api/grading/grades", {
        submissionId,
        ...grade,
      });

      if (response.success && response.data) {
        setSubmissions((prev) =>
          prev.map((s) =>
            s.id === submissionId 
              ? { ...s, grade: response.data, gradeId: response.data!.id } 
              : s
          )
        );
      }
    } catch (error) {
      console.error("Error adding grade:", error);
      throw error;
    }
  };

  const updateGrade = async (gradeId: string, updates: Partial<Grade>) => {
    try {
      const response = await put<Grade>(`/api/grading/grades/${gradeId}`, updates);

      if (response.success && response.data) {
        setSubmissions((prev) =>
          prev.map((s) =>
            s.grade?.id === gradeId ? { ...s, grade: response.data } : s
          )
        );
      }
    } catch (error) {
      console.error("Error updating grade:", error);
      throw error;
    }
  };

  const publishGrade = async (gradeId: string) => {
    try {
      const response = await post(`/api/grading/grades/${gradeId}/publish`);

      if (response.success) {
        setSubmissions((prev) =>
          prev.map((s) =>
            s.grade?.id === gradeId
              ? {
                  ...s,
                  grade: {
                    ...s.grade!,
                    status: "finalized",
                    publishedAt: new Date().toISOString(),
                  },
                }
              : s
          )
        );
      }
    } catch (error) {
      console.error("Error publishing grade:", error);
      throw error;
    }
  };

  const addGradeReviewRequest = async (
    request: Omit<GradeReviewRequest, "id" | "createdAt" | "status">
  ) => {
    try {
      const response = await post<GradeReviewRequest>(
        "/api/grading/review-requests",
        request
      );

      if (response.success && response.data) {
        setGradeReviewRequests((prev) => [...prev, response.data!]);
      }
    } catch (error) {
      console.error("Error adding grade review request:", error);
      throw error;
    }
  };

  const respondToReviewRequest = async (
    requestId: string,
    response: { status: "accepted" | "declined"; message?: string }
  ) => {
    try {
      const res = await put(
        `/api/grading/review-requests/${requestId}/respond`,
        response
      );

      if (res.success) {
        setGradeReviewRequests((prev) =>
          prev.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  status: response.status,
                  respondedAt: new Date().toISOString(),
                  responseMessage: response.message,
                }
              : r
          )
        );
      }
    } catch (error) {
      console.error("Error responding to review request:", error);
      throw error;
    }
  };

  const addAnnouncement = async (
    announcement: Omit<Announcement, "id" | "createdAt">
  ) => {
    try {
      const response = await post<Announcement>(
        "/api/announcements",
        announcement
      );

      if (response.success && response.data) {
        setAnnouncements((prev) => [response.data!, ...prev]);
      }
    } catch (error) {
      console.error("Error adding announcement:", error);
      throw error;
    }
  };

  const dismissAnnouncement = async (announcementId: string) => {
    try {
      await post(`/api/announcements/${announcementId}/dismiss`);
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === announcementId ? { ...a, isRead: true } : a))
      );
    } catch (error) {
      console.error("Error dismissing announcement:", error);
      throw error;
    }
  };

  const getAssignmentAnnouncements = (assignmentId: string) => {
    return announcements.filter(
      (a) => a.type === "assignment" && a.assignmentId === assignmentId
    );
  };

  return (
    <AssignmentContext.Provider
      value={{
        assignments,
        submissions,
        announcements,
        gradeReviewRequests,
        isLoading,
        addAssignment,
        updateAssignment,
        deleteAssignment,
        submitAssignment,
        getStudentSubmissions,
        getAssignmentSubmissions,
        addFeedback,
        addGrade,
        updateGrade,
        publishGrade,
        addGradeReviewRequest,
        respondToReviewRequest,
        addAnnouncement,
        dismissAnnouncement,
        getAssignmentAnnouncements,
        refreshData,
      }}
    >
      {children}
    </AssignmentContext.Provider>
  );
}

export function useAssignments() {
  const context = useContext(AssignmentContext);
  if (context === undefined) {
    throw new Error("useAssignments must be used within an AssignmentProvider");
  }
  return context;
}
