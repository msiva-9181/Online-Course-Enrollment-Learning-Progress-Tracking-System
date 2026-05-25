import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AnalyticsDashboardPage } from './pages/AnalyticsDashboardPage.jsx';
import { AssignmentSubmissionPage } from './pages/AssignmentSubmissionPage.jsx';
import { CertificateDownloadPage } from './pages/CertificateDownloadPage.jsx';
import { CourseDetailPage } from './pages/CourseDetailPage.jsx';
import { CourseEnrollmentPage } from './pages/CourseEnrollmentPage.jsx';
import { CourseFormPage } from './pages/CourseFormPage.jsx';
import { CoursesPage } from './pages/CoursesPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { InstructorCourseManagementPage } from './pages/InstructorCourseManagementPage.jsx';
import { LessonManagementPage } from './pages/LessonManagementPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { ProgressPage } from './pages/ProgressPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:id" element={<CourseDetailPage />} />
          <Route path="/courses/:id/enroll" element={<CourseEnrollmentPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route element={<ProtectedRoute roles={['instructor', 'coordinator', 'admin']} />}>
            <Route path="/instructor/courses" element={<InstructorCourseManagementPage />} />
            <Route path="/courses/new" element={<CourseFormPage />} />
            <Route path="/courses/:id/edit" element={<CourseFormPage />} />
            <Route path="/lessons" element={<LessonManagementPage />} />
            <Route path="/analytics" element={<AnalyticsDashboardPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['student']} />}>
            <Route path="/assignments" element={<AssignmentSubmissionPage />} />
            <Route path="/certificates" element={<CertificateDownloadPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
