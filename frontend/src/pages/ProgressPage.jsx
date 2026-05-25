import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, FileText } from 'lucide-react';
import { api } from '../api/axiosClient.js';
import { EmptyState } from '../components/EmptyState.jsx';
import { Loader } from '../components/Loader.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/format.js';

export function ProgressPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState(user.role === 'student' ? user.id : '');
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user.role === 'student') {
      return;
    }

    api.get('/users?role=student').then((response) => {
      setStudents(response.data.data);
      setStudentId((current) => current || response.data.data[0]?.id || '');
    }).catch((error) => showToast(error.message, 'error'));
  }, [user, showToast]);

  useEffect(() => {
    if (!studentId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    api.get(`/enrollments/${studentId}/progress`)
      .then((response) => setProgress(response.data.data))
      .catch((error) => showToast(error.message, 'error'))
      .finally(() => setLoading(false));
  }, [studentId, showToast]);

  const totals = useMemo(() => {
    const courses = progress?.courses || [];
    return {
      completed: courses.filter((course) => course.completion_status === 'completed').length,
      active: courses.filter((course) => course.completion_status === 'active').length
    };
  }, [progress]);

  return (
    <main className="page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Student progress tracking</p>
          <h1>Lesson completion, assignments, and certificates</h1>
        </div>
        {user.role !== 'student' ? (
          <label className="compact-field">
            Student
            <select value={studentId} onChange={(event) => setStudentId(event.target.value)}>
              {students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
            </select>
          </label>
        ) : null}
      </section>

      {loading ? <Loader label="Loading progress..." /> : null}
      {!loading && !progress?.courses?.length ? <EmptyState title="No enrollment progress yet" body="Enrollments will appear here once a student joins a course." /> : null}

      {progress ? (
        <section className="metric-grid">
          <article className="metric"><CheckCircle2 size={20} /><div><p>Completed courses</p><strong>{totals.completed}</strong></div></article>
          <article className="metric"><FileText size={20} /><div><p>Active courses</p><strong>{totals.active}</strong></div></article>
          <article className="metric"><Award size={20} /><div><p>Certificates</p><strong>{progress.courses.filter((course) => course.certificate_url).length}</strong></div></article>
        </section>
      ) : null}

      <section className="progress-list">
        {progress?.courses.map((course) => (
          <article className="progress-card" key={course.enrollment_id}>
            <div className="progress-card__header">
              <div>
                <StatusBadge tone={course.completion_status === 'completed' ? 'success' : 'neutral'}>{course.completion_status}</StatusBadge>
                <h2>{course.title}</h2>
                <p>{course.category} - Enrolled {formatDate(course.enrollment_date)}</p>
              </div>
              <Link className="secondary-button" to={`/courses/${course.course_id}`}>Open Course</Link>
            </div>
            <ProgressBar value={course.progress_percentage} label="Completion" />
            <div className="two-column-list">
              <div>
                <h3>Lessons</h3>
                {course.lessons.map((lesson) => (
                  <p key={lesson.id}><span>{lesson.title}</span><StatusBadge tone={lesson.completed ? 'success' : 'neutral'}>{lesson.completed ? 'Done' : 'Open'}</StatusBadge></p>
                ))}
              </div>
              <div>
                <h3>Assignments</h3>
                {course.assignments.map((assignment) => (
                  <p key={assignment.id}><span>{assignment.title}</span><StatusBadge tone={assignment.submission_id ? 'success' : 'warning'}>{assignment.submission_id ? `${assignment.obtained_marks}/${assignment.total_marks}` : 'Due'}</StatusBadge></p>
                ))}
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

