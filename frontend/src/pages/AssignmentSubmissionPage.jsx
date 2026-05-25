import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/axiosClient.js';
import { EmptyState } from '../components/EmptyState.jsx';
import { Loader } from '../components/Loader.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/format.js';

export function AssignmentSubmissionPage() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAssignments() {
      const response = await api.get(`/enrollments/${user.id}/progress`);
      const flattened = response.data.data.courses.flatMap((course) =>
        course.assignments.map((assignment) => ({
          ...assignment,
          courseTitle: course.title,
          courseId: course.course_id
        }))
      );
      setAssignments(flattened);
      setLoading(false);
    }

    loadAssignments().catch(() => setLoading(false));
  }, [user]);

  if (loading) {
    return <Loader label="Loading assignments..." />;
  }

  return (
    <main className="page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Assignment submission</p>
          <h1>Submit and review your course assignments</h1>
        </div>
      </section>

      {!assignments.length ? <EmptyState title="No assignments yet" body="Enroll in a course with assignments to submit work." /> : null}

      <section className="course-grid">
        {assignments.map((assignment) => (
          <article className="assignment-card" key={`${assignment.courseId}-${assignment.id}`}>
            <div className="assignment-card__header">
              <div>
                <h2>{assignment.title}</h2>
                <p>{assignment.courseTitle}</p>
              </div>
              <StatusBadge tone={assignment.submission_id ? 'success' : 'warning'}>
                {assignment.submission_id ? `${assignment.obtained_marks}/${assignment.total_marks}` : 'Pending'}
              </StatusBadge>
            </div>
            <p>{assignment.description}</p>
            <p className="muted">Deadline {formatDate(assignment.deadline)}</p>
            <Link className="primary-button" to={`/courses/${assignment.courseId}`}>Open Submission</Link>
          </article>
        ))}
      </section>
    </main>
  );
}

