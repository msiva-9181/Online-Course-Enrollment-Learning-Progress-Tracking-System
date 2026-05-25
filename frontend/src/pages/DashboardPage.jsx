import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, BookOpen, ClipboardList, Trophy, Users } from 'lucide-react';
import { api } from '../api/axiosClient.js';
import { Button } from '../components/Button.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Loader } from '../components/Loader.jsx';
import { MetricCard } from '../components/MetricCard.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { Table } from '../components/Table.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        if (user.role === 'student') {
          const response = await api.get(`/enrollments/${user.id}/progress`);
          if (!ignore) {
            setProgress(response.data.data);
          }
        } else {
          const response = await api.get('/dashboard/summary');
          if (!ignore) {
            setSummary(response.data.data);
          }
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError.message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      ignore = true;
    };
  }, [user]);

  if (loading) {
    return <Loader label="Loading dashboard..." />;
  }

  return (
    <main className="page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1>{user.role === 'student' ? 'Your learning workspace' : 'Platform analytics overview'}</h1>
        </div>
        <Link className="primary-button" to="/courses">Browse Courses</Link>
      </section>

      {error ? <div className="alert alert--error">{error}</div> : null}

      {user.role === 'student' ? (
        progress?.courses?.length ? (
          <section className="course-grid">
            {progress.courses.map((course) => (
              <article className="course-card" key={course.enrollment_id}>
                <h2>{course.title}</h2>
                <p>{course.category} - {course.instructor_name}</p>
                <ProgressBar value={course.progress_percentage} label="Completion" />
                <div className="card-actions">
                  <Link className="secondary-button" to={`/courses/${course.course_id}`}>Continue</Link>
                  {course.certificate_url ? <Link className="primary-button" to="/certificates">Certificate</Link> : null}
                </div>
              </article>
            ))}
          </section>
        ) : (
          <EmptyState title="No active courses" body="Browse open courses and enroll to start tracking progress." />
        )
      ) : summary ? (
        <>
          <section className="metric-grid">
            <MetricCard icon={Users} label="Total students" value={summary.totalStudents} />
            <MetricCard icon={BookOpen} label="Instructors" value={summary.totalInstructors} />
            <MetricCard icon={Activity} label="Active learners" value={summary.activeLearners} />
            <MetricCard icon={Trophy} label="Completion rate" value={`${summary.completionRate}%`} />
          </section>
          <section className="dashboard-grid">
            <div className="panel">
              <div className="section-heading">
                <h2>Course completion</h2>
                <Link to="/analytics">View analytics</Link>
              </div>
              <div className="stack">
                {summary.courseCompletion.map((course) => (
                  <article className="compact-row" key={course.id}>
                    <div>
                      <strong>{course.title}</strong>
                      <span>{course.enrollments} enrollments</span>
                    </div>
                    <ProgressBar value={course.average_completion} label="Average" />
                  </article>
                ))}
              </div>
            </div>
            <div className="panel">
              <div className="section-heading">
                <h2>Recent enrollments</h2>
                <ClipboardList size={18} />
              </div>
              <Table
                rows={summary.recentEnrollments}
                columns={[
                  { key: 'student_name', label: 'Student' },
                  { key: 'course_title', label: 'Course' },
                  { key: 'progress_percentage', label: 'Progress', render: (row) => `${row.progress_percentage}%` }
                ]}
              />
            </div>
          </section>
        </>
      ) : null}
    </main>
  );
}
