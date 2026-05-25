import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api } from '../api/axiosClient.js';
import { Button } from '../components/Button.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { FilterDropdown } from '../components/FilterDropdown.jsx';
import { Loader } from '../components/Loader.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState({ categories: [], difficulties: [], statuses: [], totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', category: '', difficultyLevel: '', enrollmentStatus: 'Open', progress: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadCourses() {
      setLoading(true);
      setError('');
      const query = new URLSearchParams({ page: String(page), limit: '9' });
      Object.entries(filters).forEach(([key, value]) => value && query.set(key, value));
      if (user.role === 'student') {
        query.set('studentId', user.id);
      }

      try {
        const response = await api.get(`/courses?${query.toString()}`);
        if (!ignore) {
          setCourses(response.data.data);
          setMeta(response.data.meta);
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

    loadCourses();
    return () => {
      ignore = true;
    };
  }, [filters, page, user]);

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }

  return (
    <main className="page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Course listing</p>
          <h1>Find courses, compare progress, and enroll</h1>
        </div>
        {['instructor', 'coordinator', 'admin'].includes(user.role) ? (
          <Link className="primary-button" to="/courses/new">
            <Plus size={18} />
            New Course
          </Link>
        ) : null}
      </section>

      <section className="toolbar">
        <SearchBar value={filters.search} onChange={(value) => updateFilter('search', value)} placeholder="Search courses" />
        <FilterDropdown label="Category" value={filters.category} onChange={(value) => updateFilter('category', value)} options={[{ label: 'All categories', value: '' }, ...meta.categories.map((item) => ({ label: item, value: item }))]} />
        <FilterDropdown label="Difficulty" value={filters.difficultyLevel} onChange={(value) => updateFilter('difficultyLevel', value)} options={[{ label: 'All levels', value: '' }, ...meta.difficulties.map((item) => ({ label: item, value: item }))]} />
        <FilterDropdown label="Status" value={filters.enrollmentStatus} onChange={(value) => updateFilter('enrollmentStatus', value)} options={[{ label: 'Any status', value: '' }, ...meta.statuses.map((item) => ({ label: item, value: item }))]} />
        {user.role === 'student' ? (
          <FilterDropdown label="Progress" value={filters.progress} onChange={(value) => updateFilter('progress', value)} options={[{ label: 'Any progress', value: '' }, { label: 'Not started', value: 'not-started' }, { label: 'In progress', value: 'in-progress' }, { label: 'Completed', value: 'completed' }]} />
        ) : null}
      </section>

      {loading ? <Loader label="Loading courses..." /> : null}
      {error ? <div className="alert alert--error">{error}</div> : null}
      {!loading && !courses.length ? <EmptyState title="No courses found" body="Change the filters or add a course." /> : null}

      <section className="course-grid">
        {courses.map((course) => (
          <article className="course-card" key={course.id}>
            <div className="course-card__top">
              <StatusBadge tone={course.enrollment_status === 'Open' ? 'success' : 'warning'}>{course.enrollment_status}</StatusBadge>
              <span>{course.difficulty_level}</span>
            </div>
            <h2>{course.title}</h2>
            <p>{course.description}</p>
            <div className="mini-stats">
              <span>{course.category}</span>
              <span>{course.duration} hours</span>
              <span>{course.enrollment_count} learners</span>
            </div>
            <ProgressBar value={course.viewer_enrollment?.progress_percentage ?? course.average_completion} label={course.viewer_enrollment ? 'Your progress' : 'Avg. progress'} />
            <div className="card-actions">
              <Link className="secondary-button" to={`/courses/${course.id}`}>Details</Link>
              {user.role === 'student' && !course.viewer_enrollment && course.enrollment_status === 'Open' ? (
                <Link className="primary-button" to={`/courses/${course.id}/enroll`}>Enroll</Link>
              ) : null}
            </div>
          </article>
        ))}
      </section>

      <div className="pagination">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
        <span>Page {page} of {meta.totalPages}</span>
        <Button variant="secondary" disabled={page >= meta.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
      </div>
    </main>
  );
}

