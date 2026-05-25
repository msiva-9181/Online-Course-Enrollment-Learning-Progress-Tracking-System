import { useEffect, useState } from 'react';
import { api } from '../api/axiosClient.js';
import { Button } from '../components/Button.jsx';
import { Input } from '../components/Input.jsx';
import { Loader } from '../components/Loader.jsx';
import { Table } from '../components/Table.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { toLocalInputValue } from '../utils/format.js';

export function LessonManagementPage() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [courseDetail, setCourseDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lessonForm, setLessonForm] = useState({ title: '', content: '', resourceUrl: '' });
  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    description: '',
    deadline: toLocalInputValue(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
    totalMarks: 100
  });

  useEffect(() => {
    async function loadCourses() {
      try {
        const response = await api.get('/courses?limit=50&enrollmentStatus=');
        setCourses(response.data.data);
        setCourseId(response.data.data[0]?.id || '');
      } catch (error) {
        showToast(error.message, 'error');
      } finally {
        setLoading(false);
      }
    }
    loadCourses();
  }, []);

  useEffect(() => {
    if (!courseId) {
      return;
    }
    api.get(`/courses/${courseId}`).then((response) => setCourseDetail(response.data.data)).catch((error) => showToast(error.message, 'error'));
  }, [courseId]);

  async function createLesson(event) {
    event.preventDefault();
    try {
      const response = await api.post('/lessons', { courseId: Number(courseId), ...lessonForm });
      showToast(response.data.message);
      setLessonForm({ title: '', content: '', resourceUrl: '' });
      const detail = await api.get(`/courses/${courseId}`);
      setCourseDetail(detail.data.data);
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  async function createAssignment(event) {
    event.preventDefault();
    try {
      const response = await api.post('/assignments', {
        courseId: Number(courseId),
        title: assignmentForm.title,
        description: assignmentForm.description,
        deadline: new Date(assignmentForm.deadline).toISOString(),
        totalMarks: Number(assignmentForm.totalMarks)
      });
      showToast(response.data.message);
      const detail = await api.get(`/courses/${courseId}`);
      setCourseDetail(detail.data.data);
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  if (loading) {
    return <Loader label="Loading management tools..." />;
  }

  return (
    <main className="page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Lesson management</p>
          <h1>Add lessons and assignments to courses</h1>
        </div>
        <label className="compact-field">
          Course
          <select value={courseId} onChange={(event) => setCourseId(event.target.value)}>
            {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
          </select>
        </label>
      </section>

      <section className="dashboard-grid">
        <form className="panel stacked-form" onSubmit={createLesson}>
          <h2>Add Lesson</h2>
          <Input label="Title" required value={lessonForm.title} onChange={(event) => setLessonForm({ ...lessonForm, title: event.target.value })} />
          <label className="field">
            <span>Content</span>
            <textarea required rows="4" value={lessonForm.content} onChange={(event) => setLessonForm({ ...lessonForm, content: event.target.value })} />
          </label>
          <Input label="Resource URL" value={lessonForm.resourceUrl} onChange={(event) => setLessonForm({ ...lessonForm, resourceUrl: event.target.value })} />
          <Button type="submit">Add Lesson</Button>
        </form>

        <form className="panel stacked-form" onSubmit={createAssignment}>
          <h2>Add Assignment</h2>
          <Input label="Title" required value={assignmentForm.title} onChange={(event) => setAssignmentForm({ ...assignmentForm, title: event.target.value })} />
          <label className="field">
            <span>Description</span>
            <textarea required rows="4" value={assignmentForm.description} onChange={(event) => setAssignmentForm({ ...assignmentForm, description: event.target.value })} />
          </label>
          <Input label="Deadline" type="datetime-local" required value={assignmentForm.deadline} onChange={(event) => setAssignmentForm({ ...assignmentForm, deadline: event.target.value })} />
          <Input label="Total Marks" type="number" min="1" required value={assignmentForm.totalMarks} onChange={(event) => setAssignmentForm({ ...assignmentForm, totalMarks: event.target.value })} />
          <Button type="submit">Add Assignment</Button>
        </form>
      </section>

      <section className="panel">
        <div className="section-heading"><h2>Existing lessons</h2><span>{courseDetail?.lessons?.length || 0}</span></div>
        <Table rows={courseDetail?.lessons || []} columns={[{ key: 'title', label: 'Lesson' }, { key: 'content', label: 'Content' }, { key: 'resource_url', label: 'Resource' }]} />
      </section>
    </main>
  );
}

