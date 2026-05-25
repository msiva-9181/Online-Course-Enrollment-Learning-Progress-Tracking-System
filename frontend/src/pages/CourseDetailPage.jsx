import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Edit, Upload } from 'lucide-react';
import { api } from '../api/axiosClient.js';
import { Button } from '../components/Button.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Loader } from '../components/Loader.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/format.js';

export function CourseDetailPage() {
  const { id } = useParams();
  const courseId = Number(id);
  const { user } = useAuth();
  const { showToast } = useToast();
  const [course, setCourse] = useState(null);
  const [progressCourse, setProgressCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [submissionText, setSubmissionText] = useState({});

  const completedLessons = useMemo(
    () => new Set((progressCourse?.lessons || []).filter((lesson) => lesson.completed).map((lesson) => lesson.id)),
    [progressCourse]
  );
  const submittedAssignments = useMemo(
    () => new Map((progressCourse?.assignments || []).filter((item) => item.submission_id).map((item) => [item.id, item])),
    [progressCourse]
  );
  const canEdit =
    course && (['admin', 'coordinator'].includes(user.role) || (user.role === 'instructor' && course.instructor_id === user.id));

  useEffect(() => {
    let ignore = false;

    async function loadCourse() {
      setLoading(true);
      setError('');
      try {
        const response = await api.get(`/courses/${courseId}`);
        let progress = null;
        if (user.role === 'student') {
          const progressResponse = await api.get(`/enrollments/${user.id}/progress`);
          progress = progressResponse.data.data.courses.find((item) => item.course_id === courseId) || null;
        }
        if (!ignore) {
          setCourse(response.data.data);
          setProgressCourse(progress);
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

    loadCourse();
    return () => {
      ignore = true;
    };
  }, [courseId, user, version]);

  async function completeLesson(lessonId) {
    try {
      const response = await api.post(`/lessons/${lessonId}/complete`, {});
      showToast(response.data.message);
      setVersion((value) => value + 1);
    } catch (requestError) {
      showToast(requestError.message, 'error');
    }
  }

  async function submitAssignment(assignmentId) {
    try {
      const response = await api.post('/assignment-submissions', {
        assignmentId,
        submissionText: submissionText[assignmentId] || ''
      });
      showToast(response.data.message);
      setSubmissionText((current) => ({ ...current, [assignmentId]: '' }));
      setVersion((value) => value + 1);
    } catch (requestError) {
      showToast(requestError.message, 'error');
    }
  }

  if (loading) {
    return <Loader label="Loading course..." />;
  }

  if (error) {
    return <main className="page"><div className="alert alert--error">{error}</div></main>;
  }

  if (!course) {
    return <main className="page"><EmptyState title="Course not found" body="Return to the course listing." /></main>;
  }

  return (
    <main className="page">
      <section className="course-detail-hero">
        <div>
          <p className="eyebrow">{course.category}</p>
          <h1>{course.title}</h1>
          <p>{course.description}</p>
          <div className="mini-stats">
            <span>{course.duration} hours</span>
            <span>{course.difficulty_level}</span>
            <span>{course.instructor_name}</span>
          </div>
        </div>
        <aside>
          <StatusBadge tone={course.enrollment_status === 'Open' ? 'success' : 'warning'}>{course.enrollment_status}</StatusBadge>
          {progressCourse ? <ProgressBar value={progressCourse.progress_percentage} label="Course completion" /> : null}
          {user.role === 'student' && !progressCourse && course.enrollment_status === 'Open' ? (
            <Link className="primary-button" to={`/courses/${course.id}/enroll`}>Enroll Now</Link>
          ) : null}
          {canEdit ? (
            <Link className="secondary-button" to={`/courses/${course.id}/edit`}>
              <Edit size={17} />
              Edit Course
            </Link>
          ) : null}
        </aside>
      </section>

      <section className="split-layout">
        <div className="content-column">
          <div className="section-heading">
            <h2>Lessons</h2>
            <span>{course.lessons.length} lessons</span>
          </div>
          <div className="stack">
            {course.lessons.map((lesson) => {
              const completed = completedLessons.has(lesson.id);
              return (
                <article className="list-card" key={lesson.id}>
                  <div>
                    <h3>{lesson.title}</h3>
                    <p>{lesson.content}</p>
                    {lesson.resource_url ? <a href={lesson.resource_url} target="_blank" rel="noreferrer">Resource</a> : null}
                  </div>
                  {user.role === 'student' && progressCourse ? (
                    <Button variant={completed ? 'secondary' : 'primary'} disabled={completed} onClick={() => completeLesson(lesson.id)}>
                      <CheckCircle2 size={17} />
                      {completed ? 'Completed' : 'Mark Complete'}
                    </Button>
                  ) : null}
                </article>
              );
            })}
          </div>

          <div className="section-heading">
            <h2>Assignments</h2>
            <span>{course.assignments.length} assignments</span>
          </div>
          <div className="stack">
            {course.assignments.map((assignment) => {
              const submitted = submittedAssignments.get(assignment.id);
              const closed = new Date(assignment.deadline).getTime() < Date.now();
              return (
                <article className="assignment-card" key={assignment.id}>
                  <div className="assignment-card__header">
                    <div>
                      <h3>{assignment.title}</h3>
                      <p>{assignment.description}</p>
                    </div>
                    <StatusBadge tone={submitted ? 'success' : closed ? 'warning' : 'neutral'}>
                      {submitted ? `${submitted.obtained_marks}/${assignment.total_marks}` : closed ? 'Closed' : 'Open'}
                    </StatusBadge>
                  </div>
                  <p className="muted">Deadline {formatDate(assignment.deadline)}</p>
                  {user.role === 'student' && progressCourse ? (
                    <div className="submission-box">
                      <textarea
                        rows="3"
                        disabled={closed}
                        placeholder="Write your assignment submission"
                        value={submissionText[assignment.id] || ''}
                        onChange={(event) => setSubmissionText((current) => ({ ...current, [assignment.id]: event.target.value }))}
                      />
                      <Button disabled={closed || !(submissionText[assignment.id] || '').trim()} onClick={() => submitAssignment(assignment.id)}>
                        <Upload size={17} />
                        {submitted ? 'Update' : 'Submit'}
                      </Button>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}

