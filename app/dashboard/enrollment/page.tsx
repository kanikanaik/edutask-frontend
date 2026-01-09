"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { useApi } from "@/lib/api";
import { Card, Button, Toast } from "@/components/ui";
import { UserPlus, UserMinus, Users } from "lucide-react";

interface Teacher {
  id: string;
  name: string;
  email: string;
  role: "teacher";
}

interface UserWithEnrollment {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher";
  enrolledTeachers?: string[];
}

export default function EnrollmentPage() {
  const { user } = useAuth();
  const { get, post, del } = useApi();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [enrolledTeachers, setEnrolledTeachers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({
    isVisible: false,
    message: "",
    type: "success" as "success" | "error",
  });

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Get current user data to see enrolled teachers
      const userRes = await get<UserWithEnrollment>("/api/auth/me");
      if (userRes.success && userRes.data) {
        setEnrolledTeachers(userRes.data.enrolledTeachers || []);
      }

      // Get all teachers
      const teachersRes = await get<Teacher[]>("/api/auth/teachers");
      if (teachersRes.success && teachersRes.data) {
        setTeachers(Array.isArray(teachersRes.data) ? teachersRes.data : []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setToast({
        isVisible: true,
        message: "Failed to load teachers",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async (teacherId: string) => {
    try {
      const res = await post("/api/auth/enroll", { teacherId });
      if (res.success) {
        setEnrolledTeachers([...enrolledTeachers, teacherId]);
        setToast({
          isVisible: true,
          message: "Successfully enrolled!",
          type: "success",
        });
      } else {
        setToast({
          isVisible: true,
          message: res.error || "Failed to enroll",
          type: "error",
        });
      }
    } catch (error) {
      setToast({
        isVisible: true,
        message: "Failed to enroll",
        type: "error",
      });
    }
  };

  const handleUnenroll = async (teacherId: string) => {
    if (!confirm("Are you sure you want to unenroll from this teacher?"))
      return;

    try {
      const res = await del(`/api/auth/enroll/${teacherId}`);
      if (res.success) {
        setEnrolledTeachers(enrolledTeachers.filter((id) => id !== teacherId));
        setToast({
          isVisible: true,
          message: "Successfully unenrolled",
          type: "success",
        });
      } else {
        setToast({
          isVisible: true,
          message: res.error || "Failed to unenroll",
          type: "error",
        });
      }
    } catch (error) {
      setToast({
        isVisible: true,
        message: "Failed to unenroll",
        type: "error",
      });
    }
  };

  if (user?.role !== "student") {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="text-center py-12">
          <p className="text-gray-600">Only students can access this page.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">
          Enroll in Teachers
        </h1>
        <p className="text-gray-600 mt-1">
          Enroll in your teachers to see their assignments
        </p>
      </div>

      {loading ? (
        <Card className="text-center py-12">
          <p className="text-gray-600">Loading teachers...</p>
        </Card>
      ) : (
        <>
          {enrolledTeachers.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                <Users className="w-5 h-5" />
                Your Enrolled Teachers ({enrolledTeachers.length})
              </h2>
              <div className="grid gap-4">
                {teachers
                  .filter((t) => enrolledTeachers.includes(t.id))
                  .map((teacher) => (
                    <Card
                      key={teacher.id}
                      className="flex items-center justify-between p-4"
                    >
                      <div>
                        <h3 className="font-medium text-gray-900">
                          {teacher.name}
                        </h3>
                        <p className="text-sm text-gray-600">{teacher.email}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleUnenroll(teacher.id)}
                      >
                        <UserMinus className="w-4 h-4 mr-1" />
                        Unenroll
                      </Button>
                    </Card>
                  ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Available Teachers
            </h2>
            {teachers.filter((t) => !enrolledTeachers.includes(t.id)).length ===
            0 ? (
              <Card className="text-center py-8">
                <p className="text-gray-600">
                  {enrolledTeachers.length > 0
                    ? "You're enrolled in all available teachers!"
                    : "No teachers available yet."}
                </p>
              </Card>
            ) : (
              <div className="grid gap-4">
                {teachers
                  .filter((t) => !enrolledTeachers.includes(t.id))
                  .map((teacher) => (
                    <Card
                      key={teacher.id}
                      className="flex items-center justify-between p-4"
                    >
                      <div>
                        <h3 className="font-medium text-gray-900">
                          {teacher.name}
                        </h3>
                        <p className="text-sm text-gray-600">{teacher.email}</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleEnroll(teacher.id)}
                      >
                        <UserPlus className="w-4 h-4 mr-1" />
                        Enroll
                      </Button>
                    </Card>
                  ))}
              </div>
            )}
          </div>
        </>
      )}

      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={() => setToast({ ...toast, isVisible: false })}
      />
    </div>
  );
}
